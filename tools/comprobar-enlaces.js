#!/usr/bin/env node
/* =========================================================================
   Comprobador de enlaces (Node 18+, sin dependencias):
     node tools/comprobar-enlaces.js
   Recoge todas las URL de los datos, las abre y anota estado HTTP, destino
   final y título de la página en docs/ENLACES_COMPROBADOS.md.
   - Los enlaces de búsqueda generados (Booking, Google Hotels/Maps) no se abren.
   - Wikimedia se consulta despacio para respetar su límite de peticiones.
   Un 200 OK no demuestra que la página describa el lugar correcto: revisar el título.
   ========================================================================= */
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
['js/data/viaje.js', 'js/data/lugares.js', 'js/data/alojamientos.js', 'js/data/ruta.js', 'js/data/recursos.js'].forEach(f => require(path.join(ROOT, f)));
const { PLACES, STAYS, CARS, APPS, SAFETY_LINKS, COMPARE_PLATFORMS } = globalThis;

const urls = new Map(); // url -> dónde se usa
const add = (u, where) => { if (!u) return; if (!urls.has(u)) urls.set(u, new Set()); urls.get(u).add(where); };
PLACES.forEach(p => { (p.sources || []).forEach(s => add(s.url, p.id)); Object.values(p.links || {}).forEach(l => add(l.url, p.id)); });
STAYS.forEach(s => { add(s.officialUrl, s.id); add(s.roomsUrl, s.id); });
CARS.providers.forEach(c => add(c.url, 'coches'));
add(CARS.kmFee.official.url, 'coches'); add(CARS.kmFee.exampleLink.url, 'coches');
CARS.parking.links.forEach(l => add(l.url, 'coches'));
APPS.forEach(g => g.items.forEach(a => a.links.forEach(([, u]) => add(u, 'apps'))));
SAFETY_LINKS.forEach(l => add(l.url, 'seguridad'));
COMPARE_PLATFORMS.forEach(c => add(c.url, 'alojamientos'));

const SKIP = /booking\.com\/searchresults|google\.com\/travel\/search|google\.com\/maps\/dir/;
const isWiki = u => /wiki(pedia|voyage)\.org/.test(u);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function check(u) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(u, { redirect: 'follow', signal: ctl.signal, headers: { 'User-Agent': UA, 'Accept-Language': 'es,en;q=0.8' } });
    const html = await r.text();
    const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, ''])[1].replace(/\s+/g, ' ').replace(/&amp;/g, '&').trim().slice(0, 80);
    return { status: r.status, final: r.url !== u ? r.url : '', title };
  } catch (e) { return { status: 'ERR', final: '', title: e.name }; } finally { clearTimeout(t); }
}

/* Wikipedia/Wikivoyage: se usa su API REST (identificándose), que es lo que piden para clientes automáticos */
async function checkWiki(u) {
  const m = u.match(/^https:\/\/([^/]+)\/wiki\/(.+)$/);
  if (!m) return check(u);
  const api = `https://${m[1]}/api/rest_v1/page/summary/${encodeURIComponent(decodeURIComponent(m[2]))}`;
  try {
    const r = await fetch(api, { headers: { 'User-Agent': 'IslandiaGuideLinkCheck/1.0 (guia de viaje personal; validacion de enlaces)' } });
    const j = r.ok ? await r.json() : null;
    return { status: r.status, final: '', title: j ? j.titles.normalized + (j.type === 'disambiguation' ? ' (desambiguación)' : '') : '' };
  } catch (e) { return { status: 'ERR', final: '', title: e.name }; }
}

(async () => {
  const list = [...urls.keys()].filter(u => !SKIP.test(u));
  const results = new Map();
  const normal = list.filter(u => !isWiki(u)), wiki = list.filter(isWiki);
  for (let i = 0; i < normal.length; i += 5) {
    const chunk = normal.slice(i, i + 5);
    (await Promise.all(chunk.map(check))).forEach((r, k) => results.set(chunk[k], r));
  }
  for (const u of wiki) { let r = await checkWiki(u); if (r.status === 429) { await sleep(10000); r = await checkWiki(u); } results.set(u, r); await sleep(4000); }

  const today = new Date().toISOString().slice(0, 10);
  const note = r => (r.status >= 200 && r.status < 300 ? 'OK' : r.status === 403 ? 'Bloquea bots (abrir a mano)' : r.status === 429 ? 'Límite de peticiones (reintentar)' : 'REVISAR');
  const rows = list.map(u => { const r = results.get(u); return `| ${note(r)} | ${r.status} | ${u}${r.final ? ` → ${r.final}` : ''} | ${(r.title || '').replace(/\|/g, '/')} | ${[...urls.get(u)].join(', ')} |`; });
  const md = `# Enlaces comprobados\n\nGenerado con \`node tools/comprobar-enlaces.js\` el ${today}. ${list.length} URL comprobadas; los enlaces de búsqueda generados (Booking, Google Hotels, Google Maps) no se abren.\n\nUn **200 OK** solo indica que la página carga: hay que revisar que el título corresponde al lugar o proveedor. Un **403** suele ser una protección anti-bots (Cloudflare): la página funciona en un navegador normal, pero no se ha podido comprobar automáticamente.\n\n| Resultado | HTTP | URL | Título | Usado en |\n|---|---|---|---|---|\n${rows.join('\n')}\n`;
  fs.writeFileSync(path.join(ROOT, 'docs', 'ENLACES_COMPROBADOS.md'), md);
  const bad = list.filter(u => { const s = results.get(u).status; return !(s >= 200 && s < 300) && s !== 403; });
  console.log(`${list.length} URL · ${list.length - bad.length} OK o bloqueadas por anti-bots · ${bad.length} a revisar`);
  bad.forEach(u => console.log('  REVISAR', results.get(u).status, u));
})();
