/* =========================================================================
   Mapa (Leaflet). Reutiliza las capas de Esri y el trazado OSRM de la
   versión anterior. Un trazado OSRM es la forma de la carretera, NO indica
   que esté abierta: el aviso se muestra en la interfaz.
   ========================================================================= */
(function (g) {
  'use strict';
  const U = g.U;
  const ROUTE_KEY = 'islandia2.rutas';
  const STAGE_COLORS = ['#0b4f71', '#c2410c', '#2b8a3e', '#1864ab', '#862e9c', '#0b7285', '#a61e4d', '#5c7c1f'];

  const cache = {
    data: null,
    load() { if (!this.data) this.data = U.load(ROUTE_KEY, {}) || {}; return this.data; },
    get(k) { return this.load()[k]; },
    set(k, v) {
      const d = this.load(); d[k] = v;
      const keys = Object.keys(d);
      if (keys.length > 60) keys.slice(0, keys.length - 60).forEach(x => delete d[x]);
      U.save(ROUTE_KEY, d);
    }
  };
  const keyOf = pts => pts.map(p => p.lat.toFixed(4) + ',' + p.lon.toFixed(4)).join(';');

  const MapView = {
    map: null, layers: {}, markers: new Map(), handlers: {}, createMode: false,
    queue: [], queued: new Set(), failed: new Set(), busy: false, km: {},
    tiles: { ok: 0, err: 0 },

    init(el, handlers) {
      this.handlers = handlers || {};
      const map = this.map = L.map(el, { zoomControl: true, attributionControl: true }).setView([64.05, -19.6], 7);
      const esri = (service, attribution, maxZoom) => L.tileLayer(
        `https://server.arcgisonline.com/ArcGIS/rest/services/${service}/MapServer/tile/{z}/{y}/{x}`, { attribution, maxZoom: maxZoom || 18 });
      // OpenStreetMap bloquea peticiones desde archivos locales (sin Referer); Esri no.
      const street = esri('World_Street_Map', 'Mapa &copy; Esri, HERE, Garmin, OpenStreetMap');
      const topo = esri('World_Topo_Map', 'Mapa &copy; Esri, HERE, Garmin, OpenStreetMap');
      const sat = esri('World_Imagery', 'Imágenes &copy; Esri, Maxar, Earthstar Geographics');
      street.addTo(map);
      [street, topo, sat].forEach(l => {
        l.on('tileload', () => { this.tiles.ok++; this.updateTileStatus(); });
        l.on('tileerror', () => { this.tiles.err++; this.updateTileStatus(); });
      });
      L.control.layers({ 'Carreteras': street, 'Relieve': topo, 'Satélite': sat }, null, { position: 'topright' }).addTo(map);
      L.control.scale({ imperial: false, position: 'bottomright' }).addTo(map);
      map.attributionControl.addAttribution('Trazado orientativo: <a href="https://project-osrm.org/" target="_blank" rel="noopener noreferrer">OSRM</a>');
      ['auroras', 'route', 'bases', 'stays', 'places', 'custom'].forEach(n => { this.layers[n] = L.layerGroup().addTo(map); });
      const zoomClass = () => { el.classList.toggle('z-low', map.getZoom() < 9); el.classList.toggle('z-vlow', map.getZoom() < 8); };
      map.on('zoomend', zoomClass); zoomClass();
      map.on('click', e => { if (this.createMode && this.handlers.onMapClick) this.handlers.onMapClick(e.latlng); });
    },

    updateTileStatus() {
      const bad = this.tiles.err >= 6 && this.tiles.ok === 0;
      const el = document.getElementById('mapStatus');
      if (el) el.hidden = !bad;
    },

    setCreateMode(on) { this.createMode = on; this.map.getContainer().classList.toggle('create-mode', on); },

    pin(kind, opts) {
      const k = (g.KINDS || {})[kind] || g.KINDS.paisaje;
      const size = opts.size || 30;
      const cls = ['pin', 'pin-' + (opts.priority || 'recommended'), opts.dim ? 'is-dim' : '', opts.muted ? 'is-muted' : '', opts.inPlan ? 'in-plan' : '', opts.catalog ? 'is-catalog' : ''].join(' ');
      return L.divIcon({
        className: 'mk',
        html: `<span class="${cls}" style="--c:${k.color}">${g.ICON(k.icon, Math.round(size * 0.5))}</span>`,
        iconSize: [size, size], iconAnchor: [size / 2, size / 2]
      });
    },

    add(layer, key, marker, label) {
      marker.on('click', () => this.handlers.onSelect && this.handlers.onSelect(key));
      if (label) marker.bindTooltip(label, { direction: 'top', offset: [0, -14] });
      marker.addTo(this.layers[layer]);
      this.markers.set(key, marker);
      return marker;
    },

    /* view = { places:[{p,dim}], auroras:[...], bases:[{b,hi,label}], stays:[...], custom:[...], route, selected } */
    render(view) {
      Object.values(this.layers).forEach(l => l.clearLayers());
      this.markers.clear();
      const SIZE = { must: 34, recommended: 28, optional: 24 };

      (view.auroras || []).forEach(({ p, dim }) => {
        const c = g.KINDS.aurora.color;
        if (p.radiusKm) {
          L.circle([p.lat, p.lon], { radius: p.radiusKm * 1000, color: c, weight: 1.5, dashArray: '5 6', fillColor: c, fillOpacity: dim ? 0.03 : 0.09, opacity: dim ? 0.3 : 0.8, interactive: false })
            .addTo(this.layers.auroras);
        }
        this.add('auroras', 'place:' + p.id, L.marker([p.lat, p.lon], { icon: this.pin('aurora', { size: 26, priority: 'recommended', dim }), keyboard: true, title: p.name }), p.name);
      });

      if (view.route) this.drawRoute(view.route);

      (view.bases || []).forEach(({ b, hi, dim }) => {
        const icon = L.divIcon({
          className: 'mk',
          html: `<span class="base-pin ${hi ? 'is-hi' : ''} ${dim ? 'is-dim' : ''}">${g.ICON('bed', 14)}<b>${U.esc(b.short)}</b></span>`,
          iconSize: null, iconAnchor: [14, 14]
        });
        this.add('bases', 'base:' + b.id, L.marker([b.lat, b.lon], { icon, zIndexOffset: 800, keyboard: true, title: b.name }), b.name);
      });

      (view.stays || []).forEach(({ s, dim }) => {
        this.add('stays', 'stay:' + s.id, L.marker([s.lat, s.lon], { icon: this.pin('alojamiento', { size: 26, priority: 'recommended', dim }), zIndexOffset: 600, keyboard: true, title: s.name }), s.name);
      });

      (view.places || []).forEach(({ p, dim, inPlan, catalog }) => {
        const size = catalog ? 22 : (SIZE[p.priority] || 26);
        const muted = p.season === 'unavailable' || p.scope === 'out';
        const m = L.marker([p.lat, p.lon], {
          icon: this.pin(p.kind, { size, priority: catalog ? 'optional' : p.priority, dim, muted, inPlan, catalog }),
          zIndexOffset: p.priority === 'must' ? 400 : 0, keyboard: true, title: p.name
        });
        this.add('places', 'place:' + p.id, m, p.name);
      });

      (view.planItems || []).forEach(({ p, n, color, dim }) => {
        const icon = L.divIcon({
          className: 'mk',
          html: `<span class="num-pin ${dim ? 'is-dim' : ''}" style="--c:${color}">${p.kind === 'aurora' ? g.ICON('sparkles', 13) : n}</span>`,
          iconSize: [28, 28], iconAnchor: [14, 14]
        });
        this.add('places', (p.custom ? 'custom:' : 'place:') + p.id, L.marker([p.lat, p.lon], { icon, zIndexOffset: dim ? 300 : 700, keyboard: true, title: p.name }), p.name);
      });

      (view.custom || []).forEach(pt => {
        this.add('custom', 'custom:' + pt.id, L.marker([pt.lat, pt.lon], { icon: this.pin('propio', { size: 28, priority: 'recommended' }), zIndexOffset: 500, keyboard: true, title: pt.name }), pt.name);
      });

      if (view.selected) this.highlight(view.selected);
      this.pump();
    },

    highlight(key) {
      this.markers.forEach((m, k) => { const el = m.getElement(); if (el) el.classList.toggle('is-sel', k === key); });
    },

    focus(key, zoom) {
      const m = this.markers.get(key);
      if (!m) return;
      const ll = m.getLatLng();
      this.map.setView(ll, Math.max(this.map.getZoom(), zoom || 10), { animate: true });
    },

    fit(points, maxZoom) {
      const pts = points.filter(Boolean).map(p => [p.lat, p.lon]);
      if (!pts.length) return;
      if (pts.length === 1) this.map.setView(pts[0], maxZoom || 10);
      else this.map.fitBounds(pts, { padding: [40, 40], maxZoom: maxZoom || 11 });
    },

    /* route = { stages:[{id, idx, pts:[{lat,lon}]}], selected } */
    drawRoute(route) {
      route.stages.forEach(st => {
        if (st.pts.length < 2) return;
        const color = STAGE_COLORS[st.idx % STAGE_COLORS.length];
        const on = !route.selected || route.selected === st.id;
        const key = keyOf(st.pts);
        const hit = cache.get(key);
        if (hit) {
          this.km[st.id] = hit.km;
          L.polyline(hit.line, { color, weight: on ? 5 : 3, opacity: on ? 0.9 : 0.2 }).addTo(this.layers.route);
          if (!hit.legs && !this.failed.has(key) && !this.queued.has(key)) { this.queued.add(key); this.queue.push({ key, pts: st.pts, id: st.id }); }
          return;
        }
        // Mientras llega la ruta (o si OSRM falla): red de carreteras simplificada, discontinua
        const approx = [];
        for (let k = 1; k < st.pts.length; k++) {
          U.Road.path(st.pts[k - 1], st.pts[k]).forEach((p, j) => { if (k > 1 && j === 0) return; approx.push([p.lat, p.lon]); });
        }
        L.polyline(approx, { color, weight: on ? 4 : 2, opacity: on ? 0.7 : 0.2, dashArray: '6 8' }).addTo(this.layers.route);
        if (!this.failed.has(key) && !this.queued.has(key)) { this.queued.add(key); this.queue.push({ key, pts: st.pts, id: st.id }); }
      });
    },

    stageColor(idx) { return STAGE_COLORS[idx % STAGE_COLORS.length]; },

    /* Datos reales de OSRM ya descargados para esa secuencia de puntos (o null) */
    routeInfo(pts) { return pts && pts.length > 1 ? cache.get(keyOf(pts)) || null : null; },

    /* Cola de peticiones a OSRM: 1 por segundo, como pide el servidor público */
    pump() {
      if (this.busy || !this.queue.length) return;
      this.busy = true;
      const job = this.queue.shift();
      const coords = job.pts.map(p => p.lon.toFixed(5) + ',' + p.lat.toFixed(5)).join(';');
      const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=simplified&geometries=geojson`;
      const done = () => { this.queued.delete(job.key); setTimeout(() => { this.busy = false; this.pump(); }, 1100); };
      fetch(url).then(r => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))).then(j => {
        const r = j && j.routes && j.routes[0];
        if (!r) throw new Error('sin ruta');
        const line = r.geometry.coordinates.map(c => [+c[1].toFixed(4), +c[0].toFixed(4)]);
        const legs = (r.legs || []).map(l => ({ km: l.distance / 1000, h: l.duration / 3600 }));
        cache.set(job.key, { line, km: Math.round(r.distance / 1000), legs });
        this.km[job.id] = Math.round(r.distance / 1000);
        if (this.handlers.onRoute) this.handlers.onRoute();
      }).catch(() => { this.failed.add(job.key); if (this.handlers.onRoute) this.handlers.onRoute(); }).finally(done);
    },

    invalidate() { if (this.map) setTimeout(() => this.map.invalidateSize(), 60); }
  };

  g.MapView = MapView;
})(window);
