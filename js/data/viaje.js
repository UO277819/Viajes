/* =========================================================================
   Configuración del viaje y vocabulario común de la guía.
   Si el grupo cambia las fechas, basta con editar TRIP (no hay asistente).
   ========================================================================= */
(function (g) {
  'use strict';

  g.TRIP = {
    title: 'Islandia · invierno 2027',
    subtitle: 'Ruta de referencia: sur y Círculo Dorado · 4 personas · fechas por confirmar',
    season: 'Febrero–marzo 2027',
    people: 4,
    // Opciones que se han barajado. Ninguna está reservada. `arrival` = día de llegada
    // (noche 0); se usa solo para calcular las horas de luz de cada jornada.
    dateOptions: [
      { label: '6–14 de marzo de 2027 (referencia anterior; llegada de noche y vuelta pasada la medianoche)', short: '6–14 mar', arrival: '2027-03-06' },
      { label: '27 de febrero – 7 de marzo de 2027 (otra ventana barajada)', short: '27 feb – 7 mar', arrival: '2027-02-27' }
    ],
    // Aviso si una jornada supera estas horas de coche (orientativo, no es una norma)
    maxDriveHours: 4,
    contentReviewedAt: '2026-12-23'
  };

  /* Zonas del filtro principal (de oeste a este) */
  g.REGIONS = {
    reykjavik: 'Reikiavik y Reykjanes',
    circulo: 'Círculo Dorado',
    sur: 'Costa sur occidental (Selfoss–Hella–Skógar)',
    vik: 'Vík y alrededores',
    sureste: 'Sureste (Klaustur–Skaftafell–Jökulsárlón)',
    fuera: 'Fuera de la ruta base'
  };

  /* Tipos de lugar: etiqueta, icono (js/icons.js) y color del marcador */
  g.KINDS = {
    cascada: { label: 'Cascadas', one: 'Cascada', icon: 'droplet', color: '#1864ab' },
    glaciar: { label: 'Glaciares y cuevas', one: 'Glaciar / cueva', icon: 'mountain', color: '#0b7285' },
    paisaje: { label: 'Playas, volcanes y paisajes', one: 'Paisaje', icon: 'waves', color: '#495a6b' },
    pueblo: { label: 'Pueblos y cultura', one: 'Pueblo / cultura', icon: 'home', color: '#8a4b20' },
    termal: { label: 'Termas y piscinas', one: 'Baño termal', icon: 'steam', color: '#c2410c' },
    aurora: { label: 'Auroras (zonas aproximadas)', one: 'Zona para intentar ver auroras', icon: 'sparkles', color: '#6741d9' },
    fauna: { label: 'Fauna', one: 'Fauna', icon: 'bird', color: '#5c7c1f' },
    servicio: { label: 'Servicios útiles', one: 'Servicios', icon: 'info', color: '#495057' },
    alojamiento: { label: 'Alojamientos', one: 'Alojamiento', icon: 'bed', color: '#0b4f71' },
    propio: { label: 'Mis puntos', one: 'Punto propio', icon: 'star', color: '#b7791f' }
  };

  g.PRIORITIES = {
    must: { label: 'Imprescindible', rank: 0 },
    recommended: { label: 'Recomendado si hay tiempo', rank: 1 },
    optional: { label: 'Alternativa', rank: 2 }
  };

  /* Clasificación editorial de temporada (no son alertas en tiempo real) */
  g.SEASONS = {
    feasible: { label: 'Visitable si accesos y clima lo permiten', short: 'Viable con condiciones', tone: 'info' },
    caution: { label: 'Precauciones especiales', short: 'Precauciones especiales', tone: 'warn' },
    guided: { label: 'Solo con guía', short: 'Solo con guía', tone: 'guide' },
    unknown: { label: 'Acceso a confirmar', short: 'Acceso a confirmar', tone: 'muted' },
    unavailable: { label: 'No previsto en esta temporada', short: 'Fuera de temporada', tone: 'off' }
  };

  g.SOURCE_TYPES = {
    oficial: 'Fuente oficial',
    regional: 'Turismo oficial',
    operador: 'Empresa / operador',
    wiki: 'Guía colaborativa',
    especificacion: 'Investigación del grupo (pendiente de confirmar)'
  };

  /* Accesos permanentes a las fuentes operativas (nivel A) */
  g.SAFETY_LINKS = [
    { label: 'Carreteras', title: 'Umferðin: estado oficial de carreteras y cierres', url: 'https://umferdin.is/en', icon: 'road' },
    { label: 'Tiempo', title: 'Vedur (IMO): meteorología, viento y alertas', url: 'https://en.vedur.is/', icon: 'cloud' },
    { label: 'Auroras', title: 'Vedur (IMO): nubosidad y actividad auroral', url: 'https://en.vedur.is/weather/forecasts/aurora/', icon: 'sparkles' },
    { label: 'SafeTravel', title: 'SafeTravel / ICE-SAR: alertas y seguridad', url: 'https://safetravel.is/', icon: 'shield' }
  ];
  g.SAFETY_TEXT = 'Consulta carreteras y viento cada día. Un 4x4 no elimina el hielo. Si las condiciones son malas, se cambia el plan; ninguna cascada ni foto justifica arriesgar la seguridad.';
  g.CONDITIONS_TEXT = 'Los accesos dependen del tiempo; consulta las fuentes oficiales el día de la visita.';
})(typeof window !== 'undefined' ? window : globalThis);
