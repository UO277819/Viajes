/* Utilidades: geografía, sol, fechas, formato y almacenamiento */
(function (g) {
  'use strict';
  const U = {};

  /* ---------- Geografía ---------- */
  U.toRad = d => d * Math.PI / 180;
  U.haversine = (a, b) => {
    const dLat = U.toRad(b.lat - a.lat), dLon = U.toRad(b.lon - a.lon);
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(U.toRad(a.lat)) * Math.cos(U.toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(s)));
  };
  /* Factor de carretera para tramos cortos (la carretera rodea fiordos y montañas) */
  U.ROAD_FACTOR = 1.3;
  const EDGE_FACTOR = 1.12;

  /* Red de carreteras: distancias mínimas entre nodos (Floyd-Warshall) */
  U.Road = (function () {
    let nodes = null, dist = null, next = null;
    const nearCache = new Map();
    function init() {
      if (nodes || !g.ROAD_NODES) return !!nodes;
      const ids = Object.keys(g.ROAD_NODES), n = ids.length;
      const index = new Map(ids.map((id, i) => [id, i]));
      nodes = ids.map(id => ({ id, lat: g.ROAD_NODES[id][0], lon: g.ROAD_NODES[id][1] }));
      dist = Array.from({ length: n }, () => new Float64Array(n).fill(Infinity));
      next = Array.from({ length: n }, () => new Int16Array(n).fill(-1));
      for (let i = 0; i < n; i++) { dist[i][i] = 0; next[i][i] = i; }
      (g.ROAD_EDGES || []).forEach(([a, b]) => {
        const i = index.get(a), j = index.get(b);
        if (i == null || j == null) return;
        const w = U.haversine(nodes[i], nodes[j]) * EDGE_FACTOR;
        if (w < dist[i][j]) { dist[i][j] = dist[j][i] = w; next[i][j] = j; next[j][i] = i; }
      });
      for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) {
        const dik = dist[i][k]; if (dik === Infinity) continue;
        for (let j = 0; j < n; j++) {
          const v = dik + dist[k][j];
          if (v < dist[i][j]) { dist[i][j] = v; next[i][j] = next[i][k]; }
        }
      }
      return true;
    }
    function nearest(p) {
      const key = p.lat.toFixed(4) + ',' + p.lon.toFixed(4);
      let r = nearCache.get(key);
      if (r) return r;
      r = nodes.map((nd, i) => ({ i, d: U.haversine(p, nd) })).sort((a, b) => a.d - b.d).slice(0, 2);
      nearCache.set(key, r);
      return r;
    }
    function best(a, b) {
      const na = nearest(a), nb = nearest(b);
      let bv = Infinity, bi = -1, bj = -1;
      for (const x of na) for (const y of nb) {
        const v = x.d * U.ROAD_FACTOR + dist[x.i][y.i] + y.d * U.ROAD_FACTOR;
        if (v < bv) { bv = v; bi = x.i; bj = y.i; }
      }
      return { km: bv, i: bi, j: bj };
    }
    function km(a, b) {
      const direct = U.haversine(a, b);
      if (direct < 15 || !init()) return direct * U.ROAD_FACTOR;
      return Math.max(best(a, b).km, direct * 1.1);
    }
    /* Puntos intermedios por carretera (para dibujar si no hay ruta OSRM) */
    function path(a, b) {
      const direct = U.haversine(a, b);
      if (direct < 15 || !init()) return [a, b];
      const r = best(a, b);
      const out = [a];
      let i = r.i, guard = 0;
      if (i < 0) return [a, b];
      out.push(nodes[i]);
      while (i !== r.j && guard++ < 200) { i = next[i][r.j]; if (i < 0) break; out.push(nodes[i]); }
      out.push(b);
      return out;
    }
    return { km, path, init };
  })();
  /* Memoria de distancias por pareja de objetos (las actividades son objetos estables) */
  const kmMemo = new WeakMap();
  U.roadKm = (a, b) => {
    let m = kmMemo.get(a);
    if (!m) { m = new WeakMap(); kmMemo.set(a, m); }
    let v = m.get(b);
    if (v === undefined) { v = U.Road.km(a, b); m.set(b, v); }
    return v;
  };
  /* Velocidad media realista (km/h) según temporada: invierno con hielo/viento */
  U.speed = season => (season === 'w' ? 65 : 75);
  U.legHours = (a, b, season) => {
    const km = U.roadKm(a, b);
    if (km < 0.4) return 0;
    return km / U.speed(season) + 0.08; // + aparcar / maniobras
  };
  U.lerp = (a, b, f) => ({ lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f });
  /* Punto a una fracción f del camino por carretera entre a y b */
  U.alongRoad = (a, b, f) => {
    const p = U.Road.path(a, b);
    if (p.length <= 2) return U.lerp(a, b, f);
    const seg = []; let tot = 0;
    for (let k = 1; k < p.length; k++) { const d = U.haversine(p[k - 1], p[k]); seg.push(d); tot += d; }
    let t = tot * f;
    for (let k = 0; k < seg.length; k++) {
      if (t <= seg[k]) return U.lerp(p[k], p[k + 1], seg[k] ? t / seg[k] : 0);
      t -= seg[k];
    }
    return { lat: b.lat, lon: b.lon };
  };

  /* ---------- Sol (algoritmo NOAA simplificado). Islandia = UTC+0 todo el año ---------- */
  U.sun = (dateStr, lat, lon) => {
    const d = U.parseDate(dateStr);
    const N = Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000) + 1;
    const gm = 2 * Math.PI / 365 * (N - 1);
    const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(gm) - 0.032077 * Math.sin(gm) - 0.014615 * Math.cos(2 * gm) - 0.040849 * Math.sin(2 * gm));
    const decl = 0.006918 - 0.399912 * Math.cos(gm) + 0.070257 * Math.sin(gm) - 0.006758 * Math.cos(2 * gm) + 0.000907 * Math.sin(2 * gm) - 0.002697 * Math.cos(3 * gm) + 0.00148 * Math.sin(3 * gm);
    const latR = U.toRad(lat);
    const cosH = Math.cos(U.toRad(90.833)) / (Math.cos(latR) * Math.cos(decl)) - Math.tan(latR) * Math.tan(decl);
    if (cosH > 1) return { rise: 12, set: 12, daylight: 0, polar: 'night' };
    if (cosH < -1) return { rise: 0, set: 24, daylight: 24, polar: 'day' };
    const H = Math.acos(cosH) * 180 / Math.PI;
    const rise = (720 - 4 * (lon + H) - eq) / 60;
    const set = (720 - 4 * (lon - H) - eq) / 60;
    return { rise, set, daylight: set - rise };
  };

  /* ---------- Fechas ---------- */
  U.parseDate = s => new Date(s + 'T12:00:00Z');
  U.iso = d => d.toISOString().slice(0, 10);
  U.addDays = (s, n) => { const d = U.parseDate(s); d.setUTCDate(d.getUTCDate() + n); return U.iso(d); };
  U.dateRange = (a, b) => {
    const out = []; let s = a, guard = 0;
    while (s <= b && guard < 60) { out.push(s); s = U.addDays(s, 1); guard++; }
    return out;
  };
  U.monthOf = s => U.parseDate(s).getUTCMonth() + 1;
  U.monthsInRange = (a, b) => [...new Set(U.dateRange(a, b).map(U.monthOf))];
  U.isWinterMonth = m => [10, 11, 12, 1, 2, 3, 4].includes(m);
  const DOW = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const MON = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  U.MONTHS_LONG = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  U.fmtDate = s => { const d = U.parseDate(s); return `${DOW[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; };
  U.fmtDateShort = s => { const d = U.parseDate(s); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; };
  U.fmtRange = (a, b) => `${U.fmtDateShort(a)} – ${U.fmtDateShort(b)} ${U.parseDate(b).getUTCFullYear()}`;
  U.fmtMonths = ms => {
    if (!ms || ms.length >= 12) return 'Todo el año';
    return ms.slice().sort((a, b) => a - b).map(m => MON[m - 1]).join(', ');
  };

  /* ---------- Formato ---------- */
  U.fmtH = h => {
    if (h == null || isNaN(h)) return '–';
    const m = Math.round(h * 60);
    if (m < 60) return m + ' min';
    const hh = Math.floor(m / 60), mm = m % 60;
    return mm ? `${hh} h ${String(mm).padStart(2, '0')}` : `${hh} h`;
  };
  U.fmtClock = h => {
    if (h == null || isNaN(h)) return '–';
    let m = Math.round(h * 60); m = ((m % 1440) + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  };
  U.parseClock = s => { const p = String(s || '0:0').split(':').map(Number); return (p[0] || 0) + (p[1] || 0) / 60; };
  U.fmtEur = n => (Math.round(n || 0)).toLocaleString('es-ES') + ' €';
  U.fmtKm = n => Math.round(n || 0).toLocaleString('es-ES') + ' km';
  U.uid = p => (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.clone = o => JSON.parse(JSON.stringify(o));
  U.stars = r => '★'.repeat(Math.round(r || 0)) + '☆'.repeat(5 - Math.round(r || 0));

  /* ---------- Almacenamiento local (navegador) ---------- */
  U.load = (key, def) => {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; }
  };
  U.save = (key, val) => {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  };

  g.U = U;
})(typeof window !== 'undefined' ? window : globalThis);
