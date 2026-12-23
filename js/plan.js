/* =========================================================================
   «Mi ruta»: versión editable de la ruta sugerida (recupera funciones de v1)
   - Actividades por jornada: añadir, quitar, mover y ordenar.
   - Alojamiento elegido por noche (sin reservar).
   - Carga del día: horas de luz, coche (OSRM real si está disponible,
     si no estimación por la red de carreteras), visitas y avisos.
   - Sugerencias «te pilla de camino».
   Se guarda en localStorage (islandia2.plan). No hay optimizador global.
   ========================================================================= */
(function (g) {
  'use strict';
  const U = g.U;
  const KEY = 'islandia2.plan';
  const WINTER_FACTOR = 1.1;      // OSRM no conoce el hielo: margen invernal
  const DEFAULT_VISIT_H = 0.5;    // si un lugar no tiene tiempo de visita estimado

  let S = null, ctx = null;

  /* ctx = { place(id) -> lugar o punto propio, bases: Map, stays: Map, route, trip, routeInfo(pts) } */
  function init(context) { ctx = context; S = load(); }

  function defaults() {
    const days = {};
    ctx.route.stages.forEach(st => { days[st.id] = st.main.filter(id => { const p = ctx.place(id); return p && p.kind !== 'servicio'; }); });
    return { v: 1, days, stays: {}, dateIdx: 0, showCatalog: true };
  }
  function load() {
    const d = defaults();
    const saved = U.load(KEY, null);
    if (!saved || saved.v !== 1 || typeof saved.days !== 'object') return d;
    ctx.route.stages.forEach(st => {
      if (Array.isArray(saved.days[st.id])) d.days[st.id] = saved.days[st.id].filter(id => typeof id === 'string');
    });
    d.stays = saved.stays && typeof saved.stays === 'object' ? saved.stays : {};
    d.dateIdx = Number.isInteger(saved.dateIdx) ? saved.dateIdx : 0;
    d.showCatalog = saved.showCatalog !== false;
    return d;
  }
  const save = () => U.save(KEY, S);
  const snapshot = () => JSON.parse(JSON.stringify(S));
  function restore(data) { if (data && data.v === 1 && data.days) { S = Object.assign(defaults(), data); save(); return true; } return false; }

  /* ---------------- Edición ---------------- */
  const stages = () => ctx.route.stages;
  const items = id => (S.days[id] || []).filter(x => ctx.place(x));
  const dayOf = pid => { for (const st of stages()) if ((S.days[st.id] || []).includes(pid)) return st.id; return null; };
  function removeEverywhere(pid) { Object.keys(S.days).forEach(k => { S.days[k] = S.days[k].filter(x => x !== pid); }); }
  function add(pid, stageId, index) {
    removeEverywhere(pid);
    const arr = S.days[stageId] || (S.days[stageId] = []);
    const p = ctx.place(pid);
    // Las auroras son nocturnas: siempre al final del día
    if (index == null) { const k = arr.findIndex(x => { const q = ctx.place(x); return q && q.kind === 'aurora'; }); index = p && p.kind === 'aurora' || k < 0 ? arr.length : k; }
    arr.splice(index, 0, pid);
    save();
  }
  function remove(pid) { removeEverywhere(pid); save(); }
  function setOrder(stageId, ids) { S.days[stageId] = ids.filter(x => ctx.place(x)); save(); }
  function setStay(stageId, stayId) { if (stayId) S.stays[stageId] = stayId; else delete S.stays[stageId]; save(); }
  function setDateIdx(i) { S.dateIdx = i; save(); }
  function setShowCatalog(v) { S.showCatalog = !!v; save(); }
  function reset() { S = defaults(); save(); }

  /* ---------------- Geometría de cada jornada ---------------- */
  const idxOf = stageId => stages().findIndex(s => s.id === stageId);
  const kef = () => ctx.place('serv_kef');
  function endPoint(i) {
    const st = stages()[i];
    const stay = S.stays[st.id] && ctx.stays.get(S.stays[st.id]);
    if (stay) return stay;
    if (st.base) return ctx.bases.get(st.base);
    return kef();
  }
  const startPoint = i => (i === 0 ? kef() : endPoint(i - 1));
  function dayPoints(i) {
    const st = stages()[i];
    const all = items(st.id).map(ctx.place);
    const stops = all.filter(p => p.kind !== 'aurora');
    const nights = all.filter(p => p.kind === 'aurora');
    const start = startPoint(i), end = endPoint(i);
    // Sin deduplicar: el tramo k va de pts[k] a pts[k+1] (llegada a la parada k)
    const pts = [start, ...stops, end];
    return { st, start, end, stops, nights, pts };
  }
  function date(i) {
    const opt = ctx.trip.dateOptions[S.dateIdx] || ctx.trip.dateOptions[0];
    return U.addDays(opt.arrival, i);
  }

  /* ---------------- Carga del día ---------------- */
  function stats(i) {
    const d = dayPoints(i);
    const info = ctx.routeInfo(d.pts);
    let legs;
    if (info && info.legs && info.legs.length === d.pts.length - 1) {
      legs = info.legs.map(l => ({ h: l.h * WINTER_FACTOR, km: l.km, real: true }));
    } else {
      legs = d.pts.slice(1).map((p, k) => ({ h: U.legHours(d.pts[k], p, 'w'), km: U.roadKm(d.pts[k], p), real: false }));
    }
    const drive = legs.reduce((s, l) => s + l.h, 0);
    const km = info && info.km != null && info.legs ? info.km : legs.reduce((s, l) => s + l.km, 0);
    const visit = d.stops.reduce((s, p) => s + (p.visitMinutes ? p.visitMinutes / 60 : DEFAULT_VISIT_H), 0);
    const sun = U.sun(date(i), d.start.lat, d.start.lon);
    const from = Math.max(8, sun.rise - 0.5), to = sun.set + 1; // se puede conducir un rato con luz crepuscular
    const capacity = Math.max(0, to - from);
    const total = drive + visit;
    const maxDrive = ctx.trip.maxDriveHours || 4;
    return {
      date: date(i), sun, legs, drive, km, visit, total, capacity, real: legs.length > 0 && legs.every(l => l.real),
      over: i > 0 && total > capacity + 0.25,
      overDrive: drive > maxDrive * 1.15,
      maxDrive, points: d
    };
  }

  /* Distancia por carretera entre dos lugares (estimación) */
  const legH = (a, b) => U.legHours(a, b, 'w');

  /* Desvío mínimo que supone meter `p` en la ruta del día i (horas) */
  function detour(i, p) {
    const pts = dayPoints(i).pts;
    let best = Infinity;
    for (let k = 1; k < pts.length; k++) best = Math.min(best, legH(pts[k - 1], p) + legH(p, pts[k]) - legH(pts[k - 1], pts[k]));
    return Math.max(0, best);
  }
  function suggestions(i, candidates, max) {
    return candidates.map(p => ({ p, h: detour(i, p) }))
      .filter(x => x.h <= 0.35)
      .sort((a, b) => (a.p.priority === 'must' ? -1 : 0) - (b.p.priority === 'must' ? -1 : 0) || a.h - b.h)
      .slice(0, max || 3);
  }

  /* Ordenar paradas de una jornada: vecino más cercano + 2-opt con extremos fijos */
  function orderDay(stageId) {
    const i = idxOf(stageId);
    const d = dayPoints(i);
    if (d.stops.length < 2) return;
    const pts = [d.start, ...d.stops, d.end];
    const n = pts.length;
    const M = pts.map(a => pts.map(b => U.roadKm(a, b)));
    const rest = d.stops.map((_, k) => k + 1), path = [];
    let cur = 0;
    while (rest.length) { let bi = 0; rest.forEach((x, k) => { if (M[cur][x] < M[cur][rest[bi]]) bi = k; }); cur = rest[bi]; path.push(cur); rest.splice(bi, 1); }
    const nodes = [0, ...path, n - 1];
    for (let guard = 0, improved = true; improved && guard < 50; guard++) {
      improved = false;
      for (let a = 1; a < nodes.length - 2; a++) for (let b = a + 1; b < nodes.length - 1; b++) {
        const delta = M[nodes[a - 1]][nodes[b]] + M[nodes[a]][nodes[b + 1]] - M[nodes[a - 1]][nodes[a]] - M[nodes[b]][nodes[b + 1]];
        if (delta < -0.01) { nodes.splice(a, b - a + 1, ...nodes.slice(a, b + 1).reverse()); improved = true; }
      }
    }
    setOrder(stageId, nodes.slice(1, -1).map(k => pts[k].id).concat(d.nights.map(p => p.id)));
  }

  /* Bases más cercanas a un lugar (para «a cuánto está de dónde dormimos») */
  function nearestBases(p, n) {
    return [...ctx.bases.values()].map(b => ({ b, h: legH(b, p) })).sort((a, b) => a.h - b.h).slice(0, n || 2);
  }

  g.Plan = {
    init, items, dayOf, add, remove, setOrder, setStay, setDateIdx, setShowCatalog, reset, orderDay,
    stats, dayPoints, date, detour, suggestions, nearestBases, idxOf, snapshot, restore,
    get state() { return S; }
  };
})(window);
