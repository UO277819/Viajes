/* =========================================================================
   Fotos de las actividades desde Wikimedia Commons (licencias libres)
   - Primero busca fotos geolocalizadas cerca del punto de la actividad.
   - Si hay pocas, busca por el nombre del lugar.
   - No necesita clave; funciona abriendo la página como archivo local.
   ========================================================================= */
(function (g) {
  'use strict';
  const U = g.U;
  const API = 'https://commons.wikimedia.org/w/api.php';
  const KEY = 'islandia2.fotos';
  const TTL = 30 * 24 * 3600 * 1000; // 30 días
  const MAX_ITEMS = 24;

  /* Búsquedas por texto para actividades cuyo punto en el mapa es el de salida
     del tour (o donde las fotos cercanas no muestran la experiencia) */
  const QUERY = {
    crystal_icecave: 'Vatnajökull ice cave',
    katla_icecave: 'Katla ice cave',
    solheimajokull_hike: 'Sólheimajökull glacier',
    skaftafell_hike: 'Falljökull glacier hike',
    snowmobile: 'Langjökull snowmobile',
    silfra: 'Silfra snorkeling',
    ballenas_rvk: 'Humpback whale Iceland',
    husavik: 'Whale watching Húsavík',
    caballos: 'Icelandic horse',
    aurora_tour_rvk: 'Aurora borealis Iceland',
    into_glacier: 'Into the Glacier Langjökull tunnel',
    landmannalaugar_jeep: 'Landmannalaugar winter',
    thorsmork_jeep: 'Þórsmörk',
    ingolfshofdi: 'Ingólfshöfði puffin',
    vestmannaeyjar: 'Heimaey Vestmannaeyjar',
    raufarholshellir: 'Raufarhólshellir',
    vatnshellir: 'Vatnshellir',
    reykjavik_centro: 'Hallgrímskirkja Reykjavík',
    perlan: 'Perlan Reykjavík',
    sky_lagoon: 'Sky Lagoon Kópavogur',
    fridheimar: 'Friðheimar',
    eldhraun: 'Eldhraun moss lava',
    avion_dc3: 'Sólheimasandur plane wreck'
  };
  /* Categorías en las que las fotos cercanas suelen ser buenas en un radio mayor */
  const WIDE = new Set(['pueblo', 'senderismo', 'glaciar', 'naturaleza', 'mirador', 'playa', 'paisaje', 'cascada']);
  const BAD_TITLE = /\b(map|karte|kort|mapa|diagram|logo|coat of arms|plan|sign|skilti|schild)\b/i;

  /* ---------- Caché ---------- */
  const mem = new Map();
  let disk = null;
  const loadDisk = () => { if (!disk) disk = U.load(KEY, {}) || {}; return disk; };
  function cacheGet(k) {
    if (mem.has(k)) return mem.get(k);
    const d = loadDisk()[k];
    if (d && Date.now() - d.t < TTL) { mem.set(k, d.items); return d.items; }
    return null;
  }
  function cacheSet(k, items) {
    mem.set(k, items);
    const d = loadDisk();
    d[k] = { t: Date.now(), items };
    const keys = Object.keys(d);
    if (keys.length > 120) keys.sort((a, b) => d[a].t - d[b].t).slice(0, keys.length - 120).forEach(x => delete d[x]);
    if (!U.save(KEY, d)) { disk = {}; U.save(KEY, {}); }
  }

  /* ---------- Consultas ---------- */
  function query(params) {
    const u = new URL(API);
    Object.entries(Object.assign({
      action: 'query', format: 'json', formatversion: '2', origin: '*',
      prop: 'imageinfo|coordinates', iiprop: 'url|mime|size|extmetadata', iiurlwidth: '1280',
      iiextmetadatafilter: 'Artist|LicenseShortName|ImageDescription'
    }, params)).forEach(([k, v]) => u.searchParams.set(k, v));
    return fetch(u.toString()).then(r => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))));
  }
  const textOf = html => {
    if (!html) return '';
    const div = document.createElement('div');
    div.innerHTML = String(html);
    div.querySelectorAll('div, table, style, script, sup').forEach(x => x.remove());
    return div.textContent.replace(/\s+/g, ' ').trim();
  };
  const cleanTitle = t => String(t || '').replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ').trim();
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[ðþæ]/g, c => ({ ð: 'd', þ: 'th', æ: 'ae' }[c]));

  function parse(json, origin) {
    const pages = (json && json.query && json.query.pages) || [];
    return pages.map(p => {
      const ii = p.imageinfo && p.imageinfo[0];
      if (!ii || !/^image\/(jpeg|png|webp)$/.test(ii.mime)) return null;
      if ((ii.width || 0) < 640 || BAD_TITLE.test(p.title)) return null;
      const md = ii.extmetadata || {};
      const big = ii.thumburl || ii.url;
      const small = big.includes('/1280px-') ? big.replace('/1280px-', '/330px-') : big;
      const c = p.coordinates && p.coordinates[0];
      return {
        title: cleanTitle(p.title),
        big, small,
        page: ii.descriptionurl,
        author: textOf(md.Artist && md.Artist.value).slice(0, 70),
        license: textOf(md.LicenseShortName && md.LicenseShortName.value),
        desc: textOf(md.ImageDescription && md.ImageDescription.value).slice(0, 220),
        w: ii.width, h: ii.height,
        dist: c && origin ? U.haversine(origin, { lat: c.lat, lon: c.lon }) : null
      };
    }).filter(Boolean);
  }
  const geo = (a, radius) => query({
    generator: 'geosearch', ggscoord: `${a.lat}|${a.lon}`, ggsradius: String(Math.min(10000, Math.round(radius))),
    ggslimit: '40', ggsnamespace: '6'
  }).then(j => parse(j, a));
  const text = term => query({
    generator: 'search', gsrsearch: `${term} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '24'
  }).then(j => parse(j, null));

  /* Ordena: primero las que mencionan el lugar en el título, luego por distancia */
  function rank(items, a) {
    const term = norm(a.w || a.n);
    const words = term.split(/[^a-z0-9]+/).filter(w => w.length >= 5);
    const score = it => {
      const t = norm(it.title + ' ' + it.desc);
      const hit = (term && t.includes(term)) || words.some(w => t.includes(w));
      return (hit ? 0 : 1000) + (it.dist != null ? it.dist * 10 : 500);
    };
    return items.slice().sort((x, y) => score(x) - score(y));
  }
  function merge(...lists) {
    const seen = new Set(), out = [];
    lists.flat().forEach(it => { if (!seen.has(it.title)) { seen.add(it.title); out.push(it); } });
    return out;
  }

  const pending = new Map();
  const keyOf = a => `${a.id}@${a.lat.toFixed(3)},${a.lon.toFixed(3)}`;
  /* Fotos ya descargadas (sin esperar), o null */
  const peek = a => (a ? cacheGet(keyOf(a)) : null);
  /* Devuelve una promesa con hasta 24 fotos para la actividad */
  function find(a) {
    if (!a) return Promise.resolve([]);
    const key = keyOf(a);
    const c = cacheGet(key);
    if (c) return Promise.resolve(c);
    if (pending.has(key)) return pending.get(key);
    const term = QUERY[a.id] || (a.night ? `aurora borealis ${a.w || ''}`.trim() : null);
    const radius = a.night ? 3000 : WIDE.has(a.cat) ? 2500 : 1200;
    const job = (async () => {
      let items = [], failed = false;
      const safe = p => p.catch(() => { failed = true; return []; });
      if (term) items = await safe(text(term));
      if (items.length < 8) {
        let near = await safe(geo(a, radius));
        if (near.length < 6) near = merge(near, await safe(geo(a, radius * 4)));
        items = merge(items, rank(near, a));
      }
      if (items.length < 4 && !a.custom && !term) {
        items = merge(items, await safe(text(`${a.w || a.n} Iceland`)));
      }
      items = items.slice(0, MAX_ITEMS);
      if (!items.length && failed) throw new Error('Sin conexión con Wikimedia Commons');
      cacheSet(key, items);
      return items;
    })();
    pending.set(key, job);
    job.then(() => pending.delete(key), () => pending.delete(key)); // sin promesas rechazadas sin manejar
    return job;
  }

  function searchUrl(a) {
    const term = QUERY[a.id] || (a.custom ? `${a.n}` : `${a.w || a.n} Iceland`);
    return `https://commons.wikimedia.org/w/index.php?search=${encodeURIComponent(term)}&title=Special:MediaSearch&type=image`;
  }

  g.Photos = { find, peek, searchUrl };
})(window);
