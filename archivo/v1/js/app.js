/* =========================================================================
   Interfaz de la aplicación
   ========================================================================= */
(function () {
  'use strict';
  const U = window.U, P = window.Planner, MV = window.MapView;
  const CATS = window.CATEGORIES, REGS = window.REGIONS;
  const K = { plans: 'islandia.plans', cur: 'islandia.current', ca: 'islandia.customActs', cl: 'islandia.customLodging', ui: 'islandia.ui' };
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = U.esc, fmtH = U.fmtH, clock = U.fmtClock, fmtKm = U.fmtKm, fmtEur = U.fmtEur;
  const ACC = { g: ['🟢', 'Acceso fácil'], y: ['🟡', 'Precaución'], r: ['🔴', 'No recomendable'], t: ['🚙', 'Solo con tour'], n: ['⚪', 'Sin datos de acceso'] };

  const S = {
    plans: [], cur: null, customActs: [], customLodg: [],
    tab: 'plan', sel: null,
    f: { q: '', cat: '', reg: '', sort: 'rec', hideInPlan: true, showAll: false },
    lf: { q: '', reg: '' },
    showCatalog: true, showLodging: false, createMode: false,
    sortables: [], cmp: null, editing: null
  };

  /* ---------------- Estado y almacenamiento ---------------- */
  const plan = () => S.plans.find(p => p.id === S.cur) || null;
  function persist() {
    const ok = U.save(K.plans, S.plans) && U.save(K.cur, S.cur) && U.save(K.ca, S.customActs) && U.save(K.cl, S.customLodg);
    if (!ok) toast('⚠️ No se pudo guardar en el navegador. Usa "Exportar" para no perder los planes.');
  }
  function savePrefs() {
    U.save(K.ui, { tab: S.tab, f: S.f, lf: S.lf, showCatalog: S.showCatalog, showLodging: S.showLodging });
  }
  function save(msg, opts) {
    const p = plan(); if (p) p.updatedAt = Date.now();
    persist(); render(opts); if (msg) toast(msg);
  }
  let toastT = null;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
  }
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  /* ---------------- Helpers de dominio ---------------- */
  const catOf = a => CATS[a.cat] || CATS.propia;
  const dayOf = (p, id) => p.days.findIndex(d => d.items.includes(id));
  const lodgingPrice = (p, l) => (p.lodgingPrices && p.lodgingPrices[l.id] != null ? +p.lodgingPrices[l.id] : (l.p || 0));
  const unitsFor = (p, l) => Math.ceil(p.people / (l.cap || 2));
  const lodgingNight = (p, l) => lodgingPrice(p, l) * unitsFor(p, l);
  const unitName = l => (/apartamento/i.test(l.type) ? 'apartamento' : /cabaña/i.test(l.type) ? 'cabaña' : 'habitación');
  const priceTxt = a => (a.p ? `${a.p} € ${a.pt === 'g' ? '/grupo' : '/persona'}` : 'Gratis');

  function baseFor(p, i) {
    const idx = Math.min(Math.max(0, i || 0), p.days.length - 1);
    const pts = P.dayPoints(p, idx);
    let name;
    if (idx === 0) name = P.locOf(p.start).n;
    else {
      const l = p.days[idx - 1].lodging && P.lodg(p.days[idx - 1].lodging);
      name = l ? l.n : 'tu última parada';
    }
    return { pos: pts.base, name, idx };
  }
  function addOptions(p, current) {
    let h = `<option value="">${current >= 0 ? '↔ Mover a…' : '＋ Añadir al plan…'}</option>`;
    p.days.forEach((d, i) => { h += `<option value="${i}" ${i === current ? 'disabled' : ''}>Día ${i + 1} · ${U.fmtDate(d.date)}</option>`; });
    h += '<option value="pool">📥 Sin asignar (ideas)</option>';
    return h;
  }
  function nightOptions(p, label) {
    let h = `<option value="">${label || '🛏️ Dormir aquí la noche…'}</option>`;
    p.days.slice(0, -1).forEach((d, i) => { h += `<option value="${i}">Noche ${i + 1} · ${U.fmtDate(d.date)}</option>`; });
    return h;
  }
  function sourcesHtml(a) {
    if (a.custom) return '<span class="muted">Punto creado por ti</span>';
    const term = a.w || a.n;
    const t = encodeURIComponent(term);
    const links = [
      ['Wikipedia', `https://es.wikipedia.org/w/index.php?search=${t}`],
      ['Wikiviajes', `https://es.wikivoyage.org/w/index.php?search=${t}`]
    ];
    if (a.hike || a.cat === 'senderismo') links.push(['Wikiloc (rutas)', `https://www.google.com/search?q=${encodeURIComponent('site:wikiloc.com ' + term)}`]);
    (a.links || []).forEach(l => links.push(l));
    if (a.night) links.push(['Previsión de auroras', 'https://en.vedur.is/weather/forecasts/aurora/']);
    links.push(['Google Maps', `https://www.google.com/maps/search/?api=1&query=${a.lat},${a.lon}`]);
    return links.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(' · ');
  }
  function lodgingLinks(l) {
    const q = l.gen ? `${l.town}, Islandia` : `${l.n}, ${l.town}`;
    return `<a href="https://www.booking.com/searchresults.es.html?ss=${encodeURIComponent(q)}" target="_blank" rel="noopener">Buscar en Booking</a> · ` +
      `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l.gen ? l.town + ' Iceland' : l.n + ' ' + l.town + ' Iceland')}" target="_blank" rel="noopener">Google Maps</a>`;
  }
  function badges(a, p, opts) {
    opts = opts || {};
    const season = P.planSeason(p), acc = P.access(a, season);
    const out = [];
    const [ic, lbl] = ACC[acc.lvl] || ACC.n;
    out.push(`<span class="b ${acc.lvl}">${ic} ${lbl}</span>`);
    if (!a.custom && !P.availableIn(a, P.planMonths(p))) out.push('<span class="b r">📅 Fuera de temporada</span>');
    if (a.book) out.push('<span class="b">📌 Reservar antes</span>');
    if (a.tur === 'baja' && !a.custom) out.push('<span class="b">🤫 Poco turístico</span>');
    if (a.tour && acc.lvl !== 't') out.push('<span class="b t">🧑‍🏫 Con guía</span>');
    if (a.night) out.push('<span class="b t">🌙 Nocturna</span>');
    if (a.custom) out.push('<span class="b">⭐ Punto propio</span>');
    if (opts.inplan != null && opts.inplan >= 0) out.push(`<span class="b plan">✔ En el plan · Día ${opts.inplan + 1}</span>`);
    return out.join('');
  }

  /* ---------------- Popups del mapa ---------------- */
  function popupActivity(id) {
    const p = plan(), a = P.act(id);
    if (!a || !p) return '';
    const season = P.planSeason(p), acc = P.access(a, season);
    const di = dayOf(p, id);
    const base = baseFor(p, S.sel != null ? S.sel : (di >= 0 ? di : 0));
    const fz = P.feasibility(a, p, base.pos, base.name, base.idx);
    return `<div class="pop">
      <h4>${catOf(a).icon} ${esc(a.n)}</h4>
      <div class="sub">${esc(REGS[a.reg] || 'Punto propio')} · <span class="stars">${U.stars(a.r)}</span> · ${fmtH(a.dur)} · ${priceTxt(a)}</div>
      <div class="pop-photos" data-photos="${a.id}">${popupPhotos(a)}</div>
      <div class="badges">${badges(a, p, { inplan: di })}</div>
      ${acc.note ? `<p class="note">${season === 'w' ? '❄️' : '☀️'} ${esc(acc.note)}</p>` : ''}
      <p class="feas ${fz.lvl}">🧭 ${esc(fz.text)}<br><span class="small muted">Referencia: Día ${base.idx + 1} (sales de ${esc(base.name)})</span></p>
      ${a.d ? `<p>${esc(a.d)}</p>` : ''}
      <p class="small src">🔗 ${sourcesHtml(a)}</p>
      <div class="row">
        <select data-chg="addto" data-id="${a.id}">${addOptions(p, di)}</select>
        ${di >= 0 || p.unassigned.includes(a.id) ? `<button class="btn small" data-act="remove" data-id="${a.id}">Quitar</button>` : ''}
      </div>
    </div>`;
  }
  function popupLodging(id) {
    const p = plan(), l = P.lodg(id);
    if (!l || !p) return '';
    const nights = p.days.map((d, i) => (d.lodging === id && i < p.days.length - 1 ? i : -1)).filter(i => i >= 0);
    const units = unitsFor(p, l), price = lodgingPrice(p, l);
    return `<div class="pop">
      <h4>🛏️ ${esc(l.n)}</h4>
      <div class="sub">${esc(l.type)} · ${esc(l.town)} · hasta ${l.cap} pers. por ${unitName(l)}</div>
      <p>≈ ${fmtEur(price)}/noche por ${unitName(l)} × ${units} → <b>${fmtEur(price * units)}/noche</b> para ${p.people} personas</p>
      ${l.note ? `<p class="small">${esc(l.note)}</p>` : ''}
      ${l.gen ? '<p class="small muted">Opción genérica: busca apartamentos o cabañas en esta zona.</p>' : ''}
      <p class="small">${lodgingLinks(l)}</p>
      ${nights.length ? `<div class="badges"><span class="b plan">✔ Noche ${nights.map(n => n + 1).join(', ')}</span></div>` : ''}
      <div class="row"><select data-chg="setlodging" data-id="${l.id}">${nightOptions(p)}</select></div>
      <p class="small muted">Precio orientativo para febrero-marzo. Compruébalo antes de reservar.</p>
    </div>`;
  }

  /* ---------------- Fotos (Wikimedia Commons) ---------------- */
  function photoStrip(a, items) {
    if (!items.length) {
      return `<p class="small muted ph-none">📷 No hay fotos cercanas en Wikimedia Commons. <a href="${esc(window.Photos.searchUrl(a))}" target="_blank" rel="noopener">Buscar allí ↗</a></p>`;
    }
    const show = items.slice(0, 4);
    return `<div class="ph-strip">${show.map((it, k) => `
      <button class="ph" data-act="gallery" data-id="${a.id}" data-i="${k}" title="${esc(it.title)}">
        <img src="${esc(it.small)}" alt="${esc(it.title)}" loading="lazy" onerror="this.parentNode.classList.add('broken')">
        ${k === show.length - 1 && items.length > show.length ? `<em>+${items.length - show.length}</em>` : ''}
      </button>`).join('')}</div>
      <button class="link small" data-act="gallery" data-id="${a.id}">📷 Ver galería (${items.length} fotos)</button>`;
  }
  const photoFail = new Set();
  /* Contenido de fotos del popup: miniaturas si ya están descargadas, si no un esqueleto de carga */
  function popupPhotos(a) {
    if (!window.Photos) return '';
    const items = window.Photos.peek(a);
    if (items) return photoStrip(a, items);
    if (photoFail.has(a.id)) return '<p class="small muted">📷 No se pudieron cargar las fotos (¿sin conexión?).</p>';
    return '<div class="ph-strip loading"><span></span><span></span><span></span><span></span></div>';
  }
  function onPopupOpen(popup) {
    const el = popup.getElement && popup.getElement();
    const box = el && el.querySelector('[data-photos]');
    if (!box || !window.Photos) return;
    const a = P.act(box.dataset.photos);
    if (!a || window.Photos.peek(a)) return;
    // Al terminar, popup.update() vuelve a generar el contenido (ya con las fotos en caché)
    window.Photos.find(a).catch(() => { photoFail.add(a.id); })
      .then(() => {
        if (!popup.isOpen()) return;
        if (typeof popup.getContent() === 'function') popup.update();
        else popup.setContent(popupActivity(a.id));
      });
  }

  const G = { items: [], i: 0, a: null };
  function openGallery(id, start) {
    const a = P.act(id); if (!a || !window.Photos) return;
    G.a = a; G.items = []; G.i = +start || 0;
    const gal = $('#gallery');
    $('#gTitle').textContent = `${catOf(a).icon} ${a.n}`;
    $('#gMore').href = window.Photos.searchUrl(a);
    $('#gCount').textContent = '';
    $('#gThumbs').innerHTML = '';
    $('#gCap').innerHTML = '';
    $('#gImg').removeAttribute('src');
    $('#gMsg').textContent = 'Buscando fotos…';
    gal.classList.add('on'); gal.setAttribute('aria-hidden', 'false');
    window.Photos.find(a).then(items => {
      if (G.a !== a) return;
      G.items = items;
      if (!items.length) { $('#gMsg').textContent = 'No hay fotos de este lugar en Wikimedia Commons. Prueba con "Más fotos" arriba.'; return; }
      $('#gThumbs').innerHTML = items.map((it, k) => `<button class="gt" data-act="gthumb" data-i="${k}" title="${esc(it.title)}"><img src="${esc(it.small)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('broken')"></button>`).join('');
      showPhoto(Math.min(G.i, items.length - 1));
    }).catch(() => { $('#gMsg').textContent = 'No se pudieron cargar las fotos. Comprueba la conexión a internet.'; });
  }
  function showPhoto(i) {
    if (!G.items.length) return;
    G.i = (i + G.items.length) % G.items.length;
    const it = G.items[G.i];
    const img = $('#gImg');
    $('#gMsg').textContent = 'Cargando…';
    img.classList.add('fading');
    img.onload = () => { $('#gMsg').textContent = ''; img.classList.remove('fading'); };
    img.onerror = () => { $('#gMsg').textContent = 'Esta foto no se pudo cargar.'; };
    img.src = it.big; img.alt = it.title;
    $('#gCount').textContent = `${G.i + 1} / ${G.items.length}`;
    $('#gCap').innerHTML = `<b>${esc(it.title)}</b>${it.desc && it.desc !== it.title ? ` · <span>${esc(it.desc)}</span>` : ''}
      <div class="g-credit">📷 ${esc(it.author || 'Autor desconocido')}${it.license ? ' · ' + esc(it.license) : ''}${it.dist != null ? ` · tomada a ${it.dist < 1 ? Math.round(it.dist * 1000) + ' m' : it.dist.toFixed(1) + ' km'} del punto` : ''} · <a href="${esc(it.page)}" target="_blank" rel="noopener">Ver en Wikimedia Commons ↗</a></div>`;
    $$('#gThumbs .gt').forEach((b, k) => b.classList.toggle('on', k === G.i));
    const cur = $$('#gThumbs .gt')[G.i];
    if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    // Precarga de la siguiente
    const nx = G.items[(G.i + 1) % G.items.length]; if (nx) { const pre = new Image(); pre.src = nx.big; }
  }
  function closeGallery() {
    const gal = $('#gallery'); gal.classList.remove('on'); gal.setAttribute('aria-hidden', 'true');
    G.a = null; $('#gImg').removeAttribute('src');
  }
  const galleryOpen = () => $('#gallery').classList.contains('on');

  /* ---------------- Render principal ---------------- */
  function render(opts) {
    opts = opts || {};
    const p = plan();
    if (p && S.sel != null && S.sel >= p.days.length) S.sel = null;
    renderTop(); renderSummary(); renderTabs(); renderPanel(); renderLegend();
    if (!opts.keepMap) renderMap();
  }

  function renderTop() {
    const sel = $('#planSelect');
    sel.innerHTML = S.plans.length
      ? S.plans.map(p => `<option value="${p.id}" ${p.id === S.cur ? 'selected' : ''}>${esc(p.name)} · ${U.fmtRange(p.startDate, p.endDate)}</option>`).join('')
      : '<option>— Sin planes —</option>';
    $$('.map-tools input[data-chg=showCatalog]')[0].checked = S.showCatalog;
    $$('.map-tools input[data-chg=showLodging]')[0].checked = S.showLodging;
    $$('.map-tools [data-act=create]')[0].classList.toggle('active', S.createMode);
    $('#createHint').classList.toggle('on', S.createMode);
  }

  function renderSummary() {
    const p = plan(), el = $('#summary');
    if (!p) { el.innerHTML = '<div class="title"><h2>Sin planes</h2></div><p class="meta">Crea un plan nuevo para empezar.</p>'; return; }
    const s = P.summary(p);
    el.innerHTML = `
      <div class="title"><h2 title="${esc(p.name)}">${esc(p.name)}</h2><button class="icon-btn" data-act="editplan" title="Ajustes del plan">⚙️</button></div>
      <div class="meta">${U.fmtRange(p.startDate, p.endDate)} · ${s.days} días / ${s.nights} noches · ${p.people} ${p.people === 1 ? 'persona' : 'personas'} · ritmo ${P.PACE[p.pace].label.toLowerCase()}<br>
        ✈️ ${esc(P.locOf(p.start).n)} → ${esc(P.locOf(p.end).n)}</div>
      <div class="stats">
        <div class="stat"><b>${fmtEur(s.total)}</b><span>total aprox.</span></div>
        <div class="stat"><b>${fmtEur(s.perPerson)}</b><span>por persona</span></div>
        <div class="stat"><b>${fmtKm(s.km)}</b><span>${fmtH(s.driveH)} de coche</span></div>
        <div class="stat ${s.warnings ? 'warn' : 'ok'}" data-act="tab" data-tab="tips" title="Ver avisos y consejos"><b>${s.warnings ? '⚠️ ' + s.warnings : '✔ OK'}</b><span>${s.warnings ? 'avisos' : 'sin avisos'}</span></div>
      </div>`;
  }

  function renderTabs() { $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab)); }

  function renderPanel() {
    const el = $('#panel'), p = plan();
    const st = el.scrollTop;
    S.sortables.forEach(s => s.destroy()); S.sortables = [];
    if (!p) { el.innerHTML = '<p class="hint">No hay ningún plan. Pulsa "＋ Nuevo plan".</p>'; return; }
    if (S.tab === 'plan') el.innerHTML = planTab(p);
    else if (S.tab === 'acts') el.innerHTML = actsTab(p);
    else if (S.tab === 'lodging') el.innerHTML = lodgingTab(p);
    else if (S.tab === 'money') el.innerHTML = moneyTab(p);
    else el.innerHTML = tipsTab(p);
    el.scrollTop = st;
    if (S.tab === 'plan') initSortables();
  }

  function catalogIds(p) {
    const months = P.planMonths(p);
    const inPlan = new Set(); p.days.forEach(d => d.items.forEach(id => inPlan.add(id)));
    return P.allActivities().filter(a => !inPlan.has(a.id) && (a.custom || S.f.showAll || P.availableIn(a, months)) &&
      (!S.f.cat || a.cat === S.f.cat) && (!S.f.reg || a.reg === S.f.reg) &&
      (!S.f.q || norm(a.n + ' ' + (a.d || '')).includes(norm(S.f.q)))).map(a => a.id);
  }
  function renderMap() {
    const p = plan();
    MV.render(p, { sel: S.sel, showCatalog: S.showCatalog, showLodging: S.showLodging, catalogIds: p ? catalogIds(p) : [] });
  }

  function renderLegend() {
    const p = plan(), el = $('#legend');
    if (!p) { el.innerHTML = ''; return; }
    el.innerHTML = '<h5>Días (clic para ver uno)</h5>' +
      p.days.map((d, i) => `<div class="lg ${S.sel === i ? 'on' : ''}" data-act="selday" data-day="${i}"><span class="sw" style="background:${window.dayColor(i)}"></span>Día ${i + 1} · ${U.fmtDate(d.date)}</div>`).join('') +
      `<div class="lg ${S.sel == null ? 'on' : ''}" data-act="showall"><span class="sw" style="background:linear-gradient(90deg,#e03131,#2f9e44,#1971c2)"></span>Todos los días</div>` +
      '<div class="sym"><span>✈️ Inicio/fin · coche</span><span>🛏️ Dormir</span><span>🌙 Auroras</span><span>⭐ Propio</span><span>┅ ruta aprox.</span></div>';
  }

  /* ---------------- Pestaña: Plan ---------------- */
  function planTab(p) {
    const lastI = p.days.length - 1;
    const start = P.locOf(p.start), end = P.locOf(p.end);
    let h = `<div class="toolbar">
        <button class="btn accent" data-act="regen" title="Crea de nuevo el plan recomendado con los ajustes actuales">✨ Generar plan recomendado</button>
        <button class="btn" data-act="optimize" title="Reparte y ordena tus actividades por días para conducir lo mínimo">⚡ Optimizar</button>
        <button class="btn" data-act="tab" data-tab="acts">＋ Actividades</button>
      </div>
      <p class="hint">Arrastra las actividades para cambiar el orden o el día. Haz clic en la cabecera de un día para verlo solo en el mapa.</p>
      <div class="pool"><h4>📥 Sin asignar ${p.unassigned.length ? `(${p.unassigned.length})` : '· ideas para más tarde'}</h4>
        <ul class="items sortable" data-day="pool">${p.unassigned.map(id => itemHtml(p, id, null)).join('')}</ul></div>`;
    p.days.forEach((d, i) => {
      const st = P.dayStats(p, i);
      const c = window.dayColor(i);
      const pct = st.cap > 0 ? Math.min(100, st.total / st.cap * 100) : 100;
      const cls = st.over ? 'over' : pct > 85 ? 'mid' : '';
      let n = 0;
      h += `<section class="day ${S.sel === i ? 'sel' : ''}" style="--c:${c}">
        <header class="day-h" data-act="selday" data-day="${i}">
          <div class="row1"><b>Día ${i + 1}</b><span class="date">${U.fmtDate(d.date)}</span>
            <span class="tools">
              <button class="icon-btn" data-act="optday" data-day="${i}" title="Ordenar las paradas de este día">⇅</button>
              <button class="icon-btn" data-act="zoomday" data-day="${i}" title="Ver este día en el mapa">🔍</button>
            </span></div>
          <div class="row2">
            <span title="Salida y puesta de sol">☀️ ${clock(st.sun.rise)}–${clock(st.sun.set)} (${fmtH(st.sun.daylight)} de luz)</span>
            <span class="${st.overDrive ? 'bad' : st.nearDrive ? 'near' : ''}" title="${st.real ? 'Distancia real por carretera' : 'Distancia estimada'}">🚗 ${fmtH(st.drive)} · ${fmtKm(st.km)}${st.real ? '' : ' ≈'}</span>
            <span title="Tiempo de visitas">⏱️ ${fmtH(st.actH)}</span>
            ${st.over ? '<span class="bad">⚠️ Día sobrecargado</span>' : ''}
          </div>
          <div class="loadbar" title="${fmtH(st.total)} ocupadas de ~${fmtH(st.cap)} útiles"><div class="${cls}" style="width:${pct}%"></div></div>
        </header>
        ${i === 0 ? `<div class="transit">✈️ Llegada a ${esc(start.n)} (${esc(p.arrivalTime)}) · 🚗 recogida del coche</div>` : ''}
        ${!st.stops.length && st.drive > 2 && i > 0 && i < lastI ? `<div class="transit">🚗 Día de traslado (${fmtH(st.drive)} de coche). Mira en 💡 Consejos qué te pilla de camino.</div>` : ''}
        <ul class="items sortable" data-day="${i}">${d.items.map(id => { const a = P.act(id); return itemHtml(p, id, i, a && !a.night ? ++n : 0); }).join('')}</ul>
        ${d.items.length ? '' : '<div class="empty-day">Arrastra aquí actividades o añádelas desde 🧭 Actividades</div>'}
        ${i < lastI ? nightRow(p, i, st) : `<div class="night-row">🏁 Fin en ${esc(end.n)} · salida ${esc(p.departureTime)} · devolución del coche</div>`}
      </section>`;
    });
    return h;
  }
  function itemHtml(p, id, i, num) {
    const a = P.act(id);
    if (!a) return '';
    const acc = P.access(a, P.planSeason(p));
    const lvl = (!a.custom && !P.availableIn(a, P.planMonths(p))) ? 'r' : acc.lvl;
    const [dot, lbl] = ACC[lvl] || ACC.n;
    const lead = i == null ? '' : (a.night ? '<span class="num" style="background:#5f3dc4">🌙</span>' : `<span class="num">${num}</span>`);
    return `<li class="item ${a.night ? 'night' : ''}" data-id="${a.id}">
      ${lead}<span class="nm" data-act="focus" data-id="${a.id}" title="${esc(a.n)} · ver en el mapa">${catOf(a).icon} ${esc(a.n)}</span>
      <span class="meta" title="${esc(lbl)}">${fmtH(a.dur)} ${dot}</span>
      <button class="icon-btn x" data-act="remove" data-id="${a.id}" title="Quitar del plan">✕</button></li>`;
  }
  function nightRow(p, i, st) {
    const d = p.days[i];
    const ref = st.stops.length ? st.stops[st.stops.length - 1] : st.base;
    const list = P.lodgingNear(ref, P.planSeason(p));
    const opts = list.map(({ l, h }) => `<option value="${l.id}" ${l.id === d.lodging ? 'selected' : ''}>${esc(l.n)} (${esc(l.town)}) · a ${fmtH(h)} · ~${fmtEur(lodgingNight(p, l))}</option>`).join('');
    return `<div class="night-row">🛏️
      <select data-chg="lodging" data-day="${i}" title="Dónde dormir la noche ${i + 1}"><option value="">— Elegir alojamiento —</option>${opts}</select>
      <button class="icon-btn" data-act="suggestl" data-day="${i}" title="Sugerir el mejor alojamiento para esta noche">↺</button>
      ${d.lodging ? `<button class="icon-btn" data-act="focusl" data-id="${d.lodging}" title="Ver en el mapa">📍</button>` : ''}
      ${d.locked ? '<span class="lock" title="Elegido por ti: el optimizador lo respeta">🔒</span>' : ''}
    </div>`;
  }
  function initSortables() {
    if (!window.Sortable) return;
    $$('.items.sortable').forEach(ul => S.sortables.push(new window.Sortable(ul, {
      group: 'plan', animation: 150, filter: '.x', preventOnFilter: false, fallbackTolerance: 3,
      onStart: () => { S.dragging = true; },
      onEnd: ev => { S.dragging = false; if (ev.from === ev.to && ev.oldIndex === ev.newIndex) return; syncFromDom(); }
    })));
  }
  function syncFromDom() {
    const p = plan(); if (!p) return;
    $$('.items.sortable').forEach(ul => {
      const ids = $$('li[data-id]', ul).map(li => li.dataset.id);
      if (ul.dataset.day === 'pool') p.unassigned = ids;
      else p.days[+ul.dataset.day].items = ids;
    });
    save();
  }

  /* ---------------- Pestaña: Actividades ---------------- */
  function actsTab(p) {
    const opt = (v, l, cur) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
    const bi = S.sel != null ? S.sel : 0;
    return `
      <div class="filters">
        <input class="full" type="search" placeholder="🔎 Buscar actividad…" value="${esc(S.f.q)}" data-inp="q">
        <select data-chg="filter" data-k="cat">${opt('', 'Todas las categorías', S.f.cat)}${Object.entries(CATS).map(([k, c]) => opt(k, c.icon + ' ' + c.label, S.f.cat)).join('')}</select>
        <select data-chg="filter" data-k="reg">${opt('', 'Todas las zonas', S.f.reg)}${Object.entries(REGS).map(([k, r]) => opt(k, r, S.f.reg)).join('')}</select>
        <select class="full" data-chg="filter" data-k="sort">${opt('rec', 'Ordenar: recomendadas para ese día (valoración y cercanía)', S.f.sort)}${opt('rating', 'Ordenar: mejor valoradas', S.f.sort)}${opt('near', 'Ordenar: más cerca de la base del día', S.f.sort)}${opt('name', 'Ordenar: por nombre', S.f.sort)}</select>
        <label class="full"><input type="checkbox" data-chg="filter" data-k="hideInPlan" ${S.f.hideInPlan ? 'checked' : ''}> Ocultar las que ya están en el plan</label>
        <label class="full"><input type="checkbox" data-chg="filter" data-k="showAll" ${S.f.showAll ? 'checked' : ''}> Mostrar también las que no se pueden hacer en tus fechas</label>
      </div>
      <div class="basebar">🧭 Calcular la distancia desde
        <select data-chg="basesel">${p.days.map((d, i) => `<option value="${i}" ${i === bi ? 'selected' : ''}>Día ${i + 1}: sales de ${esc(baseFor(p, i).name)}</option>`).join('')}</select></div>
      <div class="toolbar"><button class="btn" data-act="create">⭐ Crear actividad propia en el mapa</button></div>
      <div id="actResults">${actsResults(p)}</div>`;
  }
  function actsResults(p) {
    const months = P.planMonths(p), season = P.planSeason(p);
    const bi = S.sel != null ? S.sel : 0;
    const base = baseFor(p, bi);
    const inplan = new Map(); p.days.forEach((d, i) => d.items.forEach(id => inplan.set(id, i)));
    p.unassigned.forEach(id => inplan.set(id, -2));
    let list = P.allActivities().filter(a => a.custom || S.f.showAll || P.availableIn(a, months));
    if (S.f.hideInPlan) list = list.filter(a => !inplan.has(a.id) || inplan.get(a.id) === -2);
    if (S.f.cat) list = list.filter(a => a.cat === S.f.cat);
    if (S.f.reg) list = list.filter(a => a.reg === S.f.reg);
    if (S.f.q) { const q = norm(S.f.q); list = list.filter(a => norm(a.n + ' ' + (a.d || '') + ' ' + (REGS[a.reg] || '')).includes(q)); }
    const rows = list.map(a => ({ a, fz: P.feasibility(a, p, base.pos, base.name, bi) }));
    const okLvl = x => (x.fz.lvl === 'r' ? 0 : 1);
    if (S.f.sort === 'near') rows.sort((x, y) => okLvl(y) - okLvl(x) || x.fz.h - y.fz.h);
    else if (S.f.sort === 'name') rows.sort((x, y) => x.a.n.localeCompare(y.a.n, 'es'));
    else if (S.f.sort === 'rec') rows.sort((x, y) => okLvl(y) - okLvl(x) || (y.a.r - 0.6 * y.fz.h) - (x.a.r - 0.6 * x.fz.h));
    else rows.sort((x, y) => {
      const ax = P.access(x.a, season).lvl === 'r' || !P.availableIn(x.a, months) ? 0 : 1;
      const ay = P.access(y.a, season).lvl === 'r' || !P.availableIn(y.a, months) ? 0 : 1;
      return ay - ax || (y.a.custom ? 1 : 0) - (x.a.custom ? 1 : 0) || y.a.r - x.a.r || x.fz.h - y.fz.h;
    });
    const mTxt = months.map(m => U.MONTHS_LONG[m - 1]).join(' y ');
    return `<p class="hint">${rows.length} actividades ${S.f.showAll ? '' : `disponibles en ${mTxt}`}. Las sin asignar del plan aparecen marcadas.</p>` +
      (rows.map(({ a, fz }) => cardHtml(p, a, fz, inplan.has(a.id) ? inplan.get(a.id) : -1)).join('') || '<p class="hint">No hay resultados con estos filtros.</p>');
  }
  function cardHtml(p, a, fz, di) {
    const season = P.planSeason(p), acc = P.access(a, season);
    const avail = a.custom || P.availableIn(a, P.planMonths(p));
    return `<article class="card ${!avail || acc.lvl === 'r' ? 'dim' : ''} ${di >= 0 ? 'inplan' : ''}">
      <div class="card-h"><span class="ic">${catOf(a).icon}</span><div style="flex:1;min-width:0">
        <h4 data-act="focus" data-id="${a.id}" title="Ver en el mapa">${esc(a.n)}</h4>
        <div class="sub">${esc(REGS[a.reg] || 'Punto propio')} · <span class="stars">${U.stars(a.r)}</span> · ${fmtH(a.dur)} · ${priceTxt(a)}</div>
      </div></div>
      <div class="badges">${badges(a, p, { inplan: di })}${di === -2 ? '<span class="b">📥 Sin asignar</span>' : ''}</div>
      <div class="feas ${fz.lvl}">🧭 ${esc(fz.text)}</div>
      <details><summary>Más información y fuentes</summary>
        ${a.d ? `<p>${esc(a.d)}</p>` : ''}
        ${acc.note ? `<p class="note">${season === 'w' ? '❄️ En estas fechas: ' : '☀️ '}${esc(acc.note)}</p>` : ''}
        ${!a.custom ? `<p>📅 Temporada: ${U.fmtMonths(a.m)} · Afluencia: ${esc(a.tur)}</p>` : ''}
        <p class="src">🔗 ${sourcesHtml(a)}</p>
      </details>
      <div class="card-a">
        <select data-chg="addto" data-id="${a.id}">${addOptions(p, di)}</select>
        <button class="btn small" data-act="gallery" data-id="${a.id}" title="Ver fotos">📷 Fotos</button>
        <button class="btn small" data-act="focus" data-id="${a.id}" title="Ver en el mapa">📍</button>
        ${a.custom ? `<button class="btn small" data-act="editcustom" data-id="${a.id}" title="Editar">✎</button><button class="btn small" data-act="delcustom" data-id="${a.id}" title="Eliminar del catálogo">🗑️</button>` : ''}
      </div>
    </article>`;
  }

  /* ---------------- Pestaña: Alojamiento ---------------- */
  function lodgingTab(p) {
    const opt = (v, l, cur) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
    let h = '<div class="section-title">Dónde dormir cada noche</div><table class="t"><tr><th>Noche</th><th>Alojamiento</th><th class="n">€/noche</th></tr>';
    p.days.slice(0, -1).forEach((d, i) => {
      const l = d.lodging && P.lodg(d.lodging);
      h += `<tr><td><b>${i + 1}</b><br><span class="small muted">${U.fmtDate(d.date)}</span></td>
        <td>${l ? `<a href="#" data-act="focusl" data-id="${l.id}">${esc(l.n)}</a><br><span class="small muted">${esc(l.town)} · ${unitsFor(p, l)} × ${unitName(l)} · ${lodgingLinks(l)}</span>` : '<span class="muted">Sin elegir</span>'}
          ${l ? `<div class="small" style="margin-top:4px">Precio por ${unitName(l)}: <input type="number" min="0" step="5" style="width:80px" data-chg="lprice" data-id="${l.id}" value="${lodgingPrice(p, l)}"> €</div>` : ''}</td>
        <td class="n">${l ? fmtEur(lodgingNight(p, l)) : '–'}</td></tr>`;
    });
    const b = P.budget(p);
    h += `<tr class="total"><td colspan="2">Total alojamiento (${p.days.length - 1} noches)</td><td class="n">${fmtEur(b.lodging)}</td></tr></table>
      <p class="hint">Cambia el alojamiento de cada noche en la pestaña 🗓️ Plan o desde la lista de abajo. Los precios son orientativos (temporada baja) y se pueden editar.</p>
      <div class="section-title">Opciones de alojamiento</div>
      <div class="filters">
        <input class="full" type="search" placeholder="🔎 Buscar por nombre o pueblo…" value="${esc(S.lf.q)}" data-inp="lq">
        <select class="full" data-chg="lfilter" data-k="reg">${opt('', 'Todas las zonas', S.lf.reg)}${Object.entries(REGS).map(([k, r]) => opt(k, r, S.lf.reg)).join('')}</select>
      </div>
      <div class="toolbar"><button class="btn" data-act="create">⭐ Crear alojamiento propio en el mapa</button></div>
      <div id="lodgResults">${lodgingResults(p)}</div>`;
    return h;
  }
  function lodgingResults(p) {
    const regOrder = Object.keys(REGS);
    let list = P.allLodging();
    if (S.lf.reg) list = list.filter(l => l.reg === S.lf.reg);
    if (S.lf.q) { const q = norm(S.lf.q); list = list.filter(l => norm(l.n + ' ' + l.town).includes(q)); }
    list.sort((a, b) => regOrder.indexOf(a.reg) - regOrder.indexOf(b.reg) || a.town.localeCompare(b.town) || a.n.localeCompare(b.n));
    const used = {}; p.days.forEach((d, i) => { if (d.lodging && i < p.days.length - 1) (used[d.lodging] = used[d.lodging] || []).push(i + 1); });
    return list.map(l => `<article class="card ${used[l.id] ? 'inplan' : ''}">
      <div class="card-h"><span class="ic">🛏️</span><div style="flex:1;min-width:0">
        <h4 data-act="focusl" data-id="${l.id}">${esc(l.n)}</h4>
        <div class="sub">${esc(l.type)} · ${esc(l.town)} · ${esc(REGS[l.reg] || '')}</div></div></div>
      <div class="badges">
        <span class="b">👥 ${l.cap} por ${unitName(l)}</span>
        <span class="b">≈ ${fmtEur(lodgingPrice(p, l))} / ${unitName(l)}</span>
        <span class="b">${unitsFor(p, l)} × para ${p.people} → ${fmtEur(lodgingNight(p, l))}/noche</span>
        ${l.gen ? '<span class="b">Genérico</span>' : ''}${l.custom ? '<span class="b">⭐ Propio</span>' : ''}
        ${used[l.id] ? `<span class="b plan">✔ Noche ${used[l.id].join(', ')}</span>` : ''}
      </div>
      ${l.note ? `<p class="small muted" style="margin:6px 0 0">${esc(l.note)}</p>` : ''}
      <p class="small" style="margin:6px 0 0">🔗 ${lodgingLinks(l)}</p>
      <div class="card-a"><select data-chg="setlodging" data-id="${l.id}">${nightOptions(p, '🛏️ Asignar a la noche…')}</select>
        <button class="btn small" data-act="focusl" data-id="${l.id}">📍</button>
        ${l.custom ? `<button class="btn small" data-act="delcustoml" data-id="${l.id}" title="Eliminar">🗑️</button>` : ''}</div>
    </article>`).join('') || '<p class="hint">Sin resultados.</p>';
  }

  /* ---------------- Pestaña: Coche y presupuesto ---------------- */
  function moneyTab(p) {
    const b = P.budget(p), D = p.days.length, P_ = p.people, bud = p.budget;
    const start = P.locOf(p.start), end = P.locOf(p.end);
    let h = `<div class="bigtotal"><div><b>${fmtEur(b.total)}</b><span>Total aproximado</span></div><div><b>${fmtEur(b.perPerson)}</b><span>Por persona (${P_})</span></div></div>
      <div class="section-title">🚗 Coche de alquiler</div>
      <p class="hint">Recogida: <b>${esc(start.n)}</b> (día 1, ${esc(p.arrivalTime)}) · Devolución: <b>${esc(end.n)}</b> (día ${D}). Marca la opción que quieras usar en el presupuesto.</p>`;
    (p.car.options || []).forEach(o => {
      const on = o.id === p.car.selectedId;
      h += `<div class="car ${on ? 'on' : ''}">
        <div class="hdr"><input type="radio" name="carsel" data-chg="carsel" data-id="${o.id}" ${on ? 'checked' : ''} title="Usar en el presupuesto">
          <input type="text" data-chg="car" data-id="${o.id}" data-k="name" value="${esc(o.name)}">
          <button class="icon-btn" data-act="delcar" data-id="${o.id}" title="Eliminar opción">🗑️</button></div>
        <div class="grid">
          <label>Compañía<input type="text" data-chg="car" data-id="${o.id}" data-k="company" value="${esc(o.company || '')}" placeholder="p. ej. Blue Car"></label>
          <label>Plazas<input type="number" min="1" data-chg="car" data-id="${o.id}" data-k="seats" value="${+o.seats || 5}"></label>
          <label>€/día<input type="number" min="0" step="5" data-chg="car" data-id="${o.id}" data-k="pricePerDay" value="${+o.pricePerDay || 0}"></label>
          <label>Seguro €/día<input type="number" min="0" step="1" data-chg="car" data-id="${o.id}" data-k="insurancePerDay" value="${+o.insurancePerDay || 0}"></label>
          <label>Enlace<input type="text" data-chg="car" data-id="${o.id}" data-k="link" value="${esc(o.link || '')}" placeholder="https://…"></label>
          <label>Total ${D} días<input type="text" disabled value="${fmtEur(((+o.pricePerDay || 0) + (+o.insurancePerDay || 0)) * D)}"></label>
        </div>
        ${o.notes ? `<p class="small muted" style="margin:6px 0 0">${esc(o.notes)}</p>` : ''}
        ${o.link ? `<p class="small" style="margin:4px 0 0"><a href="${esc(o.link)}" target="_blank" rel="noopener">Abrir enlace</a></p>` : ''}
        ${(+o.seats || 5) < P_ ? `<p class="small" style="color:var(--bad);margin:4px 0 0">⚠️ Solo ${o.seats} plazas para ${P_} personas.</p>` : ''}
      </div>`;
    });
    h += `<div class="toolbar"><select data-chg="addcar"><option value="">＋ Añadir opción de coche…</option>
        ${(window.CAR_PRESETS || []).map((c, i) => `<option value="${i}">${esc(c.name)} · ~${c.pricePerDay} €/día</option>`).join('')}
        <option value="blank">Opción en blanco</option></select></div>
      <p class="small">Compara precios en: ${(window.CAR_COMPANIES || []).map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}</p>
      <p class="small muted">En invierno conviene un 4x4 y los seguros de grava (GP) y de arena y ceniza (SAAP). Los precios son orientativos para febrero-marzo.</p>

      <div class="section-title">💶 Supuestos del presupuesto</div>
      <div class="form-grid">
        <label>Comida (€/persona/día)<input type="number" min="0" step="5" data-chg="bud" data-k="food" value="${+bud.food || 0}"></label>
        <label>Combustible (€/litro)<input type="number" min="0" step="0.05" data-chg="bud" data-k="fuelPrice" value="${+bud.fuelPrice || 0}"></label>
        <label>Consumo (l/100 km)<input type="number" min="0" step="0.5" data-chg="bud" data-k="consumption" value="${+bud.consumption || 0}"></label>
        <label>Kilómetros del plan<input type="text" disabled value="${fmtKm(b.km)}"></label>
      </div>
      <div class="section-title">➕ Otros gastos</div>
      ${(bud.extras || []).map((e, i) => `<div class="toolbar" style="align-items:center">
          <input type="text" style="flex:1" data-chg="extra" data-i="${i}" data-k="name" value="${esc(e.name)}" placeholder="Concepto">
          <input type="number" style="width:90px" min="0" step="5" data-chg="extra" data-i="${i}" data-k="amount" value="${+e.amount || 0}"> €
          <label class="small"><input type="checkbox" data-chg="extra" data-i="${i}" data-k="perPerson" ${e.perPerson ? 'checked' : ''}> por persona</label>
          <button class="icon-btn" data-act="delextra" data-i="${i}">🗑️</button></div>`).join('')}
      <div class="toolbar"><button class="btn small" data-act="addextra">＋ Añadir gasto (vuelos, seguro de viaje, souvenirs…)</button></div>

      <div class="section-title">📊 Desglose</div>
      <table class="t">
        <tr><th>Concepto</th><th class="n">Total</th><th class="n">Por persona</th></tr>
        ${[['🚗 Coche' + (b.carOpt ? ` (${D} días)` : ' (sin elegir)'), b.car], ['⛽ Combustible (' + fmtKm(b.km) + ')', b.fuel],
          ['🛏️ Alojamiento (' + (D - 1) + ' noches)', b.lodging], ['🎟️ Actividades y entradas', b.acts], ['🍽️ Comida', b.food], ['➕ Otros', b.extras]]
          .map(([n, v]) => `<tr><td>${n}</td><td class="n">${fmtEur(v)}</td><td class="n">${fmtEur(v / P_)}</td></tr>`).join('')}
        <tr class="total"><td>Total</td><td class="n">${fmtEur(b.total)}</td><td class="n">${fmtEur(b.perPerson)}</td></tr>
      </table>
      <details style="margin-top:10px"><summary class="small">Ver detalle de actividades de pago</summary>
        <table class="t">${b.actRows.map(r => `<tr><td>Día ${r.day + 1} · ${esc(r.a.n)}<br><span class="small muted">${priceTxt(r.a)}</span></td><td class="n">${fmtEur(r.total)}</td></tr>`).join('') || '<tr><td class="muted">Ninguna</td></tr>'}</table>
      </details>
      <p class="hint">Es una aproximación: los precios reales dependen de la fecha de reserva. No incluye vuelos (puedes añadirlos en "Otros gastos").</p>`;
    return h;
  }

  /* ---------------- Pestaña: Consejos ---------------- */
  function tipsTab(p) {
    const adv = P.advice(p);
    const warns = adv.filter(a => a.type === 'warn' || a.type === 'danger');
    const ways = adv.filter(a => a.type === 'way');
    const infos = adv.filter(a => a.type === 'tip' || a.type === 'info');
    const icon = { warn: '⚠️', danger: '⛔', tip: '💡', info: 'ℹ️' };
    let h = '<div class="section-title">Avisos del plan</div>';
    h += warns.length ? warns.map(a => `<div class="adv ${a.type}"><span>${icon[a.type]}</span><div class="grow">${esc(a.text)}</div>${a.day != null ? `<button class="btn small" data-act="gotoday" data-day="${a.day}">Ver</button>` : ''}</div>`).join('')
      : '<div class="adv way"><span>✔</span><div class="grow">Todo cuadra: no hay días sobrecargados ni actividades fuera de temporada.</div></div>';
    if (ways.length) {
      h += '<div class="section-title">🛣️ Te pilla de camino</div>';
      h += ways.map(a => `<div class="adv way"><span>📍</span><div class="grow"><a href="#" data-act="focus" data-id="${a.actId}">${esc(a.text)}</a></div><button class="btn small" data-act="addway" data-id="${a.actId}" data-day="${a.day}">＋ Añadir</button></div>`).join('');
    }
    if (infos.length) {
      h += '<div class="section-title">Recomendaciones</div>';
      h += infos.map(a => `<div class="adv ${a.type}"><span>${icon[a.type]}</span><div class="grow">${esc(a.text)}</div></div>`).join('');
    }
    const season = P.planSeason(p);
    h += `<div class="section-title">${season === 'w' ? '❄️ Consejos para conducir en invierno' : '☀️ Consejos de temporada'}</div>
      <ul class="tips">${P.seasonTips(p).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="section-title">🔗 Enlaces útiles</div>
      <ul class="tips">${(window.USEFUL_LINKS || []).map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('')}</ul>
      <div class="section-title">Sobre los datos</div>
      <p class="hint">Las actividades, accesos por temporada y consejos se basan en Wikiviajes, Wikipedia, Wikiloc, Visit Iceland, Safetravel.is, Umferdin.is y Vedur.is. Las horas de luz se calculan para cada día y lugar. Precios y tiempos de coche son aproximados: comprueba siempre el estado de las carreteras y el tiempo antes de salir.</p>`;
    return h;
  }

  function scrollToDay() {
    if (S.tab !== 'plan' || S.sel == null) return;
    const el = $$('#panel .day')[S.sel];
    if (el) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  /* ---------------- Acciones sobre el plan ---------------- */
  function addTo(id, target) {
    const p = plan(); if (!p) return;
    const a = P.act(id); if (!a) return;
    p.days.forEach(d => { d.items = d.items.filter(x => x !== id); });
    p.unassigned = p.unassigned.filter(x => x !== id);
    if (target === 'pool') { p.unassigned.push(id); save(`"${a.n}" guardada en Sin asignar`); return; }
    const i = +target;
    const day = p.days[i]; if (!day) return;
    if (a.night) day.items.push(id);
    else {
      const k = day.items.findIndex(x => { const b = P.act(x); return b && b.night; });
      if (k < 0) day.items.push(id); else day.items.splice(k, 0, id);
    }
    if (MV.map) MV.map.closePopup();
    save(`"${a.n}" añadida al Día ${i + 1}`);
  }
  function resetForRegen(p) {
    const keep = [];
    p.days.forEach(d => d.items.forEach(id => { const a = P.act(id); if (a && a.custom) keep.push(id); }));
    p.unassigned = [...new Set(p.unassigned.filter(id => { const a = P.act(id); return a && a.custom; }).concat(keep))];
    p.days.forEach(d => { d.items = []; d.lodging = null; d.locked = false; d.transit = false; });
  }

  const actions = {
    tab: t => { S.tab = t.dataset.tab; savePrefs(); $('#panel').scrollTop = 0; render({ keepMap: true }); },
    newplan: () => openWizard('new'),
    editplan: () => plan() && openWizard('edit'),
    duplicate: () => {
      const p = plan(); if (!p) return;
      const c = U.clone(p); c.id = U.uid('plan'); c.name = p.name + ' (copia)'; c.createdAt = c.updatedAt = Date.now();
      S.plans.push(c); S.cur = c.id; save('Plan duplicado: ahora puedes cambiarlo sin tocar el original');
    },
    deleteplan: () => {
      const p = plan(); if (!p) return;
      if (!confirm(`¿Eliminar el plan "${p.name}"? No se puede deshacer (salvo que lo hayas exportado).`)) return;
      S.plans = S.plans.filter(x => x.id !== p.id);
      S.cur = S.plans[0] ? S.plans[0].id : null; S.sel = null;
      save('Plan eliminado');
      if (!S.plans.length) openWizard('new');
      else MV.fitPlan(plan());
    },
    compare: () => openCompare(),
    export: () => doExport(),
    import: () => $('#importFile').click(),
    regen: () => {
      const p = plan(); if (!p) return;
      if (!confirm('Se sustituirán las actividades y alojamientos de este plan por un plan recomendado. ¿Continuar?\n(Consejo: usa "Duplicar" antes si quieres conservar el actual.)')) return;
      resetForRegen(p); P.fill(p); S.sel = null;
      save('✨ Plan recomendado generado'); MV.fitPlan(p);
    },
    optimize: () => {
      const p = plan(); if (!p) return;
      P.optimize(p); save('⚡ Plan optimizado: actividades reordenadas por días');
    },
    selday: t => {
      const p = plan(); const i = +t.dataset.day;
      S.sel = S.sel === i ? null : i;
      render(); MV.fitPlan(p, S.sel); if (!t.closest('#panel')) scrollToDay();
    },
    gotoday: t => { S.tab = 'plan'; S.sel = +t.dataset.day; savePrefs(); render(); MV.fitPlan(plan(), S.sel); scrollToDay(); },
    zoomday: t => { const p = plan(); S.sel = +t.dataset.day; render(); MV.fitPlan(p, S.sel); },
    optday: t => { P.optimizeDay(plan(), +t.dataset.day); save('Paradas del día reordenadas'); },
    showall: () => { S.sel = null; render(); MV.fitPlan(plan()); },
    focus: t => { const a = P.act(t.dataset.id); if (a) MV.openPopup('a', a.id, a.lat, a.lon); },
    focusl: t => { const l = P.lodg(t.dataset.id); if (l) MV.openPopup('l', l.id, l.lat, l.lon); },
    remove: t => {
      const p = plan(); const id = t.dataset.id;
      p.days.forEach(d => { d.items = d.items.filter(x => x !== id); });
      p.unassigned = p.unassigned.filter(x => x !== id);
      if (MV.map) MV.map.closePopup();
      save('Actividad quitada del plan');
    },
    suggestl: t => { P.suggestLodging(plan(), +t.dataset.day); save('Alojamiento sugerido'); },
    create: () => toggleCreate(),
    addway: t => addTo(t.dataset.id, t.dataset.day),
    editcustom: t => { const a = P.act(t.dataset.id); if (a) openPointModal({ lat: a.lat, lng: a.lon }, a, 'act'); },
    delcustom: t => {
      const a = P.act(t.dataset.id); if (!a) return;
      if (!confirm(`¿Eliminar "${a.n}" del catálogo? Se quitará también de todos los planes.`)) return;
      S.customActs = S.customActs.filter(x => x.id !== a.id);
      S.plans.forEach(p => { p.days.forEach(d => { d.items = d.items.filter(x => x !== a.id); }); p.unassigned = p.unassigned.filter(x => x !== a.id); });
      P.setCustom(S.customActs, S.customLodg); save('Punto propio eliminado');
    },
    delcustoml: t => {
      const l = P.lodg(t.dataset.id); if (!l) return;
      if (!confirm(`¿Eliminar "${l.n}"? Se quitará de las noches en que esté asignado.`)) return;
      S.customLodg = S.customLodg.filter(x => x.id !== l.id);
      S.plans.forEach(p => p.days.forEach(d => { if (d.lodging === l.id) { d.lodging = null; d.locked = false; } }));
      P.setCustom(S.customActs, S.customLodg); save('Alojamiento propio eliminado');
    },
    delcar: t => {
      const p = plan(); p.car.options = p.car.options.filter(o => o.id !== t.dataset.id);
      if (p.car.selectedId === t.dataset.id) p.car.selectedId = p.car.options[0] ? p.car.options[0].id : null;
      save();
    },
    addextra: () => { const p = plan(); p.budget.extras = p.budget.extras || []; p.budget.extras.push({ name: '', amount: 0, perPerson: false }); save(); },
    delextra: t => { const p = plan(); p.budget.extras.splice(+t.dataset.i, 1); save(); },
    closemodal: () => closeModal(),
    wizgen: () => wizardSubmit('gen'),
    wizempty: () => wizardSubmit('empty'),
    wizsave: () => wizardSubmit('save'),
    wizsavegen: () => wizardSubmit('savegen'),
    pointsave: () => pointSubmit(),
    openplan: t => { S.cur = t.dataset.id; S.sel = null; closeModal(); persist(); render(); MV.fitPlan(plan()); },
    gallery: t => openGallery(t.dataset.id, t.dataset.i),
    gthumb: t => showPhoto(+t.dataset.i),
    gprev: () => showPhoto(G.i - 1),
    gnext: () => showPhoto(G.i + 1),
    gclose: () => closeGallery()
  };

  const changes = {
    pickplan: t => { S.cur = t.value; S.sel = null; persist(); render(); MV.fitPlan(plan()); },
    showCatalog: t => { S.showCatalog = t.checked; savePrefs(); renderMap(); },
    showLodging: t => { S.showLodging = t.checked; savePrefs(); renderMap(); },
    addto: t => { if (t.value !== '') addTo(t.dataset.id, t.value); },
    lodging: t => {
      const p = plan(), i = +t.dataset.day;
      p.days[i].lodging = t.value || null; p.days[i].locked = !!t.value;
      save(t.value ? `Noche ${i + 1}: ${P.lodg(t.value).n}` : null);
    },
    setlodging: t => {
      if (t.value === '') return;
      const p = plan(), i = +t.value;
      p.days[i].lodging = t.dataset.id; p.days[i].locked = true;
      if (MV.map) MV.map.closePopup();
      save(`Noche ${i + 1}: ${P.lodg(t.dataset.id).n}`);
    },
    basesel: t => { S.sel = +t.value; render(); },
    filter: t => { S.f[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value; savePrefs(); refreshActs(); },
    lfilter: t => { S.lf[t.dataset.k] = t.value; savePrefs(); const el = $('#lodgResults'); if (el) el.innerHTML = lodgingResults(plan()); },
    lprice: t => {
      const p = plan(); p.lodgingPrices = p.lodgingPrices || {};
      if (t.value === '') delete p.lodgingPrices[t.dataset.id]; else p.lodgingPrices[t.dataset.id] = Math.max(0, +t.value);
      save();
    },
    carsel: t => { plan().car.selectedId = t.dataset.id; save(); },
    car: t => {
      const o = plan().car.options.find(x => x.id === t.dataset.id); if (!o) return;
      const k = t.dataset.k;
      o[k] = t.type === 'number' ? Math.max(0, +t.value || 0) : t.value.trim();
      save();
    },
    addcar: t => {
      const p = plan(); if (t.value === '') return;
      const base = t.value === 'blank' ? { name: 'Nueva opción', seats: 5, pricePerDay: 0, insurancePerDay: 0, notes: '' } : U.clone(window.CAR_PRESETS[+t.value]);
      const o = Object.assign({ id: U.uid('car'), company: '', link: '' }, base);
      p.car.options.push(o); if (!p.car.selectedId) p.car.selectedId = o.id;
      save('Opción de coche añadida');
    },
    bud: t => { plan().budget[t.dataset.k] = Math.max(0, +t.value || 0); save(); },
    extra: t => {
      const e = plan().budget.extras[+t.dataset.i]; if (!e) return;
      const k = t.dataset.k;
      e[k] = k === 'perPerson' ? t.checked : k === 'amount' ? Math.max(0, +t.value || 0) : t.value;
      save();
    },
    cmp: () => { S.cmp = $$('#modal input[data-chg=cmp]:checked').map(x => x.value); renderCompare(); },
    ptype: () => { const t = $('#modal input[name=ptype]:checked').value; $$('#modal [data-for]').forEach(el => { el.style.display = el.dataset.for === t ? '' : 'none'; }); }
  };

  function refreshActs() {
    const el = $('#actResults'); const p = plan();
    if (el && p) el.innerHTML = actsResults(p);
    renderMap();
  }
  const onSearch = debounce(t => {
    if (t.dataset.inp === 'q') { S.f.q = t.value; savePrefs(); refreshActs(); }
    if (t.dataset.inp === 'lq') { S.lf.q = t.value; savePrefs(); const el = $('#lodgResults'); if (el) el.innerHTML = lodgingResults(plan()); }
    if (t.dataset.inp === 'wizdates') updateDayCount();
  }, 200);

  /* ---------------- Modales ---------------- */
  function openModal(html, wide) {
    const m = $('#modal'); m.className = 'modal' + (wide ? ' wide' : ''); m.innerHTML = html;
    $('#modalBack').classList.add('on');
    const f = m.querySelector('input,select'); if (f) setTimeout(() => f.focus(), 30);
  }
  function closeModal() { $('#modalBack').classList.remove('on'); $('#modal').innerHTML = ''; S.editing = null; }

  /* Asistente de plan nuevo / ajustes */
  function openWizard(mode, opts) {
    opts = opts || {};
    const cur = plan();
    const src = mode === 'edit' ? cur : cur;
    const v = src ? {
      name: mode === 'edit' ? src.name : `Plan ${S.plans.length + 1}`,
      startDate: src.startDate, endDate: src.endDate, people: src.people, start: src.start, end: src.end,
      arrivalTime: src.arrivalTime, departureTime: src.departureTime, pace: src.pace, maxDrive: src.maxDrive, zones: src.zones
    } : {
      name: 'Islandia · marzo', startDate: '2027-03-01', endDate: '2027-03-08', people: 4, start: 'kef', end: 'kef',
      arrivalTime: '14:00', departureTime: '17:00', pace: 'normal', maxDrive: 4, zones: P.DEFAULT_ZONES
    };
    const locOpts = sel => window.LOCATIONS.map(l => `<option value="${l.id}" ${l.id === sel ? 'selected' : ''}>${esc(l.n)}</option>`).join('');
    const isEdit = mode === 'edit';
    openModal(`
      <header><h3>${isEdit ? '⚙️ Ajustes del plan' : (opts.first ? '👋 ¡Vamos a planificar Islandia!' : '＋ Nuevo plan')}</h3><button class="icon-btn" data-act="closemodal" title="Cerrar">✕</button></header>
      <div class="body">
        ${opts.first ? '<p class="hint">Elige fechas, personas y dónde empieza y acaba el viaje. Te propondré un plan día a día que luego podrás cambiar como quieras.</p>' : ''}
        ${isEdit ? '<p class="hint">Si cambias las fechas se mantienen las actividades por número de día; las de días que sobren pasan a "Sin asignar". También puedes regenerar el plan.</p>' : ''}
        <form id="wiz" class="form-grid" onsubmit="return false">
          <label class="full">Nombre del plan<input type="text" name="pname" value="${esc(v.name)}" maxlength="60"></label>
          <label>Fecha de llegada<input type="date" name="startDate" value="${v.startDate}" data-inp="wizdates"></label>
          <label>Fecha de salida<input type="date" name="endDate" value="${v.endDate}" data-inp="wizdates"></label>
          <div class="full daycount" id="dayCount"></div>
          <label>Personas<input type="number" name="people" min="1" max="30" value="${v.people}"></label>
          <label>Ritmo
            <select name="pace">${Object.entries(P.PACE).map(([k, x]) => `<option value="${k}" ${k === v.pace ? 'selected' : ''}>${x.label} (hasta ${x.hours} h/día)</option>`).join('')}</select></label>
          <label>Inicio del viaje (recogida del coche)<select name="start">${locOpts(v.start)}</select></label>
          <label>Final del viaje (devolución)<select name="end">${locOpts(v.end)}</select></label>
          <label>Hora de llegada (día 1)<input type="time" name="arrivalTime" value="${v.arrivalTime}"></label>
          <label>Hora de salida (último día)<input type="time" name="departureTime" value="${v.departureTime}"></label>
          <label class="full">Máximo de horas de coche al día<input type="number" name="maxDrive" min="1" max="10" step="0.5" value="${v.maxDrive}"></label>
          <div class="full fld">Zonas que quieres recorrer (para el plan recomendado)
            <div class="zones">${Object.entries(REGS).map(([k, r]) => `<label><input type="checkbox" name="zones" value="${k}" ${v.zones.includes(k) ? 'checked' : ''}> ${esc(r)}</label>`).join('')}</div>
          </div>
        </form>
      </div>
      <footer>
        <button class="btn" data-act="closemodal">Cancelar</button>
        ${isEdit
          ? '<button class="btn" data-act="wizsave">Guardar cambios</button><button class="btn primary" data-act="wizsavegen">✨ Guardar y regenerar plan</button>'
          : '<button class="btn" data-act="wizempty">Crear plan vacío</button><button class="btn primary" data-act="wizgen">✨ Generar plan recomendado</button>'}
      </footer>`);
    updateDayCount();
  }
  function updateDayCount() {
    const f = $('#wiz'); if (!f) return;
    const a = f.startDate.value, b = f.endDate.value, el = $('#dayCount');
    if (!a || !b || b < a) { el.textContent = '⚠️ La fecha de salida debe ser posterior a la de llegada.'; return; }
    const n = U.dateRange(a, b).length;
    const months = U.monthsInRange(a, b).map(m => U.MONTHS_LONG[m - 1]).join(' y ');
    const s = U.sun(a, 63.9, -20);
    el.textContent = `${n} días / ${n - 1} noches en ${months} · ~${Math.round(s.daylight)} h de luz el primer día` + (n > 30 ? ' · máximo 30 días' : '');
  }
  function readWizard() {
    const f = $('#wiz');
    const v = {
      name: f.elements.pname.value.trim() || 'Plan', startDate: f.startDate.value, endDate: f.endDate.value,
      people: Math.min(30, Math.max(1, parseInt(f.people.value, 10) || 1)), start: f.start.value, end: f.end.value,
      arrivalTime: f.arrivalTime.value || '14:00', departureTime: f.departureTime.value || '17:00',
      pace: f.pace.value, maxDrive: Math.min(10, Math.max(1, +f.maxDrive.value || 4)),
      zones: $$('input[name=zones]:checked', f).map(x => x.value)
    };
    if (!v.startDate || !v.endDate || v.endDate < v.startDate) { toast('⚠️ Revisa las fechas'); return null; }
    if (U.dateRange(v.startDate, v.endDate).length > 30) { toast('⚠️ Máximo 30 días por plan'); return null; }
    if (!v.zones.length) v.zones = P.DEFAULT_ZONES.slice();
    return v;
  }
  function wizardSubmit(kind) {
    const v = readWizard(); if (!v) return;
    if (kind === 'gen' || kind === 'empty') {
      const p = kind === 'gen' ? P.generate(v) : P.newPlan(v);
      S.plans.push(p); S.cur = p.id; S.sel = null; S.tab = 'plan';
      closeModal(); save(kind === 'gen' ? '✨ Plan recomendado creado' : 'Plan vacío creado'); MV.fitPlan(p);
      return;
    }
    const p = plan(); if (!p) return;
    const datesChanged = v.startDate !== p.startDate || v.endDate !== p.endDate;
    Object.assign(p, { name: v.name, people: v.people, start: v.start, end: v.end, arrivalTime: v.arrivalTime, departureTime: v.departureTime, pace: v.pace, maxDrive: v.maxDrive, zones: v.zones });
    if (datesChanged) P.resizeDays(p, v.startDate, v.endDate);
    if (kind === 'savegen') { resetForRegen(p); P.fill(p); }
    S.sel = null; closeModal();
    save(kind === 'savegen' ? '✨ Plan regenerado con los nuevos ajustes' : (datesChanged ? 'Fechas actualizadas: revisa los avisos en 💡 Consejos' : 'Ajustes guardados'));
    MV.fitPlan(p);
  }

  /* Comparar planes */
  function openCompare() {
    if (S.plans.length < 2) { toast('Crea al menos dos planes para comparar (usa ⧉ Duplicar o ＋ Nuevo plan)'); return; }
    if (!S.cmp || !S.cmp.length) S.cmp = S.plans.slice(0, 4).map(p => p.id);
    S.cmp = S.cmp.filter(id => S.plans.some(p => p.id === id));
    openModal(`<header><h3>⚖️ Comparar planes</h3><button class="icon-btn" data-act="closemodal">✕</button></header>
      <div class="body"><div class="cmp-pick">${S.plans.map(p => `<label><input type="checkbox" data-chg="cmp" value="${p.id}" ${S.cmp.includes(p.id) ? 'checked' : ''}> ${esc(p.name)}</label>`).join('')}</div>
      <div class="cmp-wrap" id="cmpTable"></div></div>
      <footer><button class="btn" data-act="closemodal">Cerrar</button></footer>`, true);
    renderCompare();
  }
  function renderCompare() {
    const el = $('#cmpTable'); if (!el) return;
    const plans = S.cmp.map(id => S.plans.find(p => p.id === id)).filter(Boolean);
    if (!plans.length) { el.innerHTML = '<p class="hint">Marca al menos un plan.</p>'; return; }
    const sums = plans.map(p => P.summary(p));
    const rows = [
      ['Fechas', (s, p) => U.fmtRange(p.startDate, p.endDate)],
      ['Días / noches', s => `${s.days} / ${s.nights}`],
      ['Personas', s => s.people],
      ['Inicio → final', (s, p) => `${esc(P.locOf(p.start).n)} → ${esc(P.locOf(p.end).n)}`],
      ['Ritmo', (s, p) => P.PACE[p.pace].label],
      ['Actividades', s => s.items, s => s.items, 'max'],
      ['Noches de auroras', s => s.auroras, s => s.auroras, 'max'],
      ['Kilómetros', s => fmtKm(s.km), s => s.km, 'min'],
      ['Horas de coche', s => fmtH(s.driveH), s => s.driveH, 'min'],
      ['Coste total', s => fmtEur(s.total), s => s.total, 'min'],
      ['Coste por persona', s => fmtEur(s.perPerson), s => s.perPerson, 'min'],
      ['· Coche + combustible', s => fmtEur(s.car)],
      ['· Alojamiento', s => fmtEur(s.lodging)],
      ['· Actividades', s => fmtEur(s.acts)],
      ['· Comida', s => fmtEur(s.food)],
      ['Cambios de alojamiento', s => s.changes, s => s.changes, 'min'],
      ['Noches sin alojamiento', s => s.missing, s => s.missing, 'min'],
      ['Avisos', s => s.warnings, s => s.warnings, 'min'],
      ['Zonas', s => s.regions.map(esc).join(', ') || '–']
    ];
    let h = `<table class="t cmp"><tr><th></th>${plans.map(p => `<th>${esc(p.name)}</th>`).join('')}</tr>`;
    rows.forEach(([label, show, num, dir]) => {
      let best = null;
      if (num && plans.length > 1) {
        const vals = sums.map(s => num(s));
        best = dir === 'min' ? Math.min(...vals) : Math.max(...vals);
        if (vals.every(x => x === best)) best = null;
      }
      h += `<tr><td>${label}</td>${sums.map((s, k) => `<td class="${best != null && num(s) === best ? 'win' : ''}">${show(s, plans[k])}</td>`).join('')}</tr>`;
    });
    h += `<tr><td></td>${plans.map(p => `<td><button class="btn small primary" data-act="openplan" data-id="${p.id}">Abrir</button></td>`).join('')}</tr></table>
      <p class="hint">En verde, el mejor valor de cada fila.</p>`;
    el.innerHTML = h;
  }

  /* Crear punto propio */
  function toggleCreate(force) {
    S.createMode = force != null ? force : !S.createMode;
    MV.setCreateMode(S.createMode);
    renderTop();
    if (S.createMode) toast('Haz clic en el mapa para colocar tu punto');
  }
  function nearestRegion(lat, lon) {
    let best = null, bd = Infinity;
    (window.ACTIVITIES || []).forEach(a => { const d = U.haversine({ lat, lon }, a); if (d < bd) { bd = d; best = a.reg; } });
    return best || 'sur';
  }
  function openPointModal(latlng, existing, kind) {
    const p = plan();
    const isEdit = !!existing;
    const e = existing || {};
    S.editing = { lat: latlng.lat, lon: latlng.lng, id: e.id || null, kind: kind || 'act' };
    const t = kind || 'act';
    openModal(`<header><h3>${isEdit ? '✎ Editar punto propio' : '⭐ Nuevo punto propio'}</h3><button class="icon-btn" data-act="closemodal">✕</button></header>
      <div class="body">
        <p class="hint">📍 ${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)} · zona: ${esc(REGS[nearestRegion(latlng.lat, latlng.lng)])}</p>
        <form id="pform" class="form-grid" onsubmit="return false">
          ${isEdit ? '' : `<div class="full fld">¿Qué quieres crear?
            <div class="zones"><label><input type="radio" name="ptype" value="act" data-chg="ptype" ${t === 'act' ? 'checked' : ''}> ⭐ Actividad / destino</label>
            <label><input type="radio" name="ptype" value="lodg" data-chg="ptype" ${t === 'lodg' ? 'checked' : ''}> 🛏️ Alojamiento</label></div></div>`}
          <label class="full">Nombre<input type="text" name="n" value="${esc(e.n || '')}" placeholder="p. ej. Mirador que vimos en Instagram" maxlength="80"></label>
          <label data-for="act">Categoría<select name="cat">${Object.entries(CATS).map(([k, c]) => `<option value="${k}" ${k === (e.cat || 'propia') ? 'selected' : ''}>${c.icon} ${c.label}</option>`).join('')}</select></label>
          <label data-for="act">Duración de la visita (h)<input type="number" name="dur" min="0.25" step="0.25" value="${e.dur || 1}"></label>
          <label data-for="act">Precio (€)<input type="number" name="p" min="0" step="1" value="${e.p || 0}"></label>
          <label data-for="act">El precio es<select name="pt"><option value="p" ${e.pt !== 'g' ? 'selected' : ''}>por persona</option><option value="g" ${e.pt === 'g' ? 'selected' : ''}>por grupo / coche</option></select></label>
          <label data-for="act" class="full"><span><input type="checkbox" name="night" ${e.night ? 'checked' : ''}> Es nocturna (p. ej. sitio para ver auroras)</span></label>
          <label data-for="lodg">Tipo<select name="ltype">${['Hotel', 'Guesthouse', 'Apartamento', 'Cabaña', 'Hostal'].map(x => `<option>${x}</option>`).join('')}</select></label>
          <label data-for="lodg">Personas por unidad<input type="number" name="cap" min="1" value="4"></label>
          <label data-for="lodg">Precio por noche y unidad (€)<input type="number" name="lp" min="0" step="5" value="150"></label>
          <label data-for="lodg">Pueblo / zona<input type="text" name="town" value=""></label>
          <label class="full">Notas<textarea name="notes" rows="2" placeholder="Cómo llegar, horarios, enlaces…">${esc(e.notes || '')}</textarea></label>
          ${isEdit ? '' : `<label class="full" data-for="act">Añadir al plan<select name="addtarget"><option value="pool">📥 Sin asignar</option>${p.days.map((d, i) => `<option value="${i}" ${S.sel === i ? 'selected' : ''}>Día ${i + 1} · ${U.fmtDate(d.date)}</option>`).join('')}<option value="">Solo guardar en el catálogo</option></select></label>
          <label class="full" data-for="lodg">Dormir aquí<select name="night_i">${nightOptions(p, 'Solo guardar en el catálogo')}</select></label>`}
        </form>
      </div>
      <footer><button class="btn" data-act="closemodal">Cancelar</button><button class="btn primary" data-act="pointsave">Guardar</button></footer>`);
    $$('#modal [data-for]').forEach(el => { el.style.display = el.dataset.for === t ? '' : 'none'; });
  }
  function pointSubmit() {
    const f = $('#pform'), ed = S.editing; if (!f || !ed) return;
    const p = plan();
    const typeEl = $('#modal input[name=ptype]:checked');
    const kind = typeEl ? typeEl.value : ed.kind;
    const name = f.n.value.trim();
    if (!name) { toast('Pon un nombre al punto'); f.n.focus(); return; }
    const reg = nearestRegion(ed.lat, ed.lon);
    if (kind === 'lodg') {
      const l = { id: U.uid('cl'), n: name, town: f.town.value.trim() || 'Punto propio', reg, lat: ed.lat, lon: ed.lon, type: f.ltype.value,
        cap: Math.max(1, parseInt(f.cap.value, 10) || 2), p: Math.max(0, +f.lp.value || 0), custom: true, note: f.notes.value.trim() };
      S.customLodg.push(l); P.setCustom(S.customActs, S.customLodg);
      if (f.night_i && f.night_i.value !== '') { const i = +f.night_i.value; p.days[i].lodging = l.id; p.days[i].locked = true; }
      closeModal(); toggleCreate(false); save('🛏️ Alojamiento propio guardado');
      return;
    }
    const data = {
      n: name, cat: f.cat.value, reg, lat: ed.lat, lon: ed.lon, dur: Math.max(0.25, +f.dur.value || 1), r: 3, m: window.ALL_MONTHS,
      wy: 'g', sy: 'g', p: Math.max(0, +f.p.value || 0), pt: f.pt.value, tur: 'media', custom: true, night: f.night.checked,
      notes: f.notes.value.trim(), d: f.notes.value.trim()
    };
    if (ed.id) {
      const a = S.customActs.find(x => x.id === ed.id);
      if (a) Object.assign(a, data);
      P.setCustom(S.customActs, S.customLodg); closeModal(); save('Punto propio actualizado');
      return;
    }
    const a = Object.assign({ id: U.uid('c') }, data);
    S.customActs.push(a); P.setCustom(S.customActs, S.customLodg);
    const target = f.elements.addtarget ? f.elements.addtarget.value : '';
    closeModal(); toggleCreate(false);
    if (target !== '') addTo(a.id, target); else save('⭐ Punto guardado en el catálogo de actividades');
  }

  /* Exportar / importar */
  function doExport() {
    const data = { app: 'islandia-planner', version: 1, exportedAt: new Date().toISOString(), plans: S.plans, customActs: S.customActs, customLodg: S.customLodg };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `islandia-planes-${U.iso(new Date())}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('⬇️ Planes exportados a un archivo .json');
  }
  function doImport(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if (!data || !Array.isArray(data.plans)) throw new Error('formato');
        const mergeById = (arr, add) => { (add || []).forEach(x => { if (!x || !x.id) return; const k = arr.findIndex(y => y.id === x.id); if (k >= 0) arr[k] = x; else arr.push(x); }); };
        mergeById(S.customActs, data.customActs); mergeById(S.customLodg, data.customLodg);
        P.setCustom(S.customActs, S.customLodg);
        let first = null;
        data.plans.forEach(pl => {
          if (!pl || !Array.isArray(pl.days)) return;
          const c = U.clone(pl);
          if (S.plans.some(x => x.id === c.id)) { c.id = U.uid('plan'); c.name += ' (importado)'; }
          c.unassigned = c.unassigned || []; c.car = c.car || { options: [], selectedId: null };
          c.budget = c.budget || { food: 40, fuelPrice: 2, consumption: 8, extras: [] }; c.lodgingPrices = c.lodgingPrices || {};
          c.zones = c.zones || P.DEFAULT_ZONES.slice();
          S.plans.push(c); if (!first) first = c.id;
        });
        if (first) S.cur = first;
        S.sel = null; save(`⬆️ ${data.plans.length} plan(es) importado(s)`); MV.fitPlan(plan());
      } catch (e) { toast('⚠️ El archivo no es una exportación válida de esta aplicación'); }
    };
    r.readAsText(file);
  }

  /* ---------------- Arranque ---------------- */
  function init() {
    if (!window.L) {
      document.body.innerHTML = '<div class="fatal"><h2>No se pudo cargar el mapa</h2><p>La aplicación necesita conexión a internet para cargar el mapa (Leaflet) la primera vez. Comprueba la conexión y recarga la página.</p></div>';
      return;
    }
    S.plans = U.load(K.plans, []) || [];
    S.cur = U.load(K.cur, null);
    S.customActs = U.load(K.ca, []) || [];
    S.customLodg = U.load(K.cl, []) || [];
    const ui = U.load(K.ui, null);
    if (ui) {
      S.tab = ui.tab || 'plan'; Object.assign(S.f, ui.f || {}); Object.assign(S.lf, ui.lf || {});
      S.showCatalog = ui.showCatalog !== false; S.showLodging = !!ui.showLodging;
    }
    P.setCustom(S.customActs, S.customLodg);

    MV.init($('#map'), { popupActivity, popupLodging, onPopupOpen });
    MV.onCreatePoint = latlng => openPointModal(latlng, null, S.tab === 'lodging' ? 'lodg' : 'act');
    MV.onRouteLoaded = debounce(() => {
      MV.drawAllRoutes(plan(), S.sel); renderSummary();
      if (S.tab === 'plan' && !S.dragging) renderPanel();
    }, 500);

    document.addEventListener('click', e => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      const fn = actions[t.dataset.act]; if (!fn) return;
      e.preventDefault(); fn(t, e);
    }, true);
    document.addEventListener('change', e => {
      const t = e.target.closest('[data-chg]'); if (!t) return;
      const fn = changes[t.dataset.chg]; if (fn) fn(t, e);
    }, true);
    document.addEventListener('input', e => { const t = e.target.closest('[data-inp]'); if (t) onSearch(t); }, true);
    document.addEventListener('keydown', e => {
      if (galleryOpen()) {
        if (e.key === 'Escape') closeGallery();
        else if (e.key === 'ArrowLeft') showPhoto(G.i - 1);
        else if (e.key === 'ArrowRight') showPhoto(G.i + 1);
        return;
      }
      if (e.key === 'Escape') { if ($('#modalBack').classList.contains('on')) closeModal(); else if (S.createMode) toggleCreate(false); }
    });
    $('#modalBack').addEventListener('mousedown', e => { if (e.target.id === 'modalBack') closeModal(); });
    $('#gallery').addEventListener('mousedown', e => { if (e.target.id === 'gallery' || e.target.id === 'gStage') closeGallery(); });
    $('#importFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) doImport(f); e.target.value = ''; });

    if (!S.plans.length) { render(); openWizard('new', { first: true }); }
    else {
      if (!plan()) S.cur = S.plans[0].id;
      render(); MV.fitPlan(plan());
    }
    if (!window.Sortable) toast('⚠️ No se pudo cargar el arrastrar y soltar; usa "Mover a…" en cada actividad.');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
