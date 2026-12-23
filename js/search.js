/* Búsqueda por nombre en español, islandés y alias (sin tildes ni letras islandesas) */
(function (g) {
  'use strict';
  const norm = s => String(s || '').toLowerCase()
    .replace(/þ/g, 'th').replace(/ð/g, 'd').replace(/æ/g, 'ae')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();

  function haystack(p) {
    const kinds = g.KINDS || {}, regions = g.REGIONS || {};
    return norm([p.name, p.localName, (p.aliases || []).join(' '), (kinds[p.kind] || {}).label, regions[p.region]].join(' '));
  }
  /* Todas las palabras de la consulta deben aparecer (AND) */
  function matches(p, q) {
    const tokens = norm(q).split(' ').filter(Boolean);
    if (!tokens.length) return true;
    const h = ` ${haystack(p)} `;
    return tokens.every(t => h.includes(t));
  }
  g.Search = { norm, haystack, matches };
})(typeof window !== 'undefined' ? window : globalThis);
