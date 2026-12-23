#!/usr/bin/env node
/* =========================================================================
   Validador de datos de la guía (sin dependencias):
     node tools/validar-datos.js
   Comprueba IDs únicos, coordenadas, URLs HTTPS, campos obligatorios,
   referencias de la ruta, búsqueda por alias y ausencia de calculadoras.
   Sale con código 1 si hay errores.
   ========================================================================= */
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
['js/data/viaje.js', 'js/data/lugares.js', 'js/data/alojamientos.js', 'js/data/ruta.js', 'js/data/recursos.js', 'js/search.js']
  .forEach(f => require(path.join(ROOT, f)));
const { REGIONS, KINDS, PRIORITIES, SEASONS, PLACES, BASES, STAYS, ROUTE, CARS, APPS, SAFETY_LINKS, Search } = globalThis;

const errors = [], warnings = [];
const err = m => errors.push(m), warn = m => warnings.push(m);
const isHttps = u => typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u);
const inIceland = (lat, lon) => lat > 63 && lat < 67 && lon > -25 && lon < -13;

/* IDs únicos */
const ids = new Map();
[['lugar', PLACES], ['base', BASES], ['alojamiento', STAYS], ['etapa', ROUTE.stages]].forEach(([t, arr]) => arr.forEach(x => {
  if (!x.id) err(`${t} sin id: ${x.name || x.title}`);
  else if (ids.has(x.id)) err(`id duplicado: ${x.id} (${ids.get(x.id)} y ${t})`);
  else ids.set(x.id, t);
}));

/* Lugares */
PLACES.forEach(p => {
  const at = `lugar ${p.id}`;
  ['name', 'kind', 'region', 'priority', 'season', 'teaser', 'nav'].forEach(k => { if (!p[k]) err(`${at}: falta ${k}`); });
  if (!KINDS[p.kind]) err(`${at}: tipo desconocido ${p.kind}`);
  if (!REGIONS[p.region]) err(`${at}: zona desconocida ${p.region}`);
  if (!PRIORITIES[p.priority]) err(`${at}: prioridad desconocida ${p.priority}`);
  if (!SEASONS[p.season]) err(`${at}: temporada desconocida ${p.season}`);
  if (typeof p.lat !== 'number' || typeof p.lon !== 'number' || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) err(`${at}: coordenadas no válidas`);
  else if (!inIceland(p.lat, p.lon)) err(`${at}: coordenadas fuera de Islandia`);
  if (!p.sources || !p.sources.length) err(`${at}: sin fuente`);
  (p.sources || []).forEach(s => { if (!isHttps(s.url)) err(`${at}: fuente no HTTPS ${s.url}`); if (!s.checked) err(`${at}: fuente sin fecha`); });
  Object.values(p.links || {}).forEach(l => { if (!isHttps(l.url)) err(`${at}: enlace no HTTPS ${l.url}`); });
  if (p.kind === 'aurora' && !p.aurora && p.season !== 'guided') err(`${at}: ficha de aurora sin bloque «aurora»`);
  if (p.visitMinutes === 0) err(`${at}: visitMinutes = 0 (usar null si no se sabe)`);
  if ('wy' in p || 'p' in p || 'r' in p) err(`${at}: quedan campos de la versión anterior (wy/p/r)`);
});

/* Bases y alojamientos */
BASES.forEach(b => { if (!inIceland(b.lat, b.lon)) err(`base ${b.id}: coordenadas`); if (!b.nav) err(`base ${b.id}: falta nav`); });
const baseIds = new Set(BASES.map(b => b.id));
STAYS.forEach(s => {
  const at = `alojamiento ${s.id}`;
  if (!baseIds.has(s.base)) err(`${at}: base inexistente ${s.base}`);
  if (!inIceland(s.lat, s.lon)) err(`${at}: coordenadas`);
  if (s.officialUrl !== null && !isHttps(s.officialUrl)) err(`${at}: web oficial no HTTPS`);
  if (!s.officialUrl) warn(`${at}: sin web oficial verificada (solo búsqueda)`);
  if ('p' in s || 'price' in s) err(`${at}: no debe haber precio calculado`);
  if (!s.verifiedAt) err(`${at}: sin fecha de verificación`);
});
BASES.forEach(b => {
  const n = STAYS.filter(s => s.base === b.id).length;
  if (n < 2) warn(`base ${b.id}: solo ${n} candidato(s)`);
});

/* Ruta */
const placeIds = new Set(PLACES.map(p => p.id));
ROUTE.stages.forEach(st => {
  st.main.concat(st.extra).forEach(id => { if (!placeIds.has(id)) err(`etapa ${st.id}: lugar inexistente ${id}`); });
  if (st.base && !baseIds.has(st.base)) err(`etapa ${st.id}: base inexistente ${st.base}`);
  if (st.from && !baseIds.has(st.from)) err(`etapa ${st.id}: origen inexistente ${st.from}`);
  if (st.main.length > 4) warn(`etapa ${st.id}: más de 4 lugares prioritarios`);
});
const nights = ROUTE.stages.filter(s => s.base).length;
if (nights !== 7) err(`la ruta debe tener 7 noches (tiene ${nights})`);
PLACES.filter(p => p.priority === 'must' && p.scope !== 'out' && p.kind !== 'servicio').forEach(p => {
  if (!ROUTE.stages.some(st => st.main.includes(p.id) || st.extra.includes(p.id))) warn(`imprescindible fuera de la ruta: ${p.id}`);
});

/* Directorios */
CARS.providers.forEach(c => { if (!isHttps(c.url)) err(`coche ${c.name}: URL`); });
APPS.forEach(g => g.items.forEach(a => a.links.forEach(([, u]) => { if (!isHttps(u)) err(`app ${a.name}: URL ${u}`); })));
SAFETY_LINKS.forEach(l => { if (!isHttps(l.url)) err(`seguridad ${l.label}: URL`); });

/* Búsqueda por alias (matriz de pruebas de la especificación) */
const expectSearch = [['avión', 'avion_dc3'], ['avion abandonado', 'avion_dc3'], ['Diamond Beach', 'diamond_beach'], ['playa de los diamantes', 'diamond_beach'],
  ['Fellsfjara', 'diamond_beach'], ['frailecillos', 'frailecillos'], ['puffins', 'frailecillos'], ['pingüinos', 'frailecillos'],
  ['Thingvellir', 'thingvellir'], ['Þingvellir', 'thingvellir'], ['auroras', 'aurora_vik'], ['Jökulsárlón', 'jokulsarlon']];
expectSearch.forEach(([q, id]) => { if (!Search.matches(PLACES.find(p => p.id === id), q)) err(`búsqueda «${q}» no encuentra ${id}`); });

/* Nada de calculadoras ni textos prohibidos en la interfaz */
const ui = ['js/app.js', 'index.html', 'js/map.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
const data = ['js/data/lugares.js', 'js/data/alojamientos.js', 'js/data/ruta.js', 'js/data/recursos.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
[/fuelPrice|pricePerDay|consumption|perPerson\b/, /Google Flights|skyscanner/i].forEach(re => { if (re.test(ui)) err(`la interfaz contiene ${re}`); });
['Acceso fácil', 'Auroras aseguradas', 'Precio real', 'Optimizado al milímetro', 'Mejor hotel', '100 % garantizado'].forEach(t => {
  if ((ui + data).includes(t)) err(`texto a evitar presente: «${t}»`);
});
if (/http:\/\//.test(data.replace(/https:\/\//g, ''))) err('hay URLs http:// en los datos');

console.log(`Lugares: ${PLACES.length} · Bases: ${BASES.length} · Alojamientos: ${STAYS.length} · Etapas: ${ROUTE.stages.length} · Proveedores: ${CARS.providers.length} · Apps: ${APPS.reduce((s, g) => s + g.items.length, 0)}`);
warnings.forEach(w => console.log('AVISO  ' + w));
errors.forEach(e => console.log('ERROR  ' + e));
console.log(errors.length ? `\n${errors.length} error(es).` : '\nValidación correcta (0 errores).');
process.exit(errors.length ? 1 : 0);
