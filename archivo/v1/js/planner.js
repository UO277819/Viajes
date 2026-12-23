/* =========================================================================
   Motor del planificador
   - Genera un plan recomendado (actividades por día + alojamiento + auroras)
   - Optimiza / reordena un plan existente
   - Calcula horas de luz, conducción, presupuesto y recomendaciones
   ========================================================================= */
(function (g) {
  'use strict';
  const U = g.U;

  const PACE = {
    tranquilo: { label: 'Tranquilo', hours: 7, tours: 1, auroras: 1 },
    normal: { label: 'Normal', hours: 9, tours: 2, auroras: 2 },
    intenso: { label: 'Intenso', hours: 11, tours: 3, auroras: 3 }
  };
  const GROUP_MAX = { bano: 2 };
  const DEFAULT_ZONES = ['reykjanes', 'reykjavik', 'circulo', 'sur', 'sureste'];

  /* ---------------- Registro de actividades / alojamientos ---------------- */
  let customActs = [], customLodg = [];
  const idx = { acts: new Map(), lodg: new Map() };
  function setCustom(acts, lodgs) { customActs = acts || []; customLodg = lodgs || []; reindex(); }
  function reindex() {
    idx.acts = new Map();
    (g.ACTIVITIES || []).concat(customActs).forEach(a => idx.acts.set(a.id, a));
    idx.lodg = new Map();
    (g.LODGING || []).concat(customLodg).forEach(l => idx.lodg.set(l.id, l));
  }
  const act = id => idx.acts.get(id);
  const lodg = id => idx.lodg.get(id);
  const allActivities = () => [...idx.acts.values()];
  const allLodging = () => [...idx.lodg.values()];
  function locOf(id) { return (g.LOCATIONS || []).find(l => l.id === id) || g.LOCATIONS[0]; }

  /* ---------------- Fechas / temporada ---------------- */
  const planDates = plan => U.dateRange(plan.startDate, plan.endDate);
  const planMonths = plan => U.monthsInRange(plan.startDate, plan.endDate);
  function planSeason(plan) {
    const ds = planDates(plan);
    const w = ds.filter(d => U.isWinterMonth(U.monthOf(d))).length;
    return w * 2 >= ds.length ? 'w' : 's';
  }
  function access(a, season) {
    if (!a) return { lvl: 'n', note: '' };
    if (a.custom) return { lvl: 'n', note: a.notes || '' };
    return season === 'w' ? { lvl: a.wy, note: a.wn || '' } : { lvl: a.sy, note: a.sn || '' };
  }
  const availableIn = (a, months) => !a.m || months.some(m => a.m.includes(m));
  const hasAuroraSeason = plan => planMonths(plan).some(m => (g.AURORA_MONTHS || []).includes(m));

  /* Capacidad útil de un día (horas de visita + coche) */
  function dayInfo(plan, i, pos) {
    const dates = planDates(plan);
    const date = dates[i] || plan.startDate;
    const p = pos || { lat: 63.9, lon: -20 };
    const sun = U.sun(date, p.lat, p.lon);
    const pace = PACE[plan.pace] || PACE.normal;
    let ws = Math.max(8, sun.rise - 0.5);
    let we = Math.min(22, Math.max(sun.set + 1.5, 17));
    if (i === 0) ws = Math.max(ws, U.parseClock(plan.arrivalTime) + 1); // recoger el coche
    if (i === dates.length - 1) we = Math.min(we, U.parseClock(plan.departureTime) - 2.5); // devolver coche + facturar
    const cap = Math.max(0, Math.min(pace.hours, we - ws));
    return { date, sun, cap, ws, we };
  }

  /* ---------------- Ruta: orden de paradas (vecino más cercano + 2-opt) ---------------- */
  function orderPath(start, end, items) {
    if (items.length <= 1) return items.slice();
    // Matriz de distancias: 0 = inicio, 1..n = paradas, n+1 = final
    const pts = [start, ...items, end];
    const N = pts.length;
    const M = Array.from({ length: N }, () => new Float64Array(N));
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) M[i][j] = M[j][i] = U.roadKm(pts[i], pts[j]);
    // Vecino más cercano
    const rest = items.map((_, k) => k + 1), path = [];
    let cur = 0;
    while (rest.length) {
      let bi = 0, bd = Infinity;
      rest.forEach((p, k) => { if (M[cur][p] < bd) { bd = M[cur][p]; bi = k; } });
      cur = rest[bi]; path.push(cur); rest.splice(bi, 1);
    }
    // 2-opt con extremos fijos
    const nodes = [0, ...path, N - 1];
    const n = nodes.length;
    let improved = true, guard = 0;
    while (improved && guard < 60) {
      improved = false; guard++;
      for (let i = 1; i < n - 2; i++) {
        for (let k = i + 1; k < n - 1; k++) {
          const delta = M[nodes[i - 1]][nodes[k]] + M[nodes[i]][nodes[k + 1]] - M[nodes[i - 1]][nodes[i]] - M[nodes[k]][nodes[k + 1]];
          if (delta < -0.01) {
            let a = i, b = k;
            while (a < b) { const t = nodes[a]; nodes[a] = nodes[b]; nodes[b] = t; a++; b--; }
            improved = true;
          }
        }
      }
    }
    return nodes.slice(1, -1).map(k => pts[k]);
  }

  /* Reparte una ruta ordenada en días respetando capacidad y máximo de coche.
     Devuelve por día: { stops:[], transit:{from,to}|null, endPos } */
  function splitDays(order, caps, start, end, season, maxDrive, force) {
    const D = caps.length;
    const days = caps.map(() => ({ stops: [], transit: null, endPos: null }));
    const DAY_DRIVE_LIMIT = maxDrive * 1.25;
    let d = 0, pos = start, used = 0, drv = 0;
    const close = () => { if (d < D) days[d].endPos = pos; d++; used = 0; drv = 0; };
    const isEmpty = k => days[k].stops.length === 0 && !days[k].transit;

    for (const s of order) {
      let guard = 0;
      for (;;) {
        if (guard++ > 200) return { ok: false };
        if (d >= D) {
          if (!force) return { ok: false };
          d = D - 1; days[d].stops.push(s); pos = s; break;
        }
        const leg = U.legHours(pos, s, season);
        const need = leg + s.dur;
        if (caps[d] > 0 && used + need <= caps[d] * 1.05 && drv + leg <= maxDrive * 1.15) {
          days[d].stops.push(s); used += need; drv += leg; pos = s; break;
        }
        if (caps[d] > 0 && isEmpty(d)) {
          if (leg <= DAY_DRIVE_LIMIT && need <= caps[d] * 1.3) {
            days[d].stops.push(s); used += need; drv += leg; pos = s; break;
          }
          const can = Math.min(DAY_DRIVE_LIMIT, caps[d]);
          if (leg > can && can > 0.5) { // día de traslado: avanzar parte del camino
            const f = Math.min(0.9, can / leg);
            const mid = U.alongRoad(pos, s, f);
            days[d].transit = { from: pos, to: mid };
            pos = mid; close(); continue;
          }
        }
        close();
      }
    }
    // Trayecto final hasta el punto de salida
    for (;;) {
      if (d >= D) { if (!force) return { ok: false }; break; }
      const leg = U.legHours(pos, end, season);
      if (d === D - 1) {
        // El último día hay que llegar a tiempo al aeropuerto / punto final
        if (!force && leg > 0.5 && (used + leg > caps[d] * 1.1 || drv + leg > maxDrive * 1.25)) return { ok: false };
        break;
      }
      const lastCap = Math.min(caps[D - 1], maxDrive * 1.25);
      if (leg <= Math.max(lastCap, 1)) break;
      const avail = Math.min(DAY_DRIVE_LIMIT - drv, (caps[d] || 0) - used);
      if (avail > 0.5) {
        const f = Math.min(0.9, avail / leg);
        const mid = U.alongRoad(pos, end, f);
        if (isEmpty(d)) days[d].transit = { from: pos, to: mid };
        pos = mid;
      }
      close();
    }
    for (let k = 0; k < D; k++) if (!days[k].endPos) days[k].endPos = k === D - 1 ? end : pos;
    return { ok: true, days };
  }

  /* Carga real de cada día (coche y tiempo total) de un reparto */
  function dayLoads(split, start, season) {
    let from = start;
    return split.days.map(d => {
      let drv = 0, used = 0, p = from;
      d.stops.forEach(s => { const l = U.legHours(p, s, season); drv += l; used += l + s.dur; p = s; });
      const l = U.legHours(p, d.endPos, season); drv += l; used += l;
      from = d.endPos;
      return { drv, used };
    });
  }
  /* ¿El reparto es razonable? (sin días con demasiado coche o demasiado cargados) */
  function splitReasonable(split, caps, start, season, maxDrive) {
    return dayLoads(split, start, season).every((l, k) => l.drv <= maxDrive * 1.2 && l.used <= caps[k] * 1.12 + 0.25);
  }

  /* Coste de un reparto: penaliza exceso de coche, días sobrecargados y traslados largos */
  function splitCost(split, caps, start, season, maxDrive) {
    let cost = 0, totalDrive = 0;
    dayLoads(split, start, season).forEach((l, k) => {
      const d = split.days[k];
      totalDrive += l.drv;
      cost += Math.max(0, l.drv - maxDrive) * 4 + Math.max(0, l.used - caps[k]) * 4 + (d.transit ? 3 : 0);
      if (d.stops.length === 0 && k > 0 && k < split.days.length - 1) cost += 1.5;
    });
    return cost + totalDrive * 0.05;
  }

  /* En rutas de ida y vuelta, una parada puede visitarse a la ida o a la vuelta
     casi sin añadir kilómetros: se mueven paradas para repartir mejor el coche. */
  function rebalance(order, caps, start, end, season, maxDrive, force) {
    let bestOrder = order.slice();
    let bestRes = splitDays(bestOrder, caps, start, end, season, maxDrive, force);
    if (!bestRes.ok || order.length < 3) return { order: bestOrder, res: bestRes };
    let bestCost = splitCost(bestRes, caps, start, season, maxDrive);
    const pathKm = arr => { let s = 0, p = start; arr.forEach(x => { s += U.roadKm(p, x); p = x; }); return s + U.roadKm(p, end); };
    for (let iter = 0; iter < 25; iter++) {
      const baseKm = pathKm(bestOrder);
      let cand = null;
      for (let i = 0; i < bestOrder.length; i++) {
        const without = bestOrder.slice(0, i).concat(bestOrder.slice(i + 1));
        for (let j = 0; j <= without.length; j++) {
          if (j === i) continue;
          const trial = without.slice(0, j).concat([bestOrder[i]], without.slice(j));
          if (pathKm(trial) - baseKm > 25) continue;
          const res = splitDays(trial, caps, start, end, season, maxDrive, force);
          if (!res.ok) continue;
          const c = splitCost(res, caps, start, season, maxDrive);
          if (c < bestCost - 0.05 && (!cand || c < cand.c)) cand = { trial, res, c };
        }
      }
      if (!cand) break;
      bestOrder = cand.trial; bestRes = cand.res; bestCost = cand.c;
    }
    return { order: bestOrder, res: bestRes };
  }

  /* Posición de "llegada" del día siguiente (para escoger dónde dormir) */
  function nextTarget(days, i, end) {
    for (let k = i + 1; k < days.length; k++) {
      if (days[k].stops.length) return days[k].stops[0];
      if (days[k].transit) return days[k].transit.to;
    }
    return end;
  }

  /* ---------------- Alojamiento ---------------- */
  function lodgingCost(l, nightPos, nextPos, people, season) {
    const a = U.legHours(nightPos, l, season) * 60;
    const b = U.legHours(l, nextPos, season) * 60;
    const units = Math.ceil(people / (l.cap || 2));
    const price = (l.p || 0) * units;
    return a + 0.5 * b + (price / Math.max(1, people)) * 0.15 + (l.gen ? 6 : 0);
  }
  function chooseLodging(nightPos, nextPos, prevId, people, season) {
    const scored = allLodging().map(l => ({ l, c: lodgingCost(l, nightPos, nextPos, people, season) })).sort((x, y) => x.c - y.c);
    if (!scored.length) return null;
    if (prevId) {
      const prev = scored.find(s => s.l.id === prevId);
      if (prev && prev.c <= scored[0].c + 25) return prev.l.id;
    }
    return scored[0].l.id;
  }
  /* Alojamientos ordenados por cercanía a un punto (para los desplegables) */
  function lodgingNear(pos, season) {
    return allLodging().map(l => ({ l, h: U.legHours(pos, l, season) })).sort((a, b) => a.h - b.h);
  }

  /* ---------------- Auroras ---------------- */
  function auroraCandidates(pos, months, season) {
    return allActivities()
      .filter(a => a.night && !a.tour && availableIn(a, months))
      .map(a => ({ a, h: U.legHours(pos, a, season) }))
      .filter(x => x.h <= 0.75)
      .sort((x, y) => (y.a.r - 2 * y.h) - (x.a.r - 2 * x.h));
  }
  function assignAuroras(plan, nightPositions, count) {
    if (!hasAuroraSeason(plan) || count <= 0) return [];
    const months = planMonths(plan), season = planSeason(plan);
    const opts = [];
    nightPositions.forEach((pos, i) => {
      if (!pos) return;
      const c = auroraCandidates(pos, months, season)[0];
      if (c) opts.push({ night: i, id: c.a.id, score: c.a.r - 2 * c.h + (i === 0 ? -0.3 : 0) });
    });
    opts.sort((a, b) => b.score - a.score);
    const chosen = [], usedIds = new Set();
    for (const o of opts) {
      if (chosen.length >= count) break;
      if (chosen.some(c => Math.abs(c.night - o.night) < 2)) continue;
      if (usedIds.has(o.id)) continue;
      chosen.push(o); usedIds.add(o.id);
    }
    return chosen;
  }

  /* ---------------- Plan nuevo ---------------- */
  function defaultCar(people) {
    const presets = g.CAR_PRESETS || [];
    let p = presets[1];
    if (people >= 8) p = presets[3]; else if (people >= 5) p = presets[2];
    if (!p) return null;
    return Object.assign({ id: U.uid('car'), company: '', link: '' }, U.clone(p));
  }
  function newPlan(p) {
    const dates = U.dateRange(p.startDate, p.endDate);
    const plan = {
      id: U.uid('plan'),
      name: p.name || 'Plan',
      createdAt: Date.now(), updatedAt: Date.now(),
      startDate: p.startDate, endDate: p.endDate,
      people: Math.max(1, +p.people || 4),
      start: p.start || 'kef', end: p.end || 'kef',
      arrivalTime: p.arrivalTime || '14:00', departureTime: p.departureTime || '17:00',
      pace: p.pace || 'normal', maxDrive: +p.maxDrive || 4,
      zones: p.zones && p.zones.length ? p.zones.slice() : DEFAULT_ZONES.slice(),
      days: dates.map(d => ({ date: d, items: [], lodging: null, locked: false })),
      unassigned: [],
      car: { options: [], selectedId: null },
      budget: { food: 40, fuelPrice: 2.0, consumption: 8, extras: [] },
      lodgingPrices: {}
    };
    const car = defaultCar(plan.people);
    if (car) { plan.car.options.push(car); plan.car.selectedId = car.id; }
    return plan;
  }

  /* ---------------- Generador del plan recomendado ---------------- */
  function generate(params) {
    const plan = newPlan(params);
    fill(plan);
    return plan;
  }
  function fill(plan) {
    const season = planSeason(plan), months = planMonths(plan);
    const D = plan.days.length;
    const start = locOf(plan.start), end = locOf(plan.end);
    const pace = PACE[plan.pace] || PACE.normal;
    const caps = plan.days.map((_, i) => dayInfo(plan, i).cap);

    const cands = allActivities()
      .filter(a => !a.custom && !a.night && plan.zones.includes(a.reg) && availableIn(a, months))
      .filter(a => access(a, season).lvl !== 'r')
      .map(a => ({
        a,
        score: a.r + (access(a, season).lvl === 'y' ? -0.15 : 0) - 0.1 * Math.min(U.legHours(start, a, season), U.legHours(end, a, season))
      }))
      .sort((x, y) => y.score - x.score);

    let selected = [], best = null, tours = 0;
    const groups = {};
    for (const { a } of cands) {
      if (a.tour && tours >= pace.tours) continue;
      if (a.grp && (groups[a.grp] || 0) >= (GROUP_MAX[a.grp] || 1)) continue;
      if (selected.some(s => (s.excl || []).includes(a.id) || (a.excl || []).includes(s.id))) continue;
      const trial = selected.concat([a]);
      let res = splitDays(orderPath(start, end, trial), caps, start, end, season, plan.maxDrive, false);
      if (res.ok && !splitReasonable(res, caps, start, season, plan.maxDrive)) {
        res = rebalance(orderPath(start, end, trial), caps, start, end, season, plan.maxDrive, false).res;
        if (!res.ok || !splitReasonable(res, caps, start, season, plan.maxDrive)) res = { ok: false };
      }
      if (res.ok) {
        selected = trial; best = res;
        if (a.tour) tours++;
        if (a.grp) groups[a.grp] = (groups[a.grp] || 0) + 1;
      }
    }
    if (!best) best = splitDays([], caps, start, end, season, plan.maxDrive, true);
    else best = rebalance(orderPath(start, end, selected), caps, start, end, season, plan.maxDrive, false).res;
    applySplit(plan, best, { keepLocked: false });
    // Noches de auroras
    const nightPos = plan.days.slice(0, -1).map(d => (d.lodging ? lodg(d.lodging) : null));
    assignAuroras(plan, nightPos, Math.min(pace.auroras, Math.floor(D / 2.5) || (D > 1 ? 1 : 0)))
      .forEach(o => plan.days[o.night].items.push(o.id));
    plan.updatedAt = Date.now();
    return plan;
  }

  /* Aplica un reparto (split) al plan y elige alojamientos */
  function applySplit(plan, split, opts) {
    const season = planSeason(plan);
    const end = locOf(plan.end);
    const D = plan.days.length;
    let prev = null;
    plan.days.forEach((day, i) => {
      const sd = split.days[i];
      const nightItems = (opts.nightItems && opts.nightItems[i]) || [];
      day.items = sd.stops.map(s => s.id).concat(nightItems);
      day.transit = !!sd.transit && !sd.stops.length;
      if (i === D - 1) { day.lodging = null; day.locked = false; return; }
      if (opts.keepLocked && day.locked && day.lodging) { prev = day.lodging; return; }
      day.lodging = chooseLodging(sd.endPos, nextTarget(split.days, i, end), prev, plan.people, season);
      day.locked = false;
      prev = day.lodging;
    });
  }

  /* ---------------- Optimizar plan existente ---------------- */
  function optimize(plan) {
    const season = planSeason(plan);
    const start = locOf(plan.start), end = locOf(plan.end);
    const caps = plan.days.map((_, i) => dayInfo(plan, i).cap);
    const dayActs = [], nightActs = [];
    plan.days.forEach(d => d.items.forEach(id => {
      const a = act(id); if (!a) return;
      (a.night ? nightActs : dayActs).push(a);
    }));
    const order = orderPath(start, end, dayActs);
    let res = rebalance(order, caps, start, end, season, plan.maxDrive, false).res;
    if (!res.ok) res = rebalance(order, caps, start, end, season, plan.maxDrive, true).res;
    applySplit(plan, res, { keepLocked: true });
    // Reasignar auroras a la noche con alojamiento más cercano
    const used = new Set();
    nightActs.forEach(a => {
      let bi = -1, bh = Infinity;
      plan.days.forEach((d, i) => {
        const pos = d.lodging ? lodg(d.lodging) : (i === plan.days.length - 1 ? null : null);
        if (!pos || used.has(i)) return;
        const h = U.legHours(pos, a, season);
        if (h < bh) { bh = h; bi = i; }
      });
      if (bi < 0) bi = 0;
      used.add(bi);
      plan.days[bi].items.push(a.id);
    });
    plan.updatedAt = Date.now();
    return plan;
  }

  /* Reordenar solo un día */
  function optimizeDay(plan, i) {
    const pts = dayPoints(plan, i);
    const dayActs = [], night = [];
    plan.days[i].items.forEach(id => { const a = act(id); if (a) (a.night ? night : dayActs).push(a); });
    const order = orderPath(pts.base, pts.fin, dayActs);
    plan.days[i].items = order.map(a => a.id).concat(night.map(a => a.id));
    plan.updatedAt = Date.now();
  }

  /* Sugerir alojamiento para una noche concreta */
  function suggestLodging(plan, i) {
    const season = planSeason(plan);
    const day = plan.days[i];
    const pts = dayPoints(plan, i);
    const last = pts.stops.length ? pts.stops[pts.stops.length - 1] : pts.base;
    let next = locOf(plan.end);
    for (let k = i + 1; k < plan.days.length; k++) {
      const s = plan.days[k].items.map(act).filter(a => a && !a.night);
      if (s.length) { next = s[0]; break; }
    }
    const prev = i > 0 ? plan.days[i - 1].lodging : null;
    day.lodging = chooseLodging(last, next, prev, plan.people, season);
    day.locked = false;
  }

  /* ---------------- Cambiar fechas de un plan existente ---------------- */
  function resizeDays(plan, startDate, endDate) {
    const dates = U.dateRange(startDate, endDate);
    const old = plan.days;
    const days = dates.map((d, i) => {
      const o = old[i];
      return o ? Object.assign({}, o, { date: d, items: o.items.slice() }) : { date: d, items: [], lodging: null, locked: false };
    });
    for (let i = dates.length; i < old.length; i++) plan.unassigned.push(...old[i].items.filter(id => { const a = act(id); return a && !a.night; }));
    if (days.length) { days[days.length - 1].lodging = null; days[days.length - 1].locked = false; }
    plan.days = days;
    plan.startDate = startDate; plan.endDate = endDate;
    plan.updatedAt = Date.now();
  }

  /* ---------------- Estadísticas por día ---------------- */
  const routeCache = {
    data: null,
    load() { if (!this.data) this.data = U.load('islandia.routes', {}); return this.data; },
    get(key) { return this.load()[key]; },
    set(key, val) {
      const d = this.load(); d[key] = val;
      const keys = Object.keys(d);
      if (keys.length > 400) keys.slice(0, keys.length - 400).forEach(k => delete d[k]);
      U.save('islandia.routes', d);
    }
  };
  const routeKey = pts => pts.map(p => p.lat.toFixed(4) + ',' + p.lon.toFixed(4)).join(';');

  function dayPoints(plan, i) {
    const D = plan.days.length;
    const start = locOf(plan.start), end = locOf(plan.end);
    let base = start;
    if (i > 0) {
      base = null;
      for (let k = i - 1; k >= 0 && !base; k--) {
        const d = plan.days[k];
        if (d.lodging && lodg(d.lodging)) base = lodg(d.lodging);
        else {
          const s = d.items.map(act).filter(a => a && !a.night);
          if (s.length) base = s[s.length - 1];
        }
      }
      if (!base) base = start;
    }
    const stops = plan.days[i].items.map(act).filter(a => a && !a.night);
    const nights = plan.days[i].items.map(act).filter(a => a && a.night);
    let fin;
    if (i === D - 1) fin = end;
    else if (plan.days[i].lodging && lodg(plan.days[i].lodging)) fin = lodg(plan.days[i].lodging);
    else fin = stops.length ? stops[stops.length - 1] : base;
    return { base, stops, nights, fin };
  }

  function dayStats(plan, i) {
    const season = planSeason(plan);
    const { base, stops, nights, fin } = dayPoints(plan, i);
    const pts = [base, ...stops, fin].filter((p, k, arr) => k === 0 || U.haversine(p, arr[k - 1]) > 0.05);
    let km = 0, drive = 0;
    for (let k = 1; k < pts.length; k++) { km += U.roadKm(pts[k - 1], pts[k]); drive += U.legHours(pts[k - 1], pts[k], season); }
    let real = false;
    if (pts.length > 1) {
      const c = routeCache.get(routeKey(pts));
      if (c) { km = c.km; drive = c.h * (season === 'w' ? 1.05 : 0.95) + 0.08 * (pts.length - 1); real = true; }
    }
    let nightH = 0, nightKm = 0;
    nights.forEach(a => { const h = U.legHours(fin, a, season); nightH += a.dur + 2 * h; nightKm += 2 * U.roadKm(fin, a); });
    const actH = stops.reduce((s, a) => s + (a.dur || 0), 0);
    const info = dayInfo(plan, i, base);
    const total = drive + actH;
    return {
      date: info.date, sun: info.sun, cap: info.cap, ws: info.ws, we: info.we,
      km, drive, actH, total, nightH, nightKm, real,
      over: total > info.cap * 1.1 + 0.25,
      overDrive: drive > plan.maxDrive * 1.2,
      nearDrive: drive > plan.maxDrive,
      pts, base, fin, stops, nights
    };
  }

  /* ---------------- Presupuesto ---------------- */
  function budget(plan) {
    const D = plan.days.length, P = Math.max(1, plan.people);
    const b = plan.budget || {};
    const stats = plan.days.map((_, i) => dayStats(plan, i));
    const km = stats.reduce((s, x) => s + x.km + x.nightKm, 0);
    const driveH = stats.reduce((s, x) => s + x.drive, 0);
    const carOpt = (plan.car.options || []).find(o => o.id === plan.car.selectedId);
    const car = carOpt ? ((+carOpt.pricePerDay || 0) + (+carOpt.insurancePerDay || 0)) * D : 0;
    const fuel = km * ((+b.consumption || 0) / 100) * (+b.fuelPrice || 0);
    let lodging = 0; const lodgingRows = [];
    plan.days.forEach((d, i) => {
      if (i === D - 1 || !d.lodging) return;
      const l = lodg(d.lodging); if (!l) return;
      const units = Math.ceil(P / (l.cap || 2));
      const price = plan.lodgingPrices && plan.lodgingPrices[l.id] != null ? +plan.lodgingPrices[l.id] : (l.p || 0);
      lodging += price * units;
      lodgingRows.push({ night: i, l, units, price, total: price * units });
    });
    let acts = 0; const actRows = [];
    plan.days.forEach((d, i) => d.items.forEach(id => {
      const a = act(id); if (!a || !a.p) return;
      const t = a.pt === 'g' ? +a.p : +a.p * P;
      acts += t; actRows.push({ day: i, a, total: t });
    }));
    const food = (+b.food || 0) * P * D;
    const extras = (b.extras || []).reduce((s, e) => s + (e.perPerson ? (+e.amount || 0) * P : (+e.amount || 0)), 0);
    const total = car + fuel + lodging + acts + food + extras;
    return { car, carOpt, fuel, lodging, lodgingRows, acts, actRows, food, extras, total, perPerson: total / P, km, driveH, stats };
  }

  /* ---------------- Viabilidad de una actividad desde una base ---------------- */
  function feasibility(a, plan, basePos, baseName, dayIdx) {
    const season = planSeason(plan), months = planMonths(plan);
    const acc = access(a, season);
    const h = U.legHours(basePos, a, season), km = U.roadKm(basePos, a);
    let lvl, text;
    if (!availableIn(a, months)) { lvl = 'r'; text = 'No disponible en las fechas del viaje.'; }
    else if (acc.lvl === 'r') { lvl = 'r'; text = 'No recomendable en estas fechas.'; }
    else if (h <= 0.75) { lvl = 'g'; text = `Muy cerca: ${U.fmtH(h)} desde ${baseName}.`; }
    else if (h <= 1.5) { lvl = 'g'; text = `Factible desde ${baseName}: ${U.fmtH(h)} por trayecto.`; }
    else if (h <= 3) {
      lvl = 'y';
      let light = '';
      if (dayIdx != null && plan.days[dayIdx]) { const s = U.sun(plan.days[dayIdx].date, a.lat, a.lon); light = ` con unas ${Math.round(s.daylight)} h de luz`; }
      text = `Excursión larga desde ${baseName}: ${U.fmtH(h * 2)} de coche ida y vuelta + ${U.fmtH(a.dur)} de visita${light}.`;
    } else { lvl = 'r'; text = `Lejos de ${baseName} (${U.fmtH(h)} por trayecto): mejor planearla desde otro alojamiento.`; }
    if (a.night) text += ' Es nocturna: necesita cielo despejado y oscuridad.';
    return { lvl, text, h, km };
  }

  /* ---------------- Recomendaciones ---------------- */
  function advice(plan) {
    const out = [];
    const season = planSeason(plan), months = planMonths(plan);
    const D = plan.days.length;
    const bud = budget(plan);
    const inPlan = new Set();
    plan.days.forEach(d => d.items.forEach(id => inPlan.add(id)));
    const booking = [];

    bud.stats.forEach((s, i) => {
      const tag = `Día ${i + 1} (${U.fmtDate(s.date)})`;
      if (s.over) out.push({ type: 'warn', day: i, text: `${tag}: ${U.fmtH(s.total)} entre coche y visitas, pero solo hay unas ${U.fmtH(s.cap)} útiles (luz: ${U.fmtClock(s.sun.rise)}–${U.fmtClock(s.sun.set)}). Quita o mueve alguna actividad.` });
      if (s.overDrive) out.push({ type: 'warn', day: i, text: `${tag}: ${U.fmtH(s.drive)} de coche, por encima de tu máximo de ${plan.maxDrive} h.` });
      if (i < D - 1 && !plan.days[i].lodging) out.push({ type: 'warn', day: i, text: `Noche del ${tag}: falta elegir alojamiento.` });
      if (s.stops.length === 0 && i > 0 && i < D - 1 && s.drive < 1) out.push({ type: 'tip', day: i, text: `${tag} está libre. Puedes añadir actividades desde la pestaña Actividades o usar "Generar" de nuevo.` });
      s.stops.concat(s.nights).forEach(a => {
        if (a.custom) return;
        const acc = access(a, season);
        if (!availableIn(a, months)) out.push({ type: 'danger', day: i, text: `${a.n}: fuera de temporada en estas fechas (${U.fmtMonths(a.m)}).` });
        else if (acc.lvl === 'r') out.push({ type: 'danger', day: i, text: `${a.n}: no recomendable en esta época. ${acc.note}` });
        if (a.book) booking.push(a.n);
      });
      if (s.stops.length && i > 0) {
        const first = U.legHours(s.base, s.stops[0], season);
        if (first > 1.75) out.push({ type: 'tip', day: i, text: `${tag}: la primera visita está a ${U.fmtH(first)} del alojamiento. Valora dormir más cerca.` });
      }
    });

    if (booking.length) out.push({ type: 'info', text: `Reserva con antelación: ${[...new Set(booking)].join(', ')}.` });

    // Coche
    const car = bud.carOpt;
    if (!car) out.push({ type: 'warn', text: 'No hay coche seleccionado en el plan (pestaña "Coche y €").' });
    else {
      if ((+car.seats || 5) < plan.people) out.push({ type: 'warn', text: `El coche elegido tiene ${car.seats} plazas y sois ${plan.people}.` });
      if (season === 'w' && /2wd/i.test(car.name || '')) out.push({ type: 'warn', text: 'En invierno se recomienda un 4x4 con neumáticos de invierno (suelen venir incluidos con clavos).' });
    }

    // Auroras
    const hasAurora = [...inPlan].some(id => { const a = act(id); return a && a.night; });
    if (hasAuroraSeason(plan) && !hasAurora) out.push({ type: 'tip', text: 'Es temporada de auroras: añade alguna noche de caza de auroras (categoría "Auroras boreales") cerca de tu alojamiento.' });

    // Cambios de alojamiento
    let changes = 0;
    for (let i = 1; i < D - 1; i++) if (plan.days[i].lodging && plan.days[i - 1].lodging && plan.days[i].lodging !== plan.days[i - 1].lodging) changes++;
    if (D > 2) out.push({ type: 'info', text: `Cambias de alojamiento ${changes} ${changes === 1 ? 'vez' : 'veces'}. Repetir 2 noches en el mismo sitio ahorra tiempo de maletas.` });

    // "Te pilla de camino"
    const ways = [];
    const pool = allActivities().filter(a => !a.night && !a.custom && !a.tour && a.dur <= 2.5 && !inPlan.has(a.id) &&
      !(a.excl || []).some(x => inPlan.has(x)) && availableIn(a, months) && access(a, season).lvl !== 'r' && a.r >= 3.5);
    bud.stats.forEach((s, i) => {
      if (s.pts.length < 2) return;
      const found = [];
      pool.forEach(a => {
        let best = Infinity;
        for (let k = 1; k < s.pts.length; k++) {
          const p = s.pts[k - 1], q = s.pts[k];
          const det = U.legHours(p, a, season) + U.legHours(a, q, season) - U.legHours(p, q, season);
          if (det < best) best = det;
        }
        if (best <= 0.35) found.push({ a, det: best });
      });
      found.sort((x, y) => y.a.r - x.a.r || x.det - y.det).slice(0, 2).forEach(f => {
        if (!ways.some(w => w.a.id === f.a.id)) ways.push({ day: i, a: f.a, det: f.det });
      });
    });
    ways.slice(0, 8).forEach(w => out.push({ type: 'way', day: w.day, actId: w.a.id, text: `Día ${w.day + 1}: te pilla de camino ${w.a.n} (desvío de ~${U.fmtH(Math.max(w.det, 0.1))} + ${U.fmtH(w.a.dur)} de visita).` }));

    return out;
  }

  function seasonTips(plan) {
    const season = planSeason(plan);
    if (season === 'w') return [
      'Consulta umferdin.is (estado de carreteras) cada mañana y safetravel.is para alertas. Si una carretera aparece cerrada, no intentes pasar.',
      'Planifica con la luz: en febrero-marzo hay entre 8 y 12 h de sol. Deja los trayectos largos para el final del día y las visitas para las horas de luz.',
      'Viento: abre las puertas del coche con las dos manos; el seguro de grava y de arena y ceniza (SAAP) es muy recomendable en la costa sur.',
      'En las gasolineras se paga con tarjeta y PIN en el surtidor; entre Vík y Höfn hay pocas: reposta siempre que pases por un pueblo.',
      'Las playas de arena negra (Reynisfjara, Diamond Beach) tienen olas traicioneras: nunca des la espalda al mar.',
      'Para las auroras: mira la previsión de nubosidad de vedur.is. Importa más el cielo despejado que el índice Kp.',
      'Lleva crampones ligeros (microspikes) para los senderos helados de las cascadas.',
      'Descarga la app 112 Iceland y registra vuestro itinerario en safetravel.is.'
    ];
    return [
      'Las carreteras F (Tierras Altas) suelen abrir a finales de junio; solo con 4x4 y nunca vadees ríos sin experiencia.',
      'Con el sol de medianoche puedes visitar lugares populares muy temprano o muy tarde, cuando hay menos gente.',
      'Las playas de arena negra tienen olas traicioneras todo el año.',
      'Reserva alojamiento con mucha antelación en verano: la costa sur se llena.',
      'Consulta umferdin.is y safetravel.is antes de cada trayecto.'
    ];
  }

  /* ---------------- Resumen para comparar planes ---------------- */
  function summary(plan) {
    const b = budget(plan);
    const adv = advice(plan);
    const items = plan.days.reduce((s, d) => s + d.items.length, 0);
    const regions = new Set();
    plan.days.forEach(d => d.items.forEach(id => { const a = act(id); if (a && a.reg) regions.add(a.reg); }));
    let changes = 0, missing = 0;
    for (let i = 0; i < plan.days.length - 1; i++) {
      if (!plan.days[i].lodging) missing++;
      if (i > 0 && plan.days[i].lodging && plan.days[i - 1].lodging && plan.days[i].lodging !== plan.days[i - 1].lodging) changes++;
    }
    const auroras = plan.days.reduce((s, d) => s + d.items.filter(id => { const a = act(id); return a && a.night; }).length, 0);
    return {
      days: plan.days.length, nights: Math.max(0, plan.days.length - 1), people: plan.people, items, auroras,
      km: b.km, driveH: b.driveH, total: b.total, perPerson: b.perPerson, car: b.car + b.fuel, lodging: b.lodging, acts: b.acts, food: b.food,
      changes, missing, warnings: adv.filter(x => x.type === 'warn' || x.type === 'danger').length,
      regions: [...regions].map(r => (g.REGIONS || {})[r] || r)
    };
  }

  reindex();
  g.Planner = {
    PACE, DEFAULT_ZONES, setCustom, reindex, act, lodg, allActivities, allLodging, locOf,
    planDates, planMonths, planSeason, access, availableIn, hasAuroraSeason, dayInfo,
    orderPath, splitDays, newPlan, generate, fill, optimize, optimizeDay, suggestLodging, resizeDays,
    lodgingNear, dayPoints, dayStats, budget, feasibility, advice, seasonTips, summary,
    routeCache, routeKey
  };
})(typeof window !== 'undefined' ? window : globalThis);
