/* =========================================================================
   Guía interactiva de Islandia · interfaz
   Pestañas: Mapa · Ruta · Alojamientos · Alquiler de coches · Apps útiles
   Sin asistente, sin presupuesto, sin optimizador: funciona al abrirse.
   ========================================================================= */
(function () {
  'use strict';
  const W = window;
  const U = W.U, MV = W.MapView, Search = W.Search, I = W.ICON;
  const { TRIP, REGIONS, KINDS, PRIORITIES, SEASONS, SOURCE_TYPES, SAFETY_LINKS, SAFETY_TEXT, CONDITIONS_TEXT,
    PLACES, BASES, STAYS, COMPARE_PLATFORMS, ROUTE, CARS, APPS } = W;
  const esc = U.esc;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];

  /* Claves nuevas: no se reutilizan las de la versión anterior (islandia.*), que quedan intactas */
  const K = { favs: 'islandia2.favoritos', puntos: 'islandia2.puntos', filtros: 'islandia2.filtros', migrado: 'islandia2.migrado' };
  const LEGACY_KEYS = ['islandia.plans', 'islandia.current', 'islandia.customActs', 'islandia.customLodging'];

  const DEFAULT_F = { q: '', zone: '', type: 'visitas', imp: 'viable', favs: false };
  const DEFAULT_SF = { base: '', bath: false, kitchen: false, breakfast: false, parking: false };
  const S = {
    tab: 'mapa', f: Object.assign({}, DEFAULT_F), sf: Object.assign({}, DEFAULT_SF),
    stage: null, sel: null, favs: new Set(), puntos: [], createMode: false, lastFocus: null
  };

  const placeById = new Map(PLACES.map(p => [p.id, p]));
  const baseById = new Map(BASES.map(b => [b.id, b]));
  const stayById = new Map(STAYS.map(s => [s.id, s]));
  const VISIT_KINDS = new Set(['cascada', 'glaciar', 'paisaje', 'pueblo', 'termal', 'fauna']);
  const REGION_ORDER = Object.keys(REGIONS);
  const BASE_REGION = { kef: 'reykjavik', reykjavik: 'reykjavik', selfoss: 'sur', hvolsvollur: 'sur', vik: 'vik', sureste: 'sureste' };

  /* ---------------- Utilidades de presentación ---------------- */
  const safeUrl = u => (typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : null);
  const navUrl = q => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}&travelmode=driving`;
  const navCoords = (lat, lon) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=driving`;
  function extBtn(url, label, icon, cls) {
    const u = safeUrl(url);
    if (!u) return '';
    return `<a class="btn ${cls || ''}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${I(icon || 'external', 16)}<span>${esc(label)}</span></a>`;
  }
  const extLink = (url, label) => { const u = safeUrl(url); return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>` : esc(label); };
  const seasonBadge = p => { const s = SEASONS[p.season] || SEASONS.unknown; return `<span class="badge tone-${s.tone}" title="${esc(s.label)}">${esc(s.short)}</span>`; };
  const priorityBadge = p => { const r = PRIORITIES[p.priority]; return r ? `<span class="badge prio-${p.priority}">${esc(r.label)}</span>` : ''; };
  const visitTxt = m => { if (!m) return ''; const h = Math.floor(m / 60), mm = m % 60; return `≈ ${h ? h + ' h' : ''}${h && mm ? ' ' : ''}${mm ? mm + ' min' : ''} de visita (orientativo, sin contar el coche)`; };
  const unknown = v => (v == null || v === '' ? '<span class="tbd">Por confirmar</span>' : esc(v));
  const fmtDate = iso => { const [y, m, d] = String(iso).split('-'); return d ? `${+d}-${+m}-${y}` : iso; };
  let toastT = null;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800); }
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  /* ---------------- Puntos propios (opción discreta) ---------------- */
  function nearestRegion(lat, lon) {
    let best = 'sur', bd = Infinity;
    PLACES.forEach(p => { if (p.scope === 'out') return; const d = U.haversine({ lat, lon }, p); if (d < bd) { bd = d; best = p.region; } });
    return bd > 80 ? 'fuera' : best;
  }
  const customAsPlace = pt => ({
    id: pt.id, name: pt.name, localName: '', aliases: [], kind: 'propio', region: nearestRegion(pt.lat, pt.lon),
    priority: 'recommended', season: 'unknown', custom: true, lat: pt.lat, lon: pt.lon, notes: pt.notes || '', url: pt.url || ''
  });
  function findAny(key) {
    if (!key) return null;
    const [type, id] = key.split(':');
    if (type === 'place') return { type, obj: placeById.get(id) };
    if (type === 'base') return { type, obj: baseById.get(id) };
    if (type === 'stay') return { type, obj: stayById.get(id) };
    if (type === 'custom') { const pt = S.puntos.find(x => x.id === id); return pt ? { type, obj: customAsPlace(pt) } : null; }
    return null;
  }
  const routeStagesOf = id => ROUTE.stages.filter(st => st.main.includes(id) || st.extra.includes(id))
    .map(st => ({ st, main: st.main.includes(id) }));

  /* ---------------- Filtros ---------------- */
  function impOk(p) {
    const viable = p.season !== 'unavailable' && p.scope !== 'out';
    switch (S.f.imp) {
      case 'must': return viable && p.priority === 'must';
      case 'top': return viable && (p.priority === 'must' || p.priority === 'recommended');
      case 'no': return !viable;
      default: return viable;
    }
  }
  function typeOk(p, searching) {
    const t = S.f.type;
    if (t === 'visitas') return searching ? true : (VISIT_KINDS.has(p.kind) || p.kind === 'propio');
    return p.kind === t;
  }
  function filteredPlaces() {
    if (S.f.type === 'alojamiento') return [];
    const q = S.f.q.trim();
    const all = PLACES.concat(S.puntos.map(customAsPlace));
    return all.filter(p => {
      if (S.f.zone && p.region !== S.f.zone) return false;
      if (S.f.favs && !S.favs.has(p.id)) return false;
      if (q) return Search.matches(p, q) && typeOk(p, true); // al buscar se muestran también los no aconsejados, marcados
      return typeOk(p, false) && (p.custom || impOk(p));
    }).sort((a, b) => REGION_ORDER.indexOf(a.region) - REGION_ORDER.indexOf(b.region) ||
      (PRIORITIES[a.priority] || {}).rank - (PRIORITIES[b.priority] || {}).rank || a.name.localeCompare(b.name, 'es'));
  }
  function stayFacts(s) {
    return {
      bath: !!s.bathroom && /^privado/i.test(s.bathroom),
      kitchen: !!s.kitchen && !/^sin/i.test(s.kitchen),
      breakfast: !!s.breakfast && /incluido/i.test(s.breakfast) && !/^no/i.test(s.breakfast),
      parking: !!s.parking
    };
  }
  function filteredStays(fromMapTab) {
    const q = fromMapTab ? S.f.q.trim() : '';
    return STAYS.filter(s => {
      if (fromMapTab) {
        if (S.f.zone && BASE_REGION[s.base] !== S.f.zone) return false;
        if (q && !Search.matches({ name: s.name, localName: s.town, aliases: [], kind: 'alojamiento' }, q)) return false;
        return true;
      }
      const f = stayFacts(s);
      if (S.sf.base && s.base !== S.sf.base) return false;
      if (S.sf.bath && !f.bath) return false;
      if (S.sf.kitchen && !f.kitchen) return false;
      if (S.sf.breakfast && !f.breakfast) return false;
      if (S.sf.parking && !f.parking) return false;
      return true;
    });
  }
  const saveFilters = () => U.save(K.filtros, { f: S.f, sf: S.sf });

  /* =====================================================================
     Render
     ===================================================================== */
  function render(opts) {
    opts = opts || {};
    renderTabs();
    if (!opts.keepPanel) renderPanel();
    if (isMapTab()) renderMap();
    renderDetail();
  }
  const isMapTab = () => S.tab === 'mapa' || S.tab === 'ruta' || S.tab === 'alojamientos';

  function renderTabs() {
    $$('[data-tab]').forEach(b => {
      const on = b.dataset.tab === S.tab;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $('#workspace').hidden = !isMapTab();
    $('#page').hidden = isMapTab();
    document.body.dataset.tab = S.tab;
  }

  function renderPanel() {
    if (S.tab === 'mapa') $('#panel').innerHTML = mapaPanel();
    else if (S.tab === 'ruta') $('#panel').innerHTML = rutaPanel();
    else if (S.tab === 'alojamientos') $('#panel').innerHTML = staysPanel();
    else if (S.tab === 'coches') $('#page').innerHTML = carsPage();
    else if (S.tab === 'apps') $('#page').innerHTML = appsPage();
    if (S.tab === 'mapa') renderResults();
    initSortables();
  }

  /* ---------------- Pestaña Mapa ---------------- */
  function opt(v, label, cur) { return `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(label)}</option>`; }
  function mapaPanel() {
    const zones = Object.entries(REGIONS).filter(([k]) => k !== 'fuera');
    return `
      <div class="panel-head">
        <h2 class="panel-title">Explorar el mapa</h2>
        <label class="search">${I('search', 18)}<span class="sr-only">Buscar lugar</span>
          <input id="q" type="search" placeholder="Buscar: avión, Diamond Beach, auroras…" value="${esc(S.f.q)}" autocomplete="off" data-inp="q"></label>
        <div class="filters">
          <label>Zona<select data-f="zone">${opt('', 'Todas', S.f.zone)}${zones.map(([k, v]) => opt(k, v, S.f.zone)).join('')}</select></label>
          <label>Tipo<select data-f="type">${opt('visitas', 'Lugares para visitar', S.f.type)}${['cascada', 'glaciar', 'paisaje', 'pueblo', 'termal', 'aurora', 'alojamiento', 'servicio', 'propio'].map(k => opt(k, KINDS[k].label, S.f.type)).join('')}</select></label>
          <label>Importancia<select data-f="imp">${opt('viable', 'Todo lo viable en invierno', S.f.imp)}${opt('top', 'Imprescindibles y recomendados', S.f.imp)}${opt('must', 'Solo imprescindibles', S.f.imp)}${opt('no', 'No aconsejado o fuera de temporada', S.f.imp)}</select></label>
          <label class="check"><input type="checkbox" data-f="favs" ${S.f.favs ? 'checked' : ''}> Solo los que «quiero ver»</label>
        </div>
        <div class="result-bar"><span id="count" aria-live="polite"></span>
          <button class="link-btn" data-act="reset">${I('reset', 14)} Restablecer filtros</button></div>
      </div>
      <ul class="results" id="results" aria-label="Resultados"></ul>
      <div class="panel-foot">
        <button class="link-btn" data-act="create">${I('plus', 14)} Añadir un punto propio</button>
        <button class="link-btn" data-act="backup">${I('download', 14)} Copia de seguridad</button>
      </div>`;
  }
  function renderResults() {
    const ul = $('#results'); if (!ul) return;
    let rows = '', n = 0, noun = 'lugares';
    if (S.f.type === 'alojamiento') {
      const list = filteredStays(true); n = list.length; noun = 'alojamientos';
      rows = list.map(s => `<li><button class="row" data-act="open" data-key="stay:${s.id}">
          <span class="row-ic" style="--c:${KINDS.alojamiento.color}">${I('bed', 16)}</span>
          <span class="row-main"><b>${esc(s.name)}</b><small>${esc(baseById.get(s.base).short)} · ${esc(s.capacity4 || 'Capacidad por confirmar')}</small></span></button></li>`).join('');
    } else {
      const list = filteredPlaces(); n = list.length;
      rows = list.map(p => {
        const k = KINDS[p.kind];
        const key = (p.custom ? 'custom:' : 'place:') + p.id;
        return `<li><button class="row ${p.season === 'unavailable' || p.scope === 'out' ? 'is-off' : ''}" data-act="open" data-key="${key}">
          <span class="row-ic" style="--c:${k.color}">${I(k.icon, 16)}</span>
          <span class="row-main"><b>${esc(p.name)}</b><small>${esc(REGIONS[p.region] || '')}${PRIORITIES[p.priority] && !p.custom ? ' · ' + esc(PRIORITIES[p.priority].label) : ''}</small></span>
          ${p.custom ? '' : seasonBadge(p)}${W.Plan.dayOf(p.id) ? `<span class="plan-mark" title="En tu ruta: ${esc(stageLabel(W.Plan.dayOf(p.id)))}">${I('route', 14)}</span>` : ''}${S.favs.has(p.id) ? `<span class="fav-mark" title="Quiero verlo">${I('star', 14)}</span>` : ''}</button></li>`;
      }).join('');
    }
    $('#count').textContent = `${n} ${n === 1 ? noun.slice(0, -1).replace(/e$/, '') : noun}`;
    ul.innerHTML = rows || `<li class="empty">No hay ${noun} con estos filtros.<br><button class="btn small" data-act="reset">${I('reset', 14)} Restablecer filtros</button></li>`;
  }

  /* ---------------- Pestaña Ruta: tu ruta editable (recupera la carga por día de v1) ---------------- */
  const fmtH = U.fmtH, clock = U.fmtClock;
  function placeOrCustom(id) {
    const p = placeById.get(id); if (p) return p;
    const pt = S.puntos.find(x => x.id === id);
    return pt ? customAsPlace(pt) : null;
  }
  const keyFor = p => (p.custom ? 'custom:' : 'place:') + p.id;
  const navName = p => p.nav || (p.town ? `${p.name}, ${p.town}, Iceland` : `${p.lat},${p.lon}`);
  const stageLabel = id => { const st = ROUTE.stages.find(s => s.id === id); return st ? `${st.label} · ${st.title}` : ''; };
  const plannable = p => p && p.season !== 'unavailable' && p.kind !== 'servicio';
  function stageNavUrl(i) {
    const d = W.Plan.dayPoints(i);
    const stops = d.stops.slice(0, 3).map(navName);
    let u = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(navName(d.start))}&destination=${encodeURIComponent(navName(d.end))}&travelmode=driving`;
    if (stops.length) u += `&waypoints=${encodeURIComponent(stops.join('|'))}`;
    return u;
  }
  function rutaPanel() {
    const ps = W.Plan.state;
    return `
      <div class="panel-head">
        <h2 class="panel-title">Ruta</h2>
        <p class="lead">${esc(ROUTE.intro)}</p>
        <p class="sub">Es <b>tu ruta editable</b>: parte de la ruta sugerida y puedes añadir, quitar, arrastrar u ordenar paradas y elegir alojamiento. Se guarda en este navegador.</p>
        <div class="filters">
          <label class="wide">Horas de luz calculadas para<select data-pchg="date">${TRIP.dateOptions.map((d, i) => opt(String(i), `${d.short} (fechas por confirmar)`, String(ps.dateIdx))).join('')}</select></label>
          <label class="check"><input type="checkbox" data-pchg="catalog" ${ps.showCatalog ? 'checked' : ''}> Mostrar en el mapa las actividades no incluidas</label>
        </div>
        <details class="mini"><summary>Cómo usar la ruta: planes A, B y C</summary><ul>${ROUTE.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul><p>${esc(ROUTE.shorterTrip)}</p></details>
        <div class="row-actions">
          <button class="btn small ${S.stage ? '' : 'primary'}" data-act="allroute">${I('route', 15)}<span>Ver toda la ruta</span></button>
          <button class="btn small" data-act="planreset">${I('reset', 15)}<span>Restablecer la ruta sugerida</span></button>
        </div>
      </div>
      <ol class="stages">${ROUTE.stages.map((st, i) => dayCard(st, i)).join('')}</ol>
      <p class="hint">${I('road', 14)} Tiempos de coche con un margen invernal sobre el trazado de OSRM (o estimados «≈» por la red de carreteras mientras carga). No indican si una carretera está abierta: consulta <a href="https://umferdin.is/en" target="_blank" rel="noopener noreferrer">umferdin.is</a> el mismo día.</p>`;
  }
  function dayCard(st, i) {
    const on = S.stage === st.id;
    const color = MV.stageColor(i);
    const s = W.Plan.stats(i);
    const d = s.points;
    const ids = W.Plan.items(st.id);
    const est = s.real ? '' : ' ≈';
    let n = 0, stopIdx = 0;
    const rows = ids.map(id => {
      const p = placeOrCustom(id); if (!p) return '';
      const night = p.kind === 'aurora';
      const leg = night ? null : s.legs[stopIdx++];
      const visit = night ? 'por la noche' : (p.visitMinutes ? fmtH(p.visitMinutes / 60) : '≈ 30 min');
      return `<li class="ditem ${night ? 'night' : ''}" data-id="${esc(id)}">
        <span class="handle" title="Arrastra para mover">${I('menu', 16)}</span>
        <span class="num" style="--c:${color}">${night ? I('sparkles', 12) : ++n}</span>
        <span class="ditem-main"><button class="link-btn strong" data-act="open" data-key="${keyFor(p)}">${esc(p.name)}</button>
          <small>${leg ? `${I('car', 12)} ${fmtH(leg.h)}${leg.real ? '' : ' ≈'} · ` : ''}${I('clock', 12)} ${visit}</small></span>
        <button class="icon-btn x" data-act="planremove" data-id="${esc(id)}" aria-label="Quitar ${esc(p.name)} de la ruta">${I('x', 16)}</button></li>`;
    }).join('');
    const finalLeg = s.legs[d.stops.length];
    const pct = s.capacity ? Math.min(100, s.total / s.capacity * 100) : 0;
    const inPlanAll = new Set(ROUTE.stages.flatMap(x => W.Plan.items(x.id)));
    const extras = st.extra.filter(id => !inPlanAll.has(id) && plannable(placeById.get(id)));
    const way = st.from ? W.Plan.suggestions(i, PLACES.filter(p => plannable(p) && p.scope !== 'out' && p.kind !== 'aurora' && !inPlanAll.has(p.id) && !st.extra.includes(p.id) && (p.visitMinutes || 60) <= 90), 3) : [];
    const candidates = st.from ? PLACES.concat(S.puntos.map(customAsPlace)).filter(p => plannable(p) && p.scope !== 'out' && !ids.includes(p.id))
      .map(p => ({ p, h: W.Plan.detour(i, p) })).sort((a, b) => a.h - b.h).slice(0, 30) : [];
    const base = st.base ? baseById.get(st.base) : null;
    const chosen = W.Plan.state.stays[st.id];
    const stayRef = d.stops.length ? d.stops[d.stops.length - 1] : d.start;
    const stayOpts = base ? STAYS.map(x => ({ x, h: U.legHours(stayRef, x, 'w') })).sort((a, b) => a.h - b.h) : [];
    return `<li class="stage ${on ? 'on' : ''}" style="--c:${color}">
      <button class="stage-head" data-act="stage" data-id="${st.id}" aria-expanded="${on}">
        <span class="stage-num">${esc(st.label)}</span><b>${esc(st.title)}</b><small>${esc(U.fmtDate(s.date))} · ${esc(st.zone)}</small></button>
      <div class="stage-body">
        ${st.from ? `<p class="day-stats">
            <span title="Salida y puesta de sol">${I('sparkles', 13)} Luz ${clock(s.sun.rise)}–${clock(s.sun.set)} (${fmtH(s.sun.daylight)})</span>
            <span class="${s.overDrive ? 'bad' : ''}" title="Coche">${I('car', 13)} ${fmtH(s.drive)}${est} · ${Math.round(s.km)} km</span>
            <span title="Visitas">${I('clock', 13)} ${fmtH(s.visit)} de visitas</span></p>
          <div class="loadbar" title="${fmtH(s.total)} ocupadas de unas ${fmtH(s.capacity)} útiles"><div class="${s.over ? 'over' : pct > 85 ? 'mid' : ''}" style="width:${pct}%"></div></div>
          ${s.over ? `<p class="warn-line">${I('alert', 15)} Día sobrecargado: ${fmtH(s.total)} entre coche y visitas para unas ${fmtH(s.capacity)} útiles. Quita o mueve alguna parada.</p>` : ''}
          ${s.overDrive ? `<p class="warn-line">${I('alert', 15)} ${fmtH(s.drive)} de coche, más de las ${s.maxDrive} h orientativas por día en invierno.</p>` : ''}
          <p class="sub">${I('nav', 13)} Salida: ${esc(d.start.name)}</p>` : `<p>${esc(st.summary)}</p>`}
        <ol class="ditems" data-stage="${st.id}">${rows}</ol>
        ${st.from && !ids.length ? '<p class="empty small">Jornada sin paradas: día libre o de traslado. Añade actividades abajo.</p>' : ''}
        ${st.from && finalLeg ? `<p class="sub">${I('bed', 13)} Hasta ${esc(d.end.name)}: ${fmtH(finalLeg.h)}${finalLeg.real ? '' : ' ≈'}</p>` : ''}
        ${st.from ? `<label class="add-line"><span class="sr-only">Añadir actividad a ${esc(st.label)}</span>
          <select data-pchg="add" data-stage="${st.id}"><option value="">＋ Añadir actividad a esta jornada…</option>
          ${candidates.map(({ p, h }) => { const other = W.Plan.dayOf(p.id); return `<option value="${esc(p.id)}">${esc(p.name)} · desvío ${fmtH(h)}${other ? ' (ahora en ' + esc(ROUTE.stages.find(x => x.id === other).label) + ')' : ''}</option>`; }).join('')}</select></label>` : ''}
        ${extras.length ? `<p class="sub">Sugeridas si queda tiempo:</p><div class="chips">${extras.map(id => `<button class="chip is-extra" data-act="planadd" data-id="${id}" data-stage="${st.id}" title="Añadir a ${esc(st.label)}">${I('plus', 13)}${esc(placeById.get(id).name)}</button>`).join('')}</div>` : ''}
        ${way.length ? `<p class="sub">Te pilla de camino:</p><div class="chips">${way.map(({ p, h }) => `<button class="chip is-extra" data-act="planadd" data-id="${p.id}" data-stage="${st.id}">${I('plus', 13)}${esc(p.name)} <small>(+${fmtH(Math.max(h, 0.1))})</small></button>`).join('')}</div>` : ''}
        ${base ? `<label class="stay-line"><span>${I('bed', 15)} Dormir en ${esc(base.short)}:</span>
          <select data-pchg="stay" data-stage="${st.id}"><option value="">Zona de ${esc(base.short)} (sin elegir alojamiento)</option>
          ${stayOpts.map(({ x, h }) => `<option value="${x.id}" ${x.id === chosen ? 'selected' : ''}>${esc(x.name)} · ${esc(baseById.get(x.base).short)} · a ${fmtH(h)}</option>`).join('')}</select></label>
          ${chosen ? '<p class="sub">Elegido por vosotros, sin reservar.</p>' : ''}` : (st.from ? `<p class="sub">${I('bed', 13)} Sin nueva noche si el vuelo sale de madrugada.</p>` : '')}
        <p class="warn-line">${I('alert', 15)} ${esc(st.warning)}</p>
        ${st.planB !== '—' ? `<details class="mini"><summary>Si hace mal tiempo</summary><p><b>Plan B:</b> ${esc(st.planB)}</p><p><b>Plan C:</b> ${esc(st.planC)}</p></details>` : ''}
        <div class="row-actions">
          <button class="btn small" data-act="stage" data-id="${st.id}">${I('map', 15)}<span>Ver en el mapa</span></button>
          ${d.stops.length > 1 ? `<button class="btn small" data-act="planorder" data-stage="${st.id}">${I('route', 15)}<span>Ordenar paradas</span></button>` : ''}
          ${st.from ? extBtn(stageNavUrl(i), 'Abrir navegación', 'nav', 'small') : ''}
        </div>
      </div></li>`;
  }
  function initSortables() {
    (S.sortables || []).forEach(x => x.destroy()); S.sortables = [];
    if (!W.Sortable || S.tab !== 'ruta') return;
    $$('.ditems').forEach(ul => S.sortables.push(new W.Sortable(ul, {
      group: 'ruta', handle: '.handle', animation: 150, delay: 120, delayOnTouchOnly: true,
      onStart: () => { S.dragging = true; },
      onEnd: ev => {
        S.dragging = false;
        if (ev.from === ev.to && ev.oldIndex === ev.newIndex) return;
        $$('.ditems').forEach(l => W.Plan.setOrder(l.dataset.stage, $$('li[data-id]', l).map(li => li.dataset.id)));
        afterPlan();
      }
    })));
  }
  /* Bloque «tu ruta» de la ficha de un lugar */
  function planBlock(p) {
    const near = W.Plan.nearestBases(p, 2);
    const dist = `<p class="sub">${I('car', 13)} Desde dónde se duerme (≈ por carretera, sin tráfico ni cierres): ${near.map(({ b, h }) => `${esc(b.short)} ${fmtH(h)}`).join(' · ')}</p>`;
    if (!plannable(p)) return `<div class="plan-box"><p class="sub">No se puede añadir a la ruta: no está previsto en esta temporada.</p></div>${dist}`;
    const sid = W.Plan.dayOf(p.id);
    const opts = ROUTE.stages.map((s, i) => ({ s, i })).filter(x => x.s.from)
      .map(({ s, i }) => `<option value="${s.id}" ${s.id === sid ? 'disabled' : ''}>${esc(s.label)} · ${esc(s.title)} (desvío ${fmtH(W.Plan.detour(i, p))})</option>`).join('');
    return `<div class="plan-box">
      ${sid ? `<p>${I('route', 15)} En tu ruta: <button class="link-btn" data-act="gostage" data-id="${sid}">${esc(stageLabel(sid))}</button></p>` : `<p>${I('route', 15)} No está en tu ruta.${p.scope === 'out' ? ' Está fuera de la ruta base: añade muchos kilómetros.' : ''}</p>`}
      <div class="row-actions"><select data-pchg="addto" data-id="${esc(p.id)}" aria-label="${sid ? 'Mover a otra jornada' : 'Añadir a una jornada'}"><option value="">${sid ? 'Mover a otra jornada…' : '＋ Añadir a una jornada…'}</option>${opts}</select>
      ${sid ? `<button class="btn small" data-act="planremove" data-id="${esc(p.id)}">Quitar de la ruta</button>` : ''}</div></div>${dist}`;
  }
  function stayPlanBlock(s) {
    const nights = ROUTE.stages.filter(x => x.base);
    const mine = nights.filter(x => W.Plan.state.stays[x.id] === s.id);
    return `<div class="plan-box">
      ${mine.length ? `<p>${I('bed', 15)} Elegido para: ${mine.map(x => esc(x.label)).join(', ')} (sin reservar)</p>` : ''}
      <select data-pchg="stayfor" data-id="${s.id}" aria-label="Elegir este alojamiento para una noche"><option value="">Elegirlo para la noche de…</option>
      ${nights.map(x => `<option value="${x.id}">${esc(x.label)} · ${esc(x.title)} (base ${esc(baseById.get(x.base).short)})</option>`).join('')}</select></div>`;
  }
  function afterPlan(msg) {
    if (S.tab === 'ruta' || S.tab === 'mapa') renderPanel();
    if (isMapTab()) renderMap();
    renderDetail();
    if (msg) toast(msg);
  }
  function planChange(t) {
    const k = t.dataset.pchg;
    if (k === 'date') { W.Plan.setDateIdx(+t.value); renderPanel(); return; }
    if (k === 'catalog') { W.Plan.setShowCatalog(t.checked); renderMap(); return; }
    if (k === 'add' && t.value) { const p = placeOrCustom(t.value); W.Plan.add(t.value, t.dataset.stage); afterPlan(`${p.name}: añadida a ${stageLabel(t.dataset.stage)}`); return; }
    if (k === 'addto' && t.value) { W.Plan.add(t.dataset.id, t.value); afterPlan(`Añadida a ${stageLabel(t.value)}`); return; }
    if (k === 'stay') { W.Plan.setStay(t.dataset.stage, t.value || null); afterPlan(t.value ? `${stayById.get(t.value).name} elegido (sin reservar)` : null); return; }
    if (k === 'stayfor' && t.value) { W.Plan.setStay(t.value, t.dataset.id); afterPlan(`Elegido para ${stageLabel(t.value)} (sin reservar)`); }
  }

  /* ---------------- Pestaña Alojamientos ---------------- */
  function staysPanel() {
    const list = filteredStays(false);
    const byBase = BASES.map(b => ({ b, items: list.filter(s => s.base === b.id) })).filter(x => x.items.length || !S.sf.base || S.sf.base === x.b.id);
    const chk = (k, label) => `<label class="check"><input type="checkbox" data-sf="${k}" ${S.sf[k] ? 'checked' : ''}> ${label}</label>`;
    return `
      <div class="panel-head">
        <h2 class="panel-title">Dónde dormir</h2>
        <p class="lead">Candidatos para <b>4 adultos</b> por zona de pernocta. <b>Nada está reservado</b> y no se muestran precios calculados: la disponibilidad y el precio final se comprueban en la web de cada alojamiento con las fechas elegidas.</p>
        <div class="filters">
          <label>Zona<select data-sf="base">${opt('', 'Todas las bases', S.sf.base)}${BASES.map(b => opt(b.id, b.name.replace(/^Dormir en /, '').replace(/^Dos noches en /, ''), S.sf.base)).join('')}</select></label>
          <fieldset class="checks"><legend>Mostrar solo si está confirmado:</legend>
            ${chk('bath', 'Baño privado')}${chk('kitchen', 'Cocina')}${chk('breakfast', 'Desayuno incluido')}${chk('parking', 'Aparcamiento')}</fieldset>
        </div>
        <div class="result-bar"><span aria-live="polite">${list.length} ${list.length === 1 ? 'alojamiento' : 'alojamientos'}</span>
          <button class="link-btn" data-act="resetstays">${I('reset', 14)} Restablecer</button></div>
      </div>
      ${byBase.map(({ b, items }) => `
        <section class="base-group">
          <h3><button class="link-btn strong" data-act="open" data-key="base:${b.id}">${I('bed', 16)} ${esc(b.name)}</button> <small>${esc(b.nights)}</small></h3>
          <p class="sub">${esc(b.why)}</p>
          ${items.map(stayCard).join('') || '<p class="empty small">Ningún candidato cumple los filtros (los datos sin confirmar no cuentan).</p>'}
        </section>`).join('')}
      <section class="base-group">
        <h3>Comparar disponibilidad</h3>
        <ul class="plain">${COMPARE_PLATFORMS.map(c => `<li>${c.url ? extLink(c.url, c.name) : esc(c.name)}: ${esc(c.note)}</li>`).join('')}</ul>
        <p class="sub">Busca siempre con 4 adultos y las mismas noches. Un botón «Consultar disponibilidad» no significa que haya oferta.</p>
      </section>`;
  }
  function stayCard(s) {
    return `<article class="stay">
      <h4><button class="link-btn strong" data-act="open" data-key="stay:${s.id}">${esc(s.name)}</button></h4>
      <p class="sub">${esc(s.town)}</p>
      <dl class="facts">
        <div><dt>4 adultos</dt><dd>${unknown(s.capacity4)}</dd></div>
        <div><dt>Baño</dt><dd>${unknown(s.bathroom)}</dd></div>
        <div><dt>Cocina</dt><dd>${unknown(s.kitchen)}</dd></div>
        <div><dt>Desayuno</dt><dd>${unknown(s.breakfast)}</dd></div>
      </dl>
      <div class="row-actions">
        ${extBtn(s.officialUrl, 'Web oficial', 'external', 'small')}
        <button class="btn small" data-act="open" data-key="stay:${s.id}">${I('map', 15)}<span>Ver en el mapa</span></button>
        ${extBtn(s.bookingUrl, 'Consultar disponibilidad', 'search', 'small')}
      </div></article>`;
  }

  /* ---------------- Páginas: coches y apps ---------------- */
  function carsPage() {
    const c = CARS;
    return `<div class="page-inner">
      <header class="page-head"><p class="kicker">${I('car', 16)} Directorio, sin reservas ni calculadoras</p><h2>Alquiler de coches</h2><p class="lead">${esc(c.intro)}</p></header>
      <div class="note-card">${I('clock', 18)}<p>${esc(c.pickup)}</p></div>
      <h3>Compañías y comparadores</h3>
      <p class="sub">Sin ranking: abrid varias webs y comparad la misma búsqueda (misma clase de coche, fechas y coberturas). Nadie es «el más barato» sin cotizaciones simultáneas.</p>
      <div class="grid">${c.providers.map(p => `<article class="card">
          <h4>${esc(p.name)}</h4><p>${esc(p.why)}</p><p class="sub"><b>Qué verificar:</b> ${esc(p.check)}</p>
          ${extBtn(p.url, 'Abrir web oficial', 'external', 'small')}</article>`).join('')}</div>
      <h3 id="checklist-title">Qué comprobar antes de pagar</h3>
      <ol class="checklist" aria-labelledby="checklist-title">${c.checklist.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
      <button class="btn small" data-act="copylist">${I('copy', 15)}<span>Copiar la lista</span></button>
      <h3>Tasa por kilómetro (desde 2026)</h3>
      <div class="info-grid">
        <div><h4>Qué es</h4><p>${esc(c.kmFee.what)}</p></div>
        <div><h4>Por qué revisar el contrato</h4><p>${esc(c.kmFee.why)}</p></div>
        <div><h4>Fuente oficial</h4><p>${extLink(c.kmFee.official.url, c.kmFee.official.label)}</p></div>
        <div><h4>Ejemplo: Blue Car Rental</h4><p>${esc(c.kmFee.example)} ${extLink(c.kmFee.exampleLink.url, 'Ver su página')}</p></div>
      </div>
      <h3>Seguros</h3><p>${esc(c.insurance)}</p>
      <h3>Combustible</h3><p>${esc(c.fuel)}</p>
      <h3>Aparcamientos de pago</h3><p>${esc(c.parking.text)}</p>
      <ul class="plain">${c.parking.links.map(l => `<li>${extLink(l.url, l.label)}</li>`).join('')}</ul>
      <p class="hint">Importes y condiciones comprobados el ${fmtDate(TRIP.contentReviewedAt)}; pueden cambiar.</p>
    </div>`;
  }
  function appsPage() {
    return `<div class="page-inner">
      <header class="page-head"><p class="kicker">${I('phone', 16)} Para decidir durante el viaje</p><h2>Apps útiles</h2>
        <p class="lead">Carreteras, viento, auroras, navegación, aparcamientos y emergencias. Ninguna sustituye la información oficial actualizada: consúltala el mismo día.</p></header>
      ${APPS.map(gr => `<section class="app-group"><h3>${esc(gr.group)}</h3><div class="grid">
        ${gr.items.map(a => `<article class="card">
          <h4>${esc(a.name)}</h4><p class="tag">${esc(a.type)}</p><p>${esc(a.what)}</p>
          <div class="row-actions">${a.links.map(([l, u]) => extBtn(u, l, 'external', 'small')).join('')}</div></article>`).join('')}
      </div></section>`).join('')}
      <p class="hint">Enlaces a webs oficiales de cada proveedor (comprobados el ${fmtDate(TRIP.contentReviewedAt)}). No se enlazan tiendas ni APK de terceros.</p>
    </div>`;
  }

  /* ---------------- Mapa ---------------- */
  function mapView() {
    const v = { places: [], auroras: [], bases: [], stays: [], custom: [], planItems: [], route: null, selected: S.sel };
    if (S.tab === 'mapa') {
      filteredPlaces().forEach(p => {
        if (p.custom) v.custom.push(S.puntos.find(x => x.id === p.id));
        else if (p.kind === 'aurora') v.auroras.push({ p });
        else v.places.push({ p, inPlan: !!W.Plan.dayOf(p.id) });
      });
      if (S.f.type === 'alojamiento') v.stays = filteredStays(true).map(s => ({ s }));
      v.bases = BASES.map(b => ({ b }));
    } else if (S.tab === 'ruta') {
      const sel = S.stage;
      v.route = { selected: sel, stages: ROUTE.stages.map((x, idx) => ({ id: x.id, idx, pts: W.Plan.dayPoints(idx).pts })) };
      const inPlan = new Set();
      ROUTE.stages.forEach((x, idx) => {
        let n = 0;
        W.Plan.items(x.id).forEach(id => { const p = placeOrCustom(id); if (!p) return; inPlan.add(id); v.planItems.push({ p, n: p.kind === 'aurora' ? 0 : ++n, color: MV.stageColor(idx), dim: !!sel && sel !== x.id }); });
      });
      if (W.Plan.state.showCatalog) PLACES.filter(p => !inPlan.has(p.id) && plannable(p) && p.scope !== 'out' && p.kind !== 'aurora').forEach(p => v.places.push({ p, catalog: true }));
      S.puntos.filter(pt => !inPlan.has(pt.id)).forEach(pt => v.custom.push(pt));
      const st = sel && ROUTE.stages.find(x => x.id === sel);
      v.bases = BASES.map(b => ({ b, hi: !!st && (st.base === b.id || st.from === b.id), dim: !!st && st.base !== b.id && st.from !== b.id }));
      v.stays = Object.values(W.Plan.state.stays).map(id => stayById.get(id)).filter(Boolean).map(s => ({ s }));
    } else if (S.tab === 'alojamientos') {
      v.bases = BASES.map(b => ({ b, hi: S.sf.base === b.id, dim: !!S.sf.base && S.sf.base !== b.id }));
      v.stays = filteredStays(false).map(s => ({ s }));
    }
    return v;
  }
  function renderMap() {
    if (!W.L) return; // sin Leaflet: la guía sigue funcionando sin mapa
    const v = mapView();
    MV.render(v);
    renderLegend(v);
  }
  function renderLegend(v) {
    const items = [];
    const kinds = new Set(v.places.map(x => x.p.kind));
    if (v.auroras.length) kinds.add('aurora');
    if (v.stays.length) kinds.add('alojamiento');
    if (v.custom.length) kinds.add('propio');
    [...kinds].forEach(k => items.push(`<li><span class="lg-dot" style="--c:${KINDS[k].color}">${I(KINDS[k].icon, 11)}</span>${esc(KINDS[k].label)}</li>`));
    if (v.bases.length) items.push(`<li><span class="lg-base">${I('bed', 11)}</span>Bases para dormir</li>`);
    if (v.planItems.length) items.push('<li><span class="lg-num">1</span>Paradas de tu ruta (color por jornada)</li>');
    if (v.places.some(x => x.catalog)) items.push('<li><span class="lg-dot lg-cat"></span>Actividades no incluidas</li>');
    if (v.places.some(x => x.inPlan)) items.push('<li><span class="lg-dot lg-inplan"></span>Ya en tu ruta</li>');
    if (v.route) items.push('<li><span class="lg-line"></span>Trazado orientativo por etapa</li>');
    $('#legend').innerHTML = `<h4>En el mapa</h4><ul>${items.join('')}</ul>${S.tab === 'mapa' ? '<p>Los lugares secundarios aparecen al acercar el mapa.</p>' : ''}`;
  }
  function fitCurrent() {
    if (!W.L) return;
    if (S.tab === 'ruta') {
      const i = S.stage ? W.Plan.idxOf(S.stage) : -1;
      const pts = i >= 0 ? W.Plan.dayPoints(i).pts.concat(W.Plan.dayPoints(i).nights) : ROUTE.stages.flatMap((x, k) => W.Plan.dayPoints(k).pts);
      MV.fit(pts, 10);
    } else if (S.tab === 'alojamientos') {
      MV.fit(filteredStays(false).concat(BASES.filter(b => !S.sf.base || b.id === S.sf.base)), 11);
    } else {
      const pts = filteredPlaces();
      if (pts.length) MV.fit(pts, 11); else MV.fit(BASES, 8);
    }
  }

  /* =====================================================================
     Ficha (panel lateral en escritorio, hoja inferior en móvil)
     ===================================================================== */
  function renderDetail() {
    const box = $('#detail');
    const it = findAny(S.sel);
    const mbox = $('.map-box');
    if (!it || !it.obj || !isMapTab()) { box.hidden = true; box.innerHTML = ''; mbox.classList.remove('has-detail'); return; }
    mbox.classList.add('has-detail');
    if (it.type === 'place') box.innerHTML = placeDetail(it.obj);
    else if (it.type === 'stay') box.innerHTML = stayDetail(it.obj);
    else if (it.type === 'base') box.innerHTML = baseDetail(it.obj);
    else box.innerHTML = customDetail(it.obj);
    box.hidden = false;
    box.scrollTop = 0;
    if (it.type === 'place') loadPhoto(it.obj);
  }
  function head(kicker, title, local) {
    return `<header class="d-head"><div><p class="kicker">${kicker}</p><h2 id="detailTitle" tabindex="-1">${esc(title)}</h2>${local ? `<p class="d-local" lang="is">${esc(local)}</p>` : ''}</div>
      <button class="icon-btn" data-act="close" aria-label="Cerrar ficha">${I('x', 20)}</button></header>`;
  }
  function sourcesBlock(sources, reviewed) {
    if (!sources || !sources.length) return '';
    return `<details class="d-sources"><summary>Fuentes y fecha de revisión</summary><ul>
      ${sources.map(s => `<li>${extLink(s.url, s.label)} <small>· ${esc(SOURCE_TYPES[s.type] || s.type)} · enlace comprobado el ${fmtDate(s.checked)}${s.note ? ' · ' + esc(s.note) : ''}</small></li>`).join('')}
      </ul>${reviewed ? `<p class="sub">Ficha revisada el ${fmtDate(reviewed)}. Las experiencias de viajeros o redes sociales no confirman apertura ni seguridad.</p>` : ''}</details>`;
  }
  function placeDetail(p) {
    const k = KINDS[p.kind];
    const fav = S.favs.has(p.id);
    const stages = routeStagesOf(p.id);
    const a = p.aurora;
    return `${head(`${I(k.icon, 14)} ${esc(k.one)} · ${esc(REGIONS[p.region] || '')}`, p.name, p.localName)}
      <div class="d-photo" id="dPhoto"><div class="ph-skel"></div></div>
      <div class="badges">${priorityBadge(p)}${seasonBadge(p)}${p.scope === 'out' ? '<span class="badge tone-off">Fuera de la ruta base</span>' : ''}</div>
      <div class="d-actions">
        ${extBtn(navUrl(p.nav || `${p.lat},${p.lon}`), 'Cómo llegar', 'nav', 'primary')}
        ${p.links.official ? extBtn(p.links.official.url, p.links.official.label, 'info') : ''}
        ${p.links.readMore ? extBtn(p.links.readMore.url, 'Leer más: ' + p.links.readMore.label, 'book') : ''}
        ${p.links.booking ? extBtn(p.links.booking.url, p.links.booking.label, 'external') : ''}
      </div>
      ${planBlock(p)}
      <section><h3>Por qué visitarlo</h3><p>${esc(p.teaser)}</p>${p.visitMinutes ? `<p class="sub">${I('clock', 14)} ${visitTxt(p.visitMinutes)}</p>` : ''}</section>
      ${a ? `<section class="d-aurora"><h3>Para intentar ver auroras</h3><dl class="facts">
          <div><dt>Cielo oscuro</dt><dd>${esc(a.dark)}</dd></div><div><dt>Acceso</dt><dd>${esc(a.access)}</dd></div>
          <div><dt>Riesgo nocturno</dt><dd>${esc(a.risk)}</dd></div><div><dt>Alternativa</dt><dd>No desplazarse y mirar desde el alojamiento.</dd></div></dl>
          <p>No hay garantía ni porcentaje fiable de ver auroras: dependen de las nubes y de la actividad solar. La previsión útil se consulta en los días previos en ${extLink('https://en.vedur.is/weather/forecasts/aurora/', 'Vedur (nubosidad y auroras)')}.</p></section>` : ''}
      ${p.winter ? `<section><h3>En invierno</h3><p>${esc(p.winter)}</p></section>` : ''}
      ${p.safety ? `<section class="d-safety"><h3>${I('alert', 16)} Precauciones</h3><p>${esc(p.safety)}</p></section>` : ''}
      ${stages.length ? `<p class="sub">${I('route', 14)} En la ruta: ${stages.map(({ st, main }) => `<button class="link-btn" data-act="gostage" data-id="${st.id}">${esc(st.label)}</button> (${main ? 'prioritario' : 'si queda tiempo'})`).join(', ')}</p>` : ''}
      <p class="d-verify">${I('clock', 14)} ${esc(CONDITIONS_TEXT)} Verificar antes de ir.</p>
      <button class="btn fav ${fav ? 'on' : ''}" data-act="fav" data-id="${p.id}" aria-pressed="${fav}">${I('star', 16)}<span>${fav ? 'En mi lista «quiero verlo»' : 'Quiero verlo'}</span></button>
      ${sourcesBlock(p.sources, p.lastReviewedAt)}`;
  }
  function stayDetail(s) {
    const b = baseById.get(s.base);
    return `${head(`${I('bed', 14)} Alojamiento candidato · ${esc(b.short)}`, s.name, s.town)}
      <div class="badges"><span class="badge tone-muted">Sin reservar · disponibilidad por confirmar</span></div>
      <div class="d-actions">
        ${extBtn(s.officialUrl, 'Web oficial', 'external', 'primary')}
        ${s.roomsUrl ? extBtn(s.roomsUrl, 'Habitaciones', 'bed') : ''}
        ${extBtn(s.bookingUrl, 'Consultar disponibilidad (Booking)', 'search')}
        ${extBtn(s.googleUrl, 'Comparar en Google Hotels', 'search')}
        ${extBtn(navCoords(s.lat, s.lon), 'Cómo llegar', 'nav')}
      </div>
      ${stayPlanBlock(s)}
      <dl class="facts">
        <div><dt>4 adultos</dt><dd>${unknown(s.capacity4)}</dd></div>
        <div><dt>Camas</dt><dd>${unknown(s.beds)}</dd></div>
        <div><dt>Baño</dt><dd>${unknown(s.bathroom)}</dd></div>
        <div><dt>Cocina</dt><dd>${unknown(s.kitchen)}</dd></div>
        <div><dt>Desayuno</dt><dd>${unknown(s.breakfast)}</dd></div>
        <div><dt>Aparcamiento</dt><dd>${unknown(s.parking)}</dd></div>
        <div><dt>Entrada</dt><dd>${unknown(s.checkIn)}</dd></div>
      </dl>
      <section><h3>Ventaja</h3><p>${esc(s.advantage)}</p><h3>Inconveniente</h3><p>${esc(s.drawback)}</p></section>
      ${s.priceNote ? `<p class="note-card small">${I('info', 16)}<span>${esc(s.priceNote)}</span></p>` : ''}
      ${s.facts.length ? `<section><h3>Comprobado en su web</h3><ul class="plain">${s.facts.map(f => `<li>${I('check', 14)} ${esc(f)}</li>`).join('')}</ul></section>` : ''}
      ${s.pending.length ? `<section><h3>Por confirmar</h3><ul class="plain">${s.pending.map(f => `<li>${esc(f)}</li>`).join('')}</ul></section>` : ''}
      <p class="sub">Información revisada el ${fmtDate(s.verifiedAt)}. No es una reserva ni una tarifa disponible.</p>`;
  }
  function baseDetail(b) {
    const items = STAYS.filter(s => s.base === b.id);
    return `${head(`${I('bed', 14)} Zona de pernocta · ${esc(b.nights)}`, b.name, '')}
      <div class="d-actions">${extBtn(navUrl(b.nav), 'Cómo llegar', 'nav', 'primary')}</div>
      <section><h3>Por qué dormir aquí</h3><p>${esc(b.why)}</p></section>
      <section><h3>Candidatos (${items.length})</h3><ul class="plain">${items.map(s => `<li><button class="link-btn" data-act="open" data-key="stay:${s.id}">${esc(s.name)}</button> <small>· ${esc(s.capacity4 || 'Capacidad por confirmar')}</small></li>`).join('')}</ul></section>
      <p class="sub">Es una recomendación logística de zona, no una reserva concreta.</p>`;
  }
  function customDetail(p) {
    return `${head(`${I('star', 14)} Punto propio · ${esc(REGIONS[p.region] || '')}`, p.name, '')}
      <div class="d-actions">${extBtn(navCoords(p.lat, p.lon), 'Cómo llegar', 'nav', 'primary')}${p.url ? extBtn(p.url, 'Enlace guardado', 'external') : ''}</div>
      ${planBlock(p)}
      ${p.notes ? `<section><h3>Notas</h3><p class="pre">${esc(p.notes)}</p></section>` : ''}
      <p class="d-verify">${I('alert', 14)} Un vídeo o una recomendación de redes no confirma que el lugar esté abierto, sea seguro o accesible en invierno. Contrástalo con una fuente oficial.</p>
      <div class="row-actions"><button class="btn small" data-act="editpoint" data-id="${p.id}">Editar</button><button class="btn small danger" data-act="delpoint" data-id="${p.id}">Eliminar</button></div>`;
  }
  function openKey(key, opts) {
    S.lastFocus = document.activeElement;
    S.sel = key;
    renderDetail();
    MV.highlight(key);
    if (!opts || opts.focusMap !== false) MV.focus(key, 10);
    const h = $('#detailTitle'); if (h) h.focus({ preventScroll: true });
  }
  function closeDetail() {
    S.sel = null; renderDetail(); MV.highlight(null);
    if (S.lastFocus && document.body.contains(S.lastFocus)) S.lastFocus.focus();
  }

  /* ---------------- Fotos (Wikimedia Commons) ---------------- */
  const photoTarget = p => ({ id: p.id, lat: p.lat, lon: p.lon, n: p.name, w: p.localName || p.name, cat: p.kind === 'cascada' ? 'cascada' : p.kind, night: p.kind === 'aurora', custom: !!p.custom });
  const midUrl = it => (it.big.includes('/1280px-') ? it.big.replace('/1280px-', '/500px-') : it.big);
  function loadPhoto(p) {
    const box = $('#dPhoto'); if (!box || !W.Photos) { if (box) box.remove(); return; }
    W.Photos.find(photoTarget(p)).then(items => {
      if (!box.isConnected) return;
      if (!items.length) { box.remove(); return; }
      const it = items[0];
      box.innerHTML = `<button class="ph-main" data-act="gallery" data-i="0" aria-label="Ver fotos de ${esc(p.name)}"><img src="${esc(midUrl(it))}" alt="${esc(it.title)}" loading="lazy" onerror="this.closest('.d-photo').remove()"></button>
        <p class="credit">${I('camera', 12)} ${esc(it.author || 'Autor desconocido')}${it.license ? ' · ' + esc(it.license) : ''} · Wikimedia Commons${items.length > 1 ? ` · <button class="link-btn" data-act="gallery" data-i="0">Ver ${items.length} fotos</button>` : ''}</p>
        <p class="credit">Fotos tomadas cerca del lugar por usuarios de Commons: pueden ser de otra estación o de los alrededores.</p>`;
      G.items = items; G.place = p;
    }).catch(() => { if (box.isConnected) box.remove(); });
  }
  const G = { items: [], i: 0, place: null };
  function openGallery(i) {
    if (!G.items.length) return;
    S.lastFocus = document.activeElement;
    $('#gallery').classList.add('on'); $('#gallery').setAttribute('aria-hidden', 'false');
    $('#gTitle').textContent = G.place ? G.place.name : '';
    $('#gThumbs').innerHTML = G.items.map((it, k) => `<button class="gt" data-act="gthumb" data-i="${k}" aria-label="Foto ${k + 1}"><img src="${esc(it.small)}" alt="" loading="lazy" onerror="this.parentNode.remove()"></button>`).join('');
    showPhoto(i);
    $('#gClose').focus();
  }
  function showPhoto(i) {
    G.i = (i + G.items.length) % G.items.length;
    const it = G.items[G.i], img = $('#gImg');
    $('#gMsg').textContent = 'Cargando…';
    img.onload = () => { $('#gMsg').textContent = ''; };
    img.onerror = () => { $('#gMsg').textContent = 'Esta foto no se pudo cargar.'; };
    img.src = it.big; img.alt = it.title;
    $('#gCount').textContent = `${G.i + 1} / ${G.items.length}`;
    $('#gCap').innerHTML = `<b>${esc(it.title)}</b><span>${I('camera', 12)} ${esc(it.author || 'Autor desconocido')}${it.license ? ' · ' + esc(it.license) : ''} · ${extLink(it.page, 'Ver en Wikimedia Commons')}</span>`;
    $$('#gThumbs .gt').forEach((b, k) => b.classList.toggle('on', k === G.i));
  }
  function closeGallery() {
    $('#gallery').classList.remove('on'); $('#gallery').setAttribute('aria-hidden', 'true'); $('#gImg').removeAttribute('src');
    if (S.lastFocus && document.body.contains(S.lastFocus)) S.lastFocus.focus();
  }
  const galleryOpen = () => $('#gallery').classList.contains('on');

  /* ---------------- Modales: punto propio y copia de seguridad ---------------- */
  function openModal(html) {
    S.lastFocus = document.activeElement;
    $('#modal').innerHTML = html; $('#modalBack').classList.add('on');
    const f = $('#modal input, #modal button'); if (f) setTimeout(() => f.focus(), 30);
  }
  function closeModal() {
    $('#modalBack').classList.remove('on'); $('#modal').innerHTML = '';
    if (S.lastFocus && document.body.contains(S.lastFocus)) S.lastFocus.focus();
  }
  const modalOpen = () => $('#modalBack').classList.contains('on');
  function toggleCreate(on) {
    S.createMode = on != null ? on : !S.createMode;
    MV.setCreateMode(S.createMode);
    $('#createHint').hidden = !S.createMode;
    if (S.createMode && S.tab !== 'mapa') { S.tab = 'mapa'; render(); }
  }
  function pointForm(pt, latlng) {
    S.editing = { id: pt ? pt.id : null, lat: pt ? pt.lat : latlng.lat, lon: pt ? pt.lon : latlng.lng };
    openModal(`<header><h3>${pt ? 'Editar punto propio' : 'Nuevo punto propio'}</h3><button class="icon-btn" data-act="closemodal" aria-label="Cerrar">${I('x', 18)}</button></header>
      <form id="pform" class="form" onsubmit="return false">
        <p class="sub">${S.editing.lat.toFixed(4)}, ${S.editing.lon.toFixed(4)}. Útil para guardar una recomendación del grupo o de un vídeo; no confirma que sea seguro o accesible.</p>
        <label>Nombre<input name="pname" required maxlength="80" value="${esc(pt ? pt.name : '')}"></label>
        <label>Notas<textarea name="pnotes" rows="3" maxlength="600">${esc(pt ? pt.notes : '')}</textarea></label>
        <label>Enlace (https, opcional)<input name="purl" type="url" maxlength="400" value="${esc(pt ? pt.url : '')}" placeholder="https://…"></label>
      </form>
      <footer><button class="btn" data-act="closemodal">Cancelar</button><button class="btn primary" data-act="savepoint">Guardar</button></footer>`);
  }
  function savePoint() {
    const f = $('#pform'); const e = S.editing; if (!f || !e) return;
    const name = f.elements.pname.value.trim();
    if (!name) { toast('Pon un nombre al punto'); f.elements.pname.focus(); return; }
    const url = f.elements.purl.value.trim();
    if (url && !safeUrl(url)) { toast('El enlace debe empezar por https://'); f.elements.purl.focus(); return; }
    const data = { name, notes: f.elements.pnotes.value.trim(), url };
    if (e.id) Object.assign(S.puntos.find(x => x.id === e.id), data);
    else { const pt = Object.assign({ id: U.uid('punto'), lat: e.lat, lon: e.lon, created: new Date().toISOString() }, data); S.puntos.push(pt); S.sel = 'custom:' + pt.id; }
    U.save(K.puntos, S.puntos);
    closeModal(); toggleCreate(false); render(); toast('Punto guardado en este navegador');
  }
  function backupModal() {
    const legacy = LEGACY_KEYS.filter(k => { try { return localStorage.getItem(k); } catch (e) { return false; } });
    openModal(`<header><h3>Copia de seguridad</h3><button class="icon-btn" data-act="closemodal" aria-label="Cerrar">${I('x', 18)}</button></header>
      <div class="form">
        <p>Tus favoritos y puntos propios se guardan solo en este navegador. Exporta una copia para no perderlos o para pasarlos a otro dispositivo.</p>
        <p class="sub">${legacy.length ? `También se incluyen los datos de la versión anterior del planificador (${legacy.length} elementos guardados), que se conservan sin modificar.` : 'No hay datos de la versión anterior en este navegador.'}</p>
        <div class="row-actions"><button class="btn primary" data-act="export">${I('download', 16)}<span>Exportar copia (.json)</span></button>
          <button class="btn" data-act="import">Importar copia</button></div>
        <p class="sub">El planificador anterior sigue disponible, sin cambios, en <a href="archivo/v1/index.html">archivo/v1</a> (herramienta de mantenimiento).</p>
      </div>`);
  }
  function doExport() {
    const legacy = {};
    LEGACY_KEYS.forEach(k => { try { const v = localStorage.getItem(k); if (v) legacy[k] = JSON.parse(v); } catch (e) { /* ignorar */ } });
    const data = { app: 'islandia-guia', version: 2, exportedAt: new Date().toISOString(), favoritos: [...S.favs], puntos: S.puntos, ruta: W.Plan.snapshot(), versionAnterior: legacy };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = `islandia-copia-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Copia exportada');
  }
  function doImport(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        let pts = [], favs = [];
        if (d && d.app === 'islandia-guia') { pts = d.puntos || []; favs = d.favoritos || []; if (d.ruta) W.Plan.restore(d.ruta); }
        else if (d && d.app === 'islandia-planner') { pts = (d.customActs || []).map(a => ({ id: a.id, name: a.n, lat: a.lat, lon: a.lon, notes: a.notes || a.d || '', url: '' })); }
        else throw new Error('formato');
        let added = 0;
        pts.forEach(p => {
          if (!p || typeof p.lat !== 'number' || typeof p.lon !== 'number' || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180 || !p.name) return;
          if (S.puntos.some(x => x.id === p.id)) return;
          S.puntos.push({ id: String(p.id || U.uid('punto')), name: String(p.name).slice(0, 80), lat: p.lat, lon: p.lon, notes: String(p.notes || '').slice(0, 600), url: safeUrl(p.url) || '' });
          added++;
        });
        favs.forEach(id => { if (placeById.has(id)) S.favs.add(id); });
        U.save(K.puntos, S.puntos); U.save(K.favs, [...S.favs]);
        closeModal(); render(); toast(`Importado: ${added} puntos y ${favs.length} favoritos`);
      } catch (e) { toast('El archivo no es una copia válida de esta guía'); }
    };
    r.readAsText(file);
  }
  /* Migración única: los puntos propios de la versión anterior se COPIAN (no se borran) */
  function migrateLegacy() {
    if (U.load(K.migrado, false)) return;
    const old = U.load('islandia.customActs', []) || [];
    old.forEach(a => {
      if (!a || typeof a.lat !== 'number' || S.puntos.some(x => x.id === a.id)) return;
      S.puntos.push({ id: a.id, name: String(a.n || 'Punto'), lat: a.lat, lon: a.lon, notes: String(a.notes || a.d || ''), url: '' });
    });
    U.save(K.puntos, S.puntos);
    U.save(K.migrado, { at: new Date().toISOString(), puntos: old.length });
  }

  /* =====================================================================
     Acciones
     ===================================================================== */
  const actions = {
    tab: t => { S.tab = t.dataset.tab; S.sel = null; render(); if (isMapTab()) { MV.invalidate(); setTimeout(fitCurrent, 80); } window.scrollTo(0, 0); },
    open: t => openKey(t.dataset.key),
    close: () => closeDetail(),
    reset: () => { S.f = Object.assign({}, DEFAULT_F); saveFilters(); renderPanel(); renderMap(); fitCurrent(); },
    resetstays: () => { S.sf = Object.assign({}, DEFAULT_SF); saveFilters(); renderPanel(); renderMap(); fitCurrent(); },
    stage: t => { const id = t.dataset.id; S.stage = S.stage === id ? null : id; S.sel = null; render(); fitCurrent(); },
    gostage: t => { S.tab = 'ruta'; S.stage = t.dataset.id; S.sel = null; render(); MV.invalidate(); setTimeout(fitCurrent, 80); },
    allroute: () => { S.tab = 'ruta'; S.stage = null; S.sel = null; render(); MV.invalidate(); setTimeout(fitCurrent, 80); },
    fav: t => {
      const id = t.dataset.id;
      if (S.favs.has(id)) S.favs.delete(id); else S.favs.add(id);
      U.save(K.favs, [...S.favs]);
      renderDetail(); if (S.tab === 'mapa') renderResults();
    },
    create: () => { closeDetail(); toggleCreate(); if (S.createMode) toast('Haz clic en el mapa donde quieras el punto'); },
    savepoint: () => savePoint(),
    editpoint: t => { const pt = S.puntos.find(x => x.id === t.dataset.id); if (pt) pointForm(pt); },
    delpoint: t => {
      const pt = S.puntos.find(x => x.id === t.dataset.id); if (!pt) return;
      if (!confirm(`¿Eliminar «${pt.name}»?`)) return;
      S.puntos = S.puntos.filter(x => x.id !== pt.id); U.save(K.puntos, S.puntos); W.Plan.remove(pt.id); S.sel = null; render();
    },
    planadd: t => { W.Plan.add(t.dataset.id, t.dataset.stage); afterPlan(`Añadida a ${stageLabel(t.dataset.stage)}`); },
    planremove: t => { W.Plan.remove(t.dataset.id); afterPlan('Quitada de tu ruta'); },
    planorder: t => { W.Plan.orderDay(t.dataset.stage); afterPlan('Paradas ordenadas para conducir menos'); },
    planreset: () => { if (!confirm('¿Volver a la ruta sugerida? Se perderán tus cambios en la ruta (los favoritos y puntos propios se mantienen).')) return; W.Plan.reset(); S.stage = null; afterPlan('Ruta sugerida restablecida'); },
    backup: () => backupModal(),
    export: () => doExport(),
    import: () => $('#importFile').click(),
    closemodal: () => closeModal(),
    gallery: t => openGallery(+t.dataset.i || 0),
    gthumb: t => showPhoto(+t.dataset.i),
    gprev: () => showPhoto(G.i - 1),
    gnext: () => showPhoto(G.i + 1),
    gclose: () => closeGallery(),
    copylist: () => {
      const txt = 'Qué comprobar antes de pagar el coche:\n' + CARS.checklist.map((x, i) => `${i + 1}. ${x}`).join('\n');
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Lista copiada'), () => toast('No se pudo copiar; selecciónala a mano'));
    }
  };

  /* ---------------- Arranque ---------------- */
  function init() {
    $('#tripTitle').textContent = TRIP.title;
    $('#tripSub').textContent = TRIP.subtitle;
    $('#safetyText').textContent = SAFETY_TEXT;
    $('#safetyLinks').innerHTML = SAFETY_LINKS.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" title="${esc(l.title)}">${I(l.icon, 15)}<span>${esc(l.label)}</span></a>`).join('');
    $('#reviewed').textContent = fmtDate(TRIP.contentReviewedAt);

    S.favs = new Set(U.load(K.favs, []) || []);
    S.puntos = U.load(K.puntos, []) || [];
    const saved = U.load(K.filtros, null);
    if (saved) { Object.assign(S.f, saved.f || {}, { q: '' }); Object.assign(S.sf, saved.sf || {}); }
    migrateLegacy();
    W.Plan.init({ place: placeOrCustom, bases: baseById, stays: stayById, route: ROUTE, trip: TRIP, routeInfo: pts => (W.L ? MV.routeInfo(pts) : null) });

    if (!W.L) {
      $('#mapStatus').hidden = false;
      $('#mapStatus').innerHTML = '<b>Mapa no disponible.</b> Puedes consultar las fichas, la ruta y los directorios, y abrir Google Maps desde cada lugar.';
    } else {
      MV.init($('#map'), {
        onSelect: key => openKey(key, { focusMap: false }),
        onMapClick: latlng => pointForm(null, latlng),
        onRoute: debounce(() => { if (S.tab === 'ruta' && !S.dragging) { renderPanel(); renderMap(); } }, 400)
      });
    }

    document.addEventListener('click', e => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const fn = actions[t.dataset.act]; if (!fn) return;
      e.preventDefault(); fn(t, e);
    });
    document.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.f) { S.f[t.dataset.f] = t.type === 'checkbox' ? t.checked : t.value; saveFilters(); renderResults(); renderMap(); fitCurrent(); }
      if (t.dataset.pchg) { planChange(t); return; }
      if (t.dataset.sf) { S.sf[t.dataset.sf] = t.type === 'checkbox' ? t.checked : t.value; saveFilters(); renderPanel(); renderMap(); fitCurrent(); }
    });
    const onSearch = debounce(v => { S.f.q = v; renderResults(); renderMap(); if (v.trim()) fitCurrent(); }, 220);
    document.addEventListener('input', e => { if (e.target.dataset.inp === 'q') onSearch(e.target.value); });
    document.addEventListener('keydown', e => {
      if (galleryOpen()) {
        if (e.key === 'Escape') closeGallery(); else if (e.key === 'ArrowLeft') showPhoto(G.i - 1); else if (e.key === 'ArrowRight') showPhoto(G.i + 1);
        return;
      }
      if (e.key !== 'Escape') return;
      if (modalOpen()) closeModal(); else if (S.createMode) toggleCreate(false); else if (S.sel) closeDetail();
    });
    $('#modalBack').addEventListener('mousedown', e => { if (e.target.id === 'modalBack') closeModal(); });
    $('#gallery').addEventListener('mousedown', e => { if (e.target.id === 'gallery' || e.target.id === 'gStage') closeGallery(); });
    $('#importFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) doImport(f); e.target.value = ''; });

    render();
    if (W.L) setTimeout(fitCurrent, 50);
  }
  document.addEventListener('DOMContentLoaded', init);
})();
