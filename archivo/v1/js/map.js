/* =========================================================================
   Mapa (Leaflet): rutas por día, actividades, alojamientos y catálogo
   Rutas reales por carretera con OSRM (servidor público, sin clave).
   Si no hay conexión con OSRM se dibuja la ruta aproximada (discontinua).
   ========================================================================= */
(function (g) {
  'use strict';
  const U = g.U, P = g.Planner;

  const DAY_COLORS = ['#e03131', '#f08c00', '#2f9e44', '#1971c2', '#9c36b5', '#0c8599', '#d6336c',
    '#5c940d', '#e8590c', '#3b5bdb', '#a61e4d', '#087f5b', '#862e9c', '#c92a2a'];
  const dayColor = i => DAY_COLORS[i % DAY_COLORS.length];

  const geoCache = {
    data: null,
    load() { if (!this.data) this.data = U.load('islandia.routegeo', {}); return this.data; },
    get(k) { return this.load()[k]; },
    set(k, v) {
      const d = this.load(); d[k] = v;
      const keys = Object.keys(d);
      if (keys.length > 200) keys.slice(0, keys.length - 200).forEach(x => delete d[x]);
      if (!U.save('islandia.routegeo', d)) { // si no cabe, vaciar caché vieja
        keys.slice(0, Math.floor(keys.length / 2)).forEach(x => delete d[x]);
        U.save('islandia.routegeo', d);
      }
    }
  };

  const MapView = {
    map: null, layers: {}, markers: {}, createMode: false,
    onCreatePoint: null, onRouteLoaded: null, helpers: null,
    queue: [], queued: new Set(), failed: new Set(), busy: false,

    init(el, helpers) {
      this.helpers = helpers;
      // Que los popups no queden tapados por la barra de herramientas del mapa
      L.Popup.prototype.options.autoPanPaddingTopLeft = L.point(60, 80);
      L.Popup.prototype.options.autoPanPaddingBottomRight = L.point(20, 20);
      this.map = L.map(el, { zoomControl: true, worldCopyJump: false }).setView([64.55, -19.2], 7);
      // Mapas base de Esri: funcionan abriendo la página como archivo local (file://),
      // a diferencia de los servidores de OpenStreetMap, que bloquean peticiones sin "Referer".
      const esri = (service, attribution, maxZoom) => L.tileLayer(
        `https://server.arcgisonline.com/ArcGIS/rest/services/${service}/MapServer/tile/{z}/{y}/{x}`,
        { attribution, maxZoom: maxZoom || 18 });
      const street = esri('World_Street_Map', 'Mapa &copy; Esri, HERE, Garmin, OpenStreetMap');
      const topo = esri('World_Topo_Map', 'Mapa &copy; Esri, HERE, Garmin, OpenStreetMap');
      const sat = esri('World_Imagery', 'Imágenes &copy; Esri, Maxar, Earthstar Geographics');
      street.addTo(this.map);
      L.control.layers({ 'Mapa de carreteras': street, 'Relieve': topo, 'Satélite': sat }, null, { position: 'topright' }).addTo(this.map);
      L.control.scale({ imperial: false }).addTo(this.map);
      this.layers.catalog = L.layerGroup().addTo(this.map);
      this.layers.lodgingCat = L.layerGroup().addTo(this.map);
      this.layers.routes = L.layerGroup().addTo(this.map);
      this.layers.plan = L.layerGroup().addTo(this.map);
      this.map.on('click', e => {
        if (this.createMode && this.onCreatePoint) this.onCreatePoint(e.latlng);
      });
      this.map.on('popupopen', e => { if (this.helpers.onPopupOpen) this.helpers.onPopupOpen(e.popup); });
    },

    setCreateMode(on) {
      this.createMode = on;
      this.map.getContainer().classList.toggle('create-mode', on);
    },

    icon(html, cls, size) {
      const s = size || 28;
      return L.divIcon({ html, className: 'mk ' + (cls || ''), iconSize: [s, s], iconAnchor: [s / 2, s / 2], popupAnchor: [0, -s / 2] });
    },

    /* Dibuja todo. state: { sel, showCatalog, showLodging, catalogIds } */
    render(plan, state) {
      const H = this.helpers;
      Object.values(this.layers).forEach(l => l.clearLayers());
      this.markers = {};
      if (!plan) return;
      const sel = state.sel;
      const dim = i => sel != null && sel !== i;

      // Catálogo (actividades disponibles que no están en el plan)
      if (state.showCatalog) {
        (state.catalogIds || []).forEach(id => {
          const a = P.act(id); if (!a) return;
          const cat = (g.CATEGORIES[a.cat] || g.CATEGORIES.propia);
          const m = L.marker([a.lat, a.lon], { icon: this.icon(`<span>${cat.icon}</span>`, 'cat' + (a.custom ? ' custom' : ''), 24), zIndexOffset: -500 })
            .bindPopup(() => H.popupActivity(a.id), { maxWidth: 320, minWidth: 260 })
            .bindTooltip(a.n, { direction: 'top', offset: [0, -10] });
          m.addTo(this.layers.catalog);
          this.markers['a:' + a.id] = m;
        });
      }
      // Alojamientos del catálogo
      if (state.showLodging) {
        const used = new Set(plan.days.map(d => d.lodging).filter(Boolean));
        P.allLodging().forEach(l => {
          if (used.has(l.id)) return;
          const m = L.marker([l.lat, l.lon], { icon: this.icon('<span>🛏️</span>', 'lodge-cat', 22), zIndexOffset: -600 })
            .bindPopup(() => H.popupLodging(l.id), { maxWidth: 300 })
            .bindTooltip(l.n, { direction: 'top', offset: [0, -10] });
          m.addTo(this.layers.lodgingCat);
          this.markers['l:' + l.id] = m;
        });
      }

      // Inicio / final del viaje
      const start = P.locOf(plan.start), end = P.locOf(plan.end);
      const same = start.id === end.id;
      L.marker([start.lat, start.lon], { icon: this.icon('<span>✈️</span>', 'endpoint', 34), zIndexOffset: 900 })
        .bindPopup(`<div class="pop"><h4>✈️ ${U.esc(start.n)}</h4><p>${same ? 'Inicio y final del viaje' : 'Inicio del viaje'} · llegada ${U.esc(plan.arrivalTime)}</p><p>🚗 Recogida del coche${same ? ' y devolución' : ''}</p></div>`)
        .bindTooltip(same ? 'Inicio / final y coche' : 'Inicio y recogida del coche', { direction: 'top', offset: [0, -14] })
        .addTo(this.layers.plan);
      if (!same) {
        L.marker([end.lat, end.lon], { icon: this.icon('<span>🏁</span>', 'endpoint', 34), zIndexOffset: 900 })
          .bindPopup(`<div class="pop"><h4>🏁 ${U.esc(end.n)}</h4><p>Final del viaje · salida ${U.esc(plan.departureTime)}</p><p>🚗 Devolución del coche</p></div>`)
          .bindTooltip('Final y devolución del coche', { direction: 'top', offset: [0, -14] })
          .addTo(this.layers.plan);
      }

      // Días: rutas, actividades y alojamiento
      const lodgingDays = {};
      plan.days.forEach((d, i) => {
        const c = dayColor(i);
        const op = dim(i) ? 0.18 : 1;
        // paradas
        let n = 0;
        d.items.forEach(id => {
          const a = P.act(id); if (!a) return;
          const label = a.night ? '🌙' : (++n);
          const m = L.marker([a.lat, a.lon], {
            icon: this.icon(`<span style="background:${c}">${label}</span>`, 'stop' + (a.night ? ' night' : ''), 28),
            opacity: op, zIndexOffset: dim(i) ? 0 : 500
          })
            .bindPopup(() => H.popupActivity(a.id), { maxWidth: 320, minWidth: 260 })
            .bindTooltip(`Día ${i + 1} · ${a.n}`, { direction: 'top', offset: [0, -12] });
          m.addTo(this.layers.plan);
          this.markers['a:' + a.id] = m;
        });
        if (d.lodging && i < plan.days.length - 1) (lodgingDays[d.lodging] = lodgingDays[d.lodging] || []).push(i);
      });
      Object.entries(lodgingDays).forEach(([lid, nights]) => {
        const l = P.lodg(lid); if (!l) return;
        const c = dayColor(nights[0]);
        const op = sel != null && !nights.includes(sel) ? 0.25 : 1;
        const label = nights.map(x => x + 1).join(',');
        const m = L.marker([l.lat, l.lon], { icon: this.icon(`<span style="border-color:${c}">🛏️<em style="background:${c}">${label}</em></span>`, 'lodge', 32), opacity: op, zIndexOffset: 700 })
          .bindPopup(() => H.popupLodging(l.id), { maxWidth: 300 })
          .bindTooltip(`Noche ${label}: ${l.n}`, { direction: 'top', offset: [0, -14] });
        m.addTo(this.layers.plan);
        this.markers['l:' + l.id] = m;
      });
      this.drawAllRoutes(plan, sel);
    },

    /* Solo las rutas (al llegar una ruta real no se cierran los popups abiertos) */
    drawAllRoutes(plan, sel) {
      this.layers.routes.clearLayers();
      if (!plan) return;
      plan.days.forEach((d, i) => {
        const st = P.dayStats(plan, i);
        if (st.pts.length > 1) this.drawRoute(st.pts, dayColor(i), sel != null && sel !== i ? 0.18 : 1, i);
      });
      this.pump();
    },

    drawRoute(pts, color, opacity, dayIdx) {
      const key = P.routeKey(pts);
      const geo = geoCache.get(key);
      if (geo) {
        L.polyline(geo, { color, weight: 5, opacity: 0.85 * opacity }).addTo(this.layers.routes)
          .bindTooltip(`Día ${dayIdx + 1}`, { sticky: true });
        return;
      }
      // Aproximación con la red de carreteras mientras llega la ruta real
      const approx = [];
      for (let k = 1; k < pts.length; k++) {
        const seg = U.Road.path(pts[k - 1], pts[k]);
        seg.forEach((p, j) => { if (k > 1 && j === 0) return; approx.push([p.lat, p.lon]); });
      }
      L.polyline(approx, { color, weight: 4, opacity: 0.7 * opacity, dashArray: '6 8' }).addTo(this.layers.routes)
        .bindTooltip(`Día ${dayIdx + 1} (ruta aproximada)`, { sticky: true });
      if (!this.failed.has(key) && !this.queued.has(key)) { this.queued.add(key); this.queue.push(pts); }
    },

    /* Cola de peticiones a OSRM (1 por segundo, como pide el servidor público) */
    pump() {
      if (this.busy || !this.queue.length) return;
      this.busy = true;
      const pts = this.queue.shift();
      const key = P.routeKey(pts);
      const coords = pts.map(p => p.lon.toFixed(5) + ',' + p.lat.toFixed(5)).join(';');
      const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=simplified&geometries=geojson`;
      const done = () => { this.queued.delete(key); setTimeout(() => { this.busy = false; this.pump(); }, 1100); };
      fetch(url).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(j => {
        const r = j && j.routes && j.routes[0];
        if (!r) throw new Error('sin ruta');
        const line = r.geometry.coordinates.map(c => [+c[1].toFixed(4), +c[0].toFixed(4)]);
        geoCache.set(key, line);
        P.routeCache.set(key, { km: r.distance / 1000, h: r.duration / 3600 });
        if (this.onRouteLoaded) this.onRouteLoaded();
      }).catch(() => { this.failed.add(key); }).finally(done);
    },

    openPopup(kind, id, lat, lon) {
      const m = this.markers[kind + ':' + id];
      if (m) {
        this.map.setView(m.getLatLng(), Math.max(this.map.getZoom(), 9), { animate: true });
        setTimeout(() => m.openPopup(), 250);
        return;
      }
      if (lat != null) {
        const html = kind === 'a' ? this.helpers.popupActivity(id) : this.helpers.popupLodging(id);
        this.map.setView([lat, lon], Math.max(this.map.getZoom(), 9));
        L.popup({ maxWidth: 320, minWidth: 260 }).setLatLng([lat, lon]).setContent(html).openOn(this.map);
      }
    },

    fitPlan(plan, dayIdx) {
      if (!plan) return;
      const pts = [];
      const add = p => p && pts.push([p.lat, p.lon]);
      if (dayIdx != null) {
        const st = P.dayStats(plan, dayIdx);
        st.pts.forEach(add); st.nights.forEach(add);
      } else {
        add(P.locOf(plan.start)); add(P.locOf(plan.end));
        plan.days.forEach(d => { d.items.forEach(id => add(P.act(id))); if (d.lodging) add(P.lodg(d.lodging)); });
      }
      if (pts.length === 1) this.map.setView(pts[0], 9);
      else if (pts.length) this.map.fitBounds(pts, { padding: [40, 40], maxZoom: 11 });
    },

    invalidate() { if (this.map) setTimeout(() => this.map.invalidateSize(), 50); }
  };

  g.MapView = MapView;
  g.dayColor = dayColor;
})(window);
