/* =========================================================================
   Inventario editorial de lugares, zonas de auroras y servicios.
   - Datos ESTABLES (nombre, ubicación aproximada, descripción) separados de
     los CONSEJOS DE INVIERNO (winter/safety). No hay datos operativos en vivo.
   - lat/lon: ubicación aproximada del lugar (WGS84). El botón "Cómo llegar"
     usa `nav`, el nombre del aparcamiento o acceso en Google Maps.
   - visitMinutes: estimación orientativa de la visita a pie (sin coche).
   - sources[].checked: fecha en que se comprobó que el enlace carga y
     corresponde al lugar. Ver docs/FUENTES_Y_VERIFICACIONES.md.
   - Cualquier dato no comprobado se marca como pendiente; nunca 0 / gratis.
   ========================================================================= */
(function (g) {
  'use strict';
  const D = '2026-12-23';
  const src = (label, url, type, note) => ({ label, url, type, checked: D, note: note || '' });
  const link = (label, url) => ({ label, url });
  const WP = t => `https://en.wikipedia.org/wiki/${t}`;

  /* Fuentes reutilizadas */
  const SOUTH_TOP = src('Visit South Iceland – lugares destacados', 'https://www.south.is/en/destinations/popular-tourist-attractions', 'regional');
  const SAFE_WINTER = src('SafeTravel – conducir en invierno', 'https://safetravel.is/driving/winter-driving/', 'oficial');
  const VOLCANO = src('Visit Iceland – información volcánica', 'https://www.visiticeland.com/article/volcano-info/', 'regional', 'Situación cambiante: consultar el día del viaje.');
  const REYKJANES_GEO = src('Visit Iceland – Geoparque de Reykjanes', 'https://www.visiticeland.com/article/reykjanes-geopark/', 'regional');
  const VEDUR_AURORA = link('Nubosidad y auroras (Vedur)', 'https://en.vedur.is/weather/forecasts/aurora/');
  const SKAFTAFELL = link('Parque Nacional de Vatnajökull – Skaftafell', 'https://www.vatnajokulsthjodgardur.is/en/areas/skaftafell');

  const P = o => Object.assign({ scope: 'route', aliases: [], links: {}, sources: [], lastReviewedAt: D }, o);

  g.PLACES = [
    /* ===================== Círculo Dorado ===================== */
    P({
      id: 'thingvellir', name: 'Parque Nacional de Þingvellir', localName: 'Þingvellir',
      aliases: ['thingvellir', 'pingvellir', 'almannagja', 'falla tectonica', 'placas tectonicas', 'althing'],
      kind: 'paisaje', region: 'circulo', priority: 'must', season: 'feasible', visitMinutes: 90,
      lat: 64.2559, lon: -21.1290, nav: 'Þingvellir Visitor Centre Hakið',
      teaser: 'Un valle abierto entre dos placas tectónicas y el lugar donde se reunió el parlamento islandés desde el año 930. Es la mejor introducción a la geología y la historia del país, y se recorre por pasarelas y senderos señalizados.',
      winter: 'Las pasarelas y el cañón de Almannagjá pueden estar helados; calzado con buena suela o microcrampones. Aparcamiento oficial de pago junto al centro de visitantes.',
      safety: 'No salir de los senderos marcados ni acercarse a grietas con nieve que puedan ocultar desniveles.',
      links: { official: link('Web del parque', 'https://www.thingvellir.is/en/'), readMore: link('Wikipedia', WP('Þingvellir')) },
      sources: [src('Parque Nacional de Þingvellir', 'https://www.thingvellir.is/en/', 'oficial')]
    }),
    P({
      id: 'geysir', name: 'Zona geotermal de Geysir y Strokkur', localName: 'Haukadalur – Geysir / Strokkur',
      aliases: ['geysir', 'strokkur', 'geiser', 'geyser', 'haukadalur'],
      kind: 'paisaje', region: 'circulo', priority: 'must', season: 'feasible', visitMinutes: 60,
      lat: 64.3104, lon: -20.3024, nav: 'Geysir Center parking',
      teaser: 'El Gran Geysir dio nombre a todos los géiseres del mundo, aunque hoy casi no erupciona. Su vecino Strokkur sí lo hace con frecuencia, cada pocos minutos, y es el espectáculo que se viene a ver.',
      winter: 'Pasarelas mojadas por el vapor que se congelan con facilidad. El agua y el suelo alrededor de las fuentes están hirviendo.',
      safety: 'Prohibido salir de los caminos delimitados: el terreno geotermal puede estar a más de 100 °C bajo una costra fina.',
      links: { readMore: link('Wikipedia: Strokkur', WP('Strokkur')) },
      sources: [src('Wikipedia – Geysir', WP('Geysir'), 'wiki'), SOUTH_TOP]
    }),
    P({
      id: 'gullfoss', name: 'Cascada Gullfoss', localName: 'Gullfoss',
      aliases: ['gullfoss', 'cascada dorada', 'golden falls'],
      kind: 'cascada', region: 'circulo', priority: 'must', season: 'feasible', visitMinutes: 45,
      lat: 64.3271, lon: -20.1199, nav: 'Gullfoss parking',
      teaser: 'El río Hvítá cae en dos saltos escalonados hacia un cañón profundo. En invierno suele aparecer parcialmente congelada, con un aspecto muy distinto al de las fotos de verano.',
      winter: 'El mirador superior es el acceso habitual. El sendero inferior, el que se acerca al salto, puede estar cerrado por hielo: no darlo por hecho.',
      safety: 'Respeta las cuerdas y cierres; la espuma congelada convierte las escaleras en pistas de hielo.',
      links: { readMore: link('Wikipedia', WP('Gullfoss')) },
      sources: [src('Wikipedia – Gullfoss', WP('Gullfoss'), 'wiki'), SOUTH_TOP]
    }),
    P({
      id: 'kerid', name: 'Cráter Kerið', localName: 'Kerið',
      aliases: ['kerid', 'crater', 'volcan', 'lago del crater'],
      kind: 'paisaje', region: 'circulo', priority: 'recommended', season: 'feasible', visitMinutes: 30,
      lat: 64.0411, lon: -20.8850, nav: 'Kerið crater parking',
      teaser: 'Un cráter volcánico de paredes rojizas con un pequeño lago en el fondo. Es una parada corta que encaja de camino entre el Círculo Dorado y Selfoss.',
      winter: 'El sendero del borde y la bajada al lago pueden resbalar. Se cobra entrada a los propietarios del terreno (importe por confirmar).',
      safety: 'Mantente lejos del borde si hay viento fuerte o hielo.',
      links: { readMore: link('Wikipedia', WP('Kerið')) },
      sources: [src('Wikipedia – Kerið', WP('Kerið'), 'wiki')]
    }),
    P({
      id: 'bruarafoss', name: 'Cascada Brúarárfoss', localName: 'Brúarárfoss',
      aliases: ['bruarafoss', 'cascada azul', 'blue waterfall'],
      kind: 'cascada', region: 'circulo', priority: 'optional', season: 'caution', visitMinutes: 45,
      lat: 64.2643, lon: -20.5157, nav: 'Brúarárfoss parking',
      teaser: 'Agua de un azul muy intenso que se cuela por una grieta del río Brúará. Es fotogénica, pero pequeña: merece la pena solo si el día va holgado.',
      winter: 'Camino corto desde un aparcamiento de pago, con tramos que suelen helarse. Elige como mucho una o dos paradas secundarias del Círculo Dorado.',
      safety: 'La orilla del río y el puente pueden estar helados; no te acerques al borde para la foto.',
      links: {},
      sources: [src('Visit South Iceland – lugares destacados', 'https://www.south.is/en/destinations/popular-tourist-attractions', 'regional', 'Ficha concreta pendiente de enlazar.')]
    }),
    P({
      id: 'secret_lagoon', name: 'Secret Lagoon (Gamla Laugin), Flúðir', localName: 'Gamla Laugin',
      aliases: ['secret lagoon', 'gamla laugin', 'fludir', 'piscina natural', 'bano termal'],
      kind: 'termal', region: 'circulo', priority: 'recommended', season: 'feasible', visitMinutes: 90,
      lat: 64.1376, lon: -20.3093, nav: 'Secret Lagoon Flúðir',
      teaser: 'Una piscina termal al aire libre, de las más antiguas del país, con un pequeño géiser al lado. Más sencilla y normalmente más asequible que los grandes balnearios.',
      winter: 'Buen plan para el final del día o con mal tiempo. Horarios y precio en su web; conviene reservar.',
      safety: 'Hidrátate y no conduzcas justo después si estás mareado por el calor.',
      links: { official: link('Web oficial', 'https://secretlagoon.is/') },
      sources: [src('Secret Lagoon', 'https://secretlagoon.is/', 'operador')]
    }),
    P({
      id: 'fontana', name: 'Laugarvatn Fontana', localName: 'Laugarvatn Fontana',
      aliases: ['fontana', 'laugarvatn', 'sauna', 'bano termal'],
      kind: 'termal', region: 'circulo', priority: 'optional', season: 'feasible', visitMinutes: 90,
      lat: 64.2153, lon: -20.7310, nav: 'Laugarvatn Fontana',
      teaser: 'Baños y saunas de vapor natural junto al lago Laugarvatn, en mitad del Círculo Dorado. Alternativa a Secret Lagoon si encaja mejor en el recorrido.',
      winter: 'Horarios y reserva en su web.',
      safety: '',
      links: { official: link('Web oficial', 'https://fontana.is/') },
      sources: [src('Laugarvatn Fontana', 'https://fontana.is/', 'operador')]
    }),
    P({
      id: 'reykjadalur', name: 'Valle termal de Reykjadalur', localName: 'Reykjadalur',
      aliases: ['reykjadalur', 'rio termal', 'hveragerdi', 'hot river'],
      kind: 'termal', region: 'circulo', priority: 'optional', season: 'caution', visitMinutes: 210,
      lat: 64.0225, lon: -21.2117, nav: 'Reykjadalur parking Hveragerði',
      teaser: 'Una caminata por un valle con fumarolas hasta un río de agua caliente donde la gente se baña. Muy popular en verano.',
      winter: 'En febrero-marzo el sendero suele tener nieve, barro helado y tramos en pendiente: solo con microcrampones, buena luz y tiempo estable. No es una visita prioritaria para esta ruta.',
      safety: 'Comprueba el estado del sendero antes de salir y vuelve con margen de luz.',
      links: {},
      sources: [SAFE_WINTER]
    }),

    /* ===================== Costa sur occidental ===================== */
    P({
      id: 'urridafoss', name: 'Cascada Urriðafoss', localName: 'Urriðafoss',
      aliases: ['urridafoss'],
      kind: 'cascada', region: 'sur', priority: 'optional', season: 'feasible', visitMinutes: 20,
      lat: 63.9251, lon: -20.6747, nav: 'Urriðafoss',
      teaser: 'Una cascada ancha y caudalosa a pocos minutos de la carretera 1, cerca de Selfoss. Parada breve para estirar las piernas.',
      winter: 'Desvío corto por una pista de grava que puede estar helada.',
      safety: '',
      links: {},
      sources: [SOUTH_TOP]
    }),
    P({
      id: 'seljalandsfoss', name: 'Cascada Seljalandsfoss', localName: 'Seljalandsfoss',
      aliases: ['seljalandsfoss', 'cascada por detras'],
      kind: 'cascada', region: 'sur', priority: 'must', season: 'feasible', visitMinutes: 45,
      lat: 63.6156, lon: -19.9886, nav: 'Seljalandsfoss parking',
      teaser: 'Una cortina de agua de unos 60 metros que cae desde un antiguo acantilado marino. Es de las cascadas más conocidas del país y está junto a la carretera.',
      winter: 'El sendero que pasa por detrás de la cascada suele cerrarse en invierno por hielo: no lo prometas. Aparcamiento de pago.',
      safety: 'El suelo alrededor queda cubierto de hielo por la espuma; mira dónde pisas.',
      links: { readMore: link('Wikipedia', WP('Seljalandsfoss')) },
      sources: [src('Wikipedia – Seljalandsfoss', WP('Seljalandsfoss'), 'wiki'), SOUTH_TOP]
    }),
    P({
      id: 'gljufrabui', name: 'Cascada Gljúfrabúi', localName: 'Gljúfrabúi',
      aliases: ['gljufrabui', 'cascada escondida', 'cascada en grieta'],
      kind: 'cascada', region: 'sur', priority: 'recommended', season: 'caution', visitMinutes: 30,
      lat: 63.6210, lon: -19.9860, nav: 'Seljalandsfoss parking',
      teaser: 'Una cascada escondida dentro de una grieta estrecha, a unos minutos andando de Seljalandsfoss. Se comparte aparcamiento.',
      winter: 'Para verla de cerca hay que entrar en la grieta pisando piedras del arroyo; con hielo puede no ser seguro. Se puede contemplar desde fuera.',
      safety: 'No entres si las piedras están heladas o el caudal es alto.',
      links: {},
      sources: [SOUTH_TOP]
    }),
    P({
      id: 'skogafoss', name: 'Cascada Skógafoss', localName: 'Skógafoss',
      aliases: ['skogafoss', 'skogar'],
      kind: 'cascada', region: 'sur', priority: 'must', season: 'feasible', visitMinutes: 60,
      lat: 63.5321, lon: -19.5114, nav: 'Skógafoss parking',
      teaser: 'Un salto de unos 60 metros de alto y 25 de ancho al que se llega en pocos pasos desde el aparcamiento. Con sol, es habitual ver un arcoíris en la espuma.',
      winter: 'La escalera al mirador superior (unos 500 escalones) puede estar helada; es opcional.',
      safety: 'Aparca solo en el aparcamiento habilitado.',
      links: { readMore: link('Wikipedia', WP('Skógafoss')) },
      sources: [src('Wikipedia – Skógafoss', WP('Skógafoss'), 'wiki'), SOUTH_TOP]
    }),
    P({
      id: 'kvernufoss', name: 'Cascada Kvernufoss', localName: 'Kvernufoss',
      aliases: ['kvernufoss'],
      kind: 'cascada', region: 'sur', priority: 'recommended', season: 'caution', visitMinutes: 45,
      lat: 63.5280, lon: -19.4834, nav: 'Skógar Museum',
      teaser: 'Una cascada metida en un pequeño cañón, mucho menos concurrida que Skógafoss y muy cerca de ella. Buena opción si queda una hora libre.',
      winter: 'Se camina unos 15–20 minutos desde la zona del museo de Skógar; el camino puede estar embarrado o helado.',
      safety: 'No pases por detrás del salto si el suelo está helado.',
      links: { readMore: link('Wikipedia', WP('Kvernufoss')) },
      sources: [src('Wikipedia – Kvernufoss', WP('Kvernufoss'), 'wiki')]
    }),
    P({
      id: 'skogar_museo', name: 'Museo de Skógar', localName: 'Skógasafn',
      aliases: ['museo', 'skogasafn', 'casas de turba'],
      kind: 'pueblo', region: 'sur', priority: 'optional', season: 'feasible', visitMinutes: 90,
      lat: 63.5260, lon: -19.4930, nav: 'Skógar Museum',
      teaser: 'Museo al aire libre con casas de turba y objetos de la vida rural tradicional. Plan interior útil si el viento no deja estar fuera.',
      winter: 'Horarios y entradas en su web.',
      safety: '',
      links: { official: link('Web oficial', 'https://www.skogasafn.is/') },
      sources: [src('Museo de Skógar', 'https://www.skogasafn.is/', 'operador')]
    }),
    P({
      id: 'lava_centre', name: 'Lava Centre (Hvolsvöllur)', localName: 'LAVA Centre',
      aliases: ['lava centre', 'museo volcanes', 'hvolsvollur'],
      kind: 'pueblo', region: 'sur', priority: 'optional', season: 'feasible', visitMinutes: 90,
      lat: 63.7520, lon: -20.2287, nav: 'LAVA Centre Hvolsvöllur',
      teaser: 'Exposición interactiva sobre volcanes y terremotos. Ayuda a entender los paisajes del sur y es un buen plan B con mal tiempo.',
      winter: 'Horarios y entradas en su web.',
      safety: '',
      links: { official: link('Web oficial', 'https://lavacentre.is/') },
      sources: [src('LAVA Centre', 'https://lavacentre.is/', 'operador')]
    }),
    P({
      id: 'solheimajokull', name: 'Glaciar Sólheimajökull (mirador)', localName: 'Sólheimajökull',
      aliases: ['solheimajokull', 'glaciar', 'lengua glaciar'],
      kind: 'glaciar', region: 'sur', priority: 'recommended', season: 'caution', visitMinutes: 60,
      lat: 63.5300, lon: -19.3700, nav: 'Sólheimajökull parking',
      teaser: 'Una lengua glaciar con hielo azul y ceniza volcánica a la que se llega con un paseo corto desde el aparcamiento. Es la forma más sencilla de ver un glaciar de cerca.',
      winter: 'El camino hasta el frente glaciar puede estar helado. Mira el glaciar desde el camino: pisarlo sin guía no es seguro.',
      safety: 'No subas al hielo ni te acerques al agua del frente sin un guía: hay grietas y desprendimientos.',
      links: { readMore: link('Wikipedia', WP('Sólheimajökull')) },
      sources: [src('Wikipedia – Sólheimajökull', WP('Sólheimajökull'), 'wiki')]
    }),
    P({
      id: 'solheimajokull_hike', name: 'Caminata guiada por glaciar (Sólheimajökull)', localName: 'Sólheimajökull – glacier walk',
      aliases: ['caminata glaciar', 'glacier hike', 'glacier walk', 'crampones', 'tour glaciar'],
      kind: 'glaciar', region: 'sur', priority: 'optional', season: 'guided', visitMinutes: 180,
      lat: 63.5318, lon: -19.3740, nav: 'Sólheimajökull parking',
      teaser: 'Caminar sobre el hielo con crampones, casco y un guía especializado. Es una experiencia que no se puede hacer por libre de forma segura.',
      winter: 'Elige una sola caminata guiada (aquí o en Skaftafell). Compara operadores: equipo incluido, punto de encuentro, requisitos y política de cancelación por mal tiempo.',
      safety: 'Solo con operador cualificado. Ningún favorito de la app sustituye esa condición.',
      links: {},
      sources: [src('Wikipedia – Sólheimajökull', WP('Sólheimajökull'), 'wiki', 'Operadores pendientes de comparar.')]
    }),
    P({
      id: 'avion_dc3', name: 'Avión DC-3 de Sólheimasandur', localName: 'Sólheimasandur – flugvélarflak',
      aliases: ['avion abandonado', 'avion', 'plane wreck', 'dc-3', 'dc3', 'solheimasandur', 'pecio'],
      kind: 'paisaje', region: 'sur', priority: 'recommended', season: 'caution', visitMinutes: 150,
      lat: 63.4594, lon: -19.3647, nav: 'Sólheimasandur Plane Wreck parking',
      teaser: 'Los restos de un DC-3 de la Marina de EE. UU. que aterrizó de emergencia en el arenal en 1973, sin víctimas. Es un paisaje extraño y muy fotografiado en mitad de la arena negra.',
      winter: 'Se aparca junto a la carretera 1 y se camina unos 3,5–4 km por trayecto por un arenal expuesto (casi una hora de ida, según Visit South Iceland). Hay una lanzadera comercial cuya disponibilidad y precio hay que comprobar. No lo metas el mismo día que cinco cascadas.',
      safety: 'Está prohibido llevar el coche hasta los restos. No empieces la caminata con viento fuerte, tormenta de arena o poca luz.',
      links: {
        official: link('Visit South Iceland', 'https://www.south.is/en/destinations/nature/geopark/solheimasandur'),
        booking: link('Lanzadera (operador)', 'https://www.mountainguides.is/tour/plane-wreck-shuttle')
      },
      sources: [
        src('Visit South Iceland – Sólheimasandur', 'https://www.south.is/en/destinations/nature/geopark/solheimasandur', 'regional', 'Confirma: 1973, aparcamiento junto a la carretera 1 y prohibido acceder en coche.'),
        src('Lanzadera al avión', 'https://www.mountainguides.is/tour/plane-wreck-shuttle', 'operador')
      ]
    }),
    P({
      id: 'seljavallalaug', name: 'Piscina de Seljavallalaug', localName: 'Seljavallalaug',
      aliases: ['seljavallalaug', 'piscina abandonada'],
      kind: 'termal', region: 'sur', priority: 'optional', season: 'caution', visitMinutes: 90,
      lat: 63.5660, lon: -19.6090, nav: 'Seljavallalaug parking',
      teaser: 'Una piscina antigua escondida en un valle. Tiene encanto, pero el agua suele estar solo tibia y las instalaciones son muy básicas.',
      winter: 'Alternativa condicionada: se llega caminando por un valle con nieve y algún arroyo que cruzar. No es una visita prioritaria en invierno.',
      safety: 'No cruces arroyos crecidos ni camines con hielo sin equipo.',
      links: {},
      sources: [SAFE_WINTER]
    }),
    P({
      id: 'skoga_cascadas', name: 'Sendero de las cascadas del río Skógá', localName: 'Fimmvörðuháls (tramo inicial)',
      aliases: ['fimmvorduhals', 'sendero cascadas', 'skoga'],
      kind: 'cascada', region: 'sur', priority: 'optional', season: 'caution', visitMinutes: 120,
      lat: 63.5180, lon: -19.5010, nav: 'Skógafoss parking',
      teaser: 'Por encima de Skógafoss el río forma una sucesión de cascadas. El primer tramo es muy bonito, pero es el inicio de una ruta de montaña.',
      winter: 'No es un paseo fácil en invierno: nieve, hielo y tramos expuestos. Como mucho, unos minutos desde el mirador superior si está en buen estado.',
      safety: 'No sigas hacia el puerto de Fimmvörðuháls: es terreno de montaña con condiciones invernales.',
      links: {},
      sources: [SAFE_WINTER]
    }),

    /* ===================== Vík ===================== */
    P({
      id: 'reynisfjara', name: 'Playa negra de Reynisfjara', localName: 'Reynisfjara',
      aliases: ['reynisfjara', 'playa negra', 'black sand beach', 'reynisdrangar', 'columnas de basalto'],
      kind: 'paisaje', region: 'vik', priority: 'must', season: 'caution', visitMinutes: 45,
      lat: 63.4044, lon: -19.0447, nav: 'Reynisfjara parking',
      teaser: 'Arena negra, columnas de basalto y los farallones de Reynisdrangar saliendo del mar. Es uno de los paisajes más impresionantes del sur.',
      winter: 'Hay un sistema de avisos tipo semáforo en la playa: respétalo. Aparcamiento de pago (Parka).',
      safety: 'Olas imprevisibles (sneaker waves) que han causado víctimas mortales. No te acerques a la orilla, no des la espalda al mar y no entres en la cueva si hay oleaje. No es un sitio recomendado para auroras de noche.',
      links: { official: link('Pago del aparcamiento (Parka)', 'https://www.parka.is/pay/reynisfjara/'), readMore: link('Wikipedia', WP('Reynisfjara')) },
      sources: [src('Wikipedia – Reynisfjara', WP('Reynisfjara'), 'wiki'), src('Parka – Reynisfjara', 'https://www.parka.is/pay/reynisfjara/', 'operador')]
    }),
    P({
      id: 'vik_pueblo', name: 'Vík í Mýrdal', localName: 'Vík í Mýrdal',
      aliases: ['vik', 'iglesia de vik', 'supermercado'],
      kind: 'pueblo', region: 'vik', priority: 'recommended', season: 'feasible', visitMinutes: 45,
      lat: 63.4186, lon: -19.0060, nav: 'Vík í Mýrdal',
      teaser: 'El pueblo más al sur de Islandia: iglesia en la ladera, vistas a Reynisdrangar y servicios básicos. Es parada natural para repostar, comprar y dormir.',
      winter: 'Buen sitio para descansar entre etapas. No justifica un gran desvío solo por una foto.',
      safety: '',
      links: { readMore: link('Wikivoyage', 'https://en.wikivoyage.org/wiki/V%C3%ADk_%C3%AD_M%C3%BDrdal') },
      sources: [src('Wikivoyage – Vík í Mýrdal', 'https://en.wikivoyage.org/wiki/V%C3%ADk_%C3%AD_M%C3%BDrdal', 'wiki')]
    }),
    P({
      id: 'dyrholaey', name: 'Dyrhólaey', localName: 'Dyrhólaey',
      aliases: ['dyrholaey', 'arco', 'faro'],
      kind: 'paisaje', region: 'vik', priority: 'recommended', season: 'caution', visitMinutes: 60,
      lat: 63.4021, lon: -19.1290, nav: 'Dyrhólaey',
      teaser: 'Un promontorio con un gran arco natural de roca y vistas a la costa y a Reynisfjara. En verano es zona de frailecillos.',
      winter: 'La subida en coche al faro es empinada y puede cerrarse por nieve o viento; la parte baja suele ser más accesible. Hay cierres parciales en la época de cría de aves.',
      safety: 'Acantilados sin protección: mantente lejos del borde, sobre todo con viento.',
      links: { readMore: link('Wikipedia', WP('Dyrhólaey')) },
      sources: [src('Wikipedia – Dyrhólaey', WP('Dyrhólaey'), 'wiki')]
    }),
    P({
      id: 'hjorleifshofdi', name: 'Hjörleifshöfði y cueva «Yoda»', localName: 'Hjörleifshöfði',
      aliases: ['hjorleifshofdi', 'cueva yoda', 'gigjagja', 'yoda cave'],
      kind: 'paisaje', region: 'vik', priority: 'optional', season: 'caution', visitMinutes: 60,
      lat: 63.4190, lon: -18.7600, nav: 'Hjörleifshöfði',
      teaser: 'Un promontorio solitario en mitad del arenal de Mýrdalssandur, con una cueva cuya silueta recuerda a Yoda. Secundaria frente a la ruta base.',
      winter: 'Pista de grava corta: comprueba su estado antes de entrar con un SUV normal. Con viento fuerte la arena puede dañar el coche.',
      safety: 'No te adentres en pistas en mal estado.',
      links: { readMore: link('Wikipedia', WP('Hjörleifshöfði')) },
      sources: [src('Wikipedia – Hjörleifshöfði', WP('Hjörleifshöfði'), 'wiki')]
    }),
    P({
      id: 'katla_icecave', name: 'Cueva de hielo en Katla (tour desde Vík)', localName: 'Kötlujökull',
      aliases: ['cueva de hielo', 'ice cave', 'katla', 'superjeep'],
      kind: 'glaciar', region: 'vik', priority: 'optional', season: 'guided', visitMinutes: 180,
      lat: 63.4215, lon: -19.0120, nav: 'Vík í Mýrdal',
      teaser: 'Excursiones en superjeep desde Vík a cuevas de hielo bajo el glaciar Kötlujökull, con capas de ceniza volcánica.',
      winter: 'Solo con operador autorizado. Las cuevas cambian cada temporada: no prometas la cueva concreta ni la foto vista en redes. Compara seguridad, duración, transporte y cancelación.',
      safety: 'Nunca entres en cuevas de hielo por libre.',
      links: {},
      sources: [src('Visit South Iceland – lugares destacados', 'https://www.south.is/en/destinations/popular-tourist-attractions', 'regional', 'Operadores pendientes de comparar.')]
    }),
    P({
      id: 'frailecillos', name: 'Frailecillos (puffins)', localName: 'Lundi',
      aliases: ['frailecillos', 'frailecillo', 'puffin', 'puffins', 'pinguinos', 'pinguino', 'lundi', 'aves'],
      kind: 'fauna', region: 'vik', priority: 'optional', season: 'unavailable', visitMinutes: null,
      lat: 63.4005, lon: -19.1250, nav: 'Dyrhólaey',
      teaser: 'Los «pingüinos» de las fotos de Islandia son frailecillos, aves marinas distintas de los pingüinos. Anidan en acantilados como Dyrhólaey o las islas Vestmann.',
      winter: 'Fuera de temporada: según Visit Iceland, la mejor época es de mayo a mediados de agosto. En febrero-marzo no es una observación fiable; no planifiques un avistamiento para este viaje.',
      safety: '',
      links: { official: link('Visit Iceland: frailecillos', 'https://www.visiticeland.com/article/meet-the-peculiar-puffins-in-iceland/'), readMore: link('Frailecillos en el sur', 'https://www.south.is/en/travel-info/newsblog/where-and-when-can-i-see-puffins-in-south-iceland') },
      sources: [src('Visit Iceland – frailecillos', 'https://www.visiticeland.com/article/meet-the-peculiar-puffins-in-iceland/', 'regional', 'Confirma: «from May through mid-August».')]
    }),

    /* ===================== Sureste ===================== */
    P({
      id: 'eldhraun', name: 'Campo de lava Eldhraun', localName: 'Eldhraun',
      aliases: ['eldhraun', 'lava', 'musgo', 'campo de lava', 'laki'],
      kind: 'paisaje', region: 'sureste', priority: 'must', season: 'feasible', visitMinutes: 20,
      lat: 63.7190, lon: -18.2830, nav: 'Eldhraun lava field',
      teaser: 'Kilómetros de lava cubierta de musgo, fruto de la erupción del Laki de 1783. En invierno el musgo suele estar bajo la nieve, pero el paisaje sigue siendo impresionante.',
      winter: 'Para solo en apartaderos habilitados.',
      safety: 'No pises el musgo (tarda décadas en recuperarse) ni aparques en el arcén.',
      links: {},
      sources: [SOUTH_TOP]
    }),
    P({
      id: 'fjadrargljufur', name: 'Cañón Fjaðrárgljúfur', localName: 'Fjaðrárgljúfur',
      aliases: ['fjadrargljufur', 'canon', 'canyon'],
      kind: 'paisaje', region: 'sureste', priority: 'recommended', season: 'unknown', visitMinutes: 60,
      lat: 63.7710, lon: -18.1720, nav: 'Fjaðrárgljúfur parking',
      teaser: 'Un cañón serpenteante de unos 100 metros de profundidad que se recorre desde miradores en el borde. Muy fotogénico con nieve.',
      winter: 'El sendero se cierra a veces en épocas de deshielo para protegerlo de la erosión. Visítalo solo si está abierto ese día.',
      safety: 'No saltes vallas ni cierres; el borde puede estar helado.',
      links: { readMore: link('Wikipedia', WP('Fjaðrárgljúfur')) },
      sources: [src('Wikipedia – Fjaðrárgljúfur', WP('Fjaðrárgljúfur'), 'wiki')]
    }),
    P({
      id: 'klaustur', name: 'Kirkjubæjarklaustur', localName: 'Kirkjubæjarklaustur',
      aliases: ['klaustur', 'kirkjubaejarklaustur', 'systrafoss', 'kirkjugolf'],
      kind: 'pueblo', region: 'sureste', priority: 'optional', season: 'feasible', visitMinutes: 45,
      lat: 63.7900, lon: -18.0560, nav: 'Kirkjubæjarklaustur',
      teaser: 'Pequeño pueblo con servicios entre Vík y Skaftafell, con la cascada Systrafoss y el «suelo de iglesia» de basalto de Kirkjugólf.',
      winter: 'Útil para repostar y descansar en un tramo largo con pocos servicios.',
      safety: '',
      links: { readMore: link('Wikipedia', WP('Kirkjubæjarklaustur')) },
      sources: [src('Wikipedia – Kirkjubæjarklaustur', WP('Kirkjubæjarklaustur'), 'wiki')]
    }),
    P({
      id: 'skaftafell', name: 'Skaftafell (Parque Nacional de Vatnajökull)', localName: 'Skaftafell',
      aliases: ['skaftafell', 'vatnajokull', 'parque nacional', 'centro de visitantes'],
      kind: 'glaciar', region: 'sureste', priority: 'must', season: 'feasible', visitMinutes: 120,
      lat: 64.0164, lon: -16.9667, nav: 'Skaftafell Visitor Centre',
      teaser: 'Zona del Parque Nacional de Vatnajökull con centro de visitantes, senderos y glaciares a la vista. Es la base para Svartifoss, Skaftafellsjökull y las caminatas guiadas.',
      winter: 'Pregunta en el centro de visitantes qué senderos están abiertos ese día. Aparcamiento de pago (Parka).',
      safety: 'No hagas rutas de montaña con nieve sin equipo ni información del parque.',
      links: { official: SKAFTAFELL, booking: link('Pago del aparcamiento (Parka)', 'https://parka.is/pay/skaftafell/') },
      sources: [src('Vatnajökull National Park – Skaftafell', 'https://www.vatnajokulsthjodgardur.is/en/areas/skaftafell', 'oficial'), src('Parka – Skaftafell', 'https://parka.is/pay/skaftafell/', 'operador')]
    }),
    P({
      id: 'svartifoss', name: 'Cascada Svartifoss', localName: 'Svartifoss',
      aliases: ['svartifoss', 'cascada negra', 'columnas basalto'],
      kind: 'cascada', region: 'sureste', priority: 'recommended', season: 'caution', visitMinutes: 90,
      lat: 64.0277, lon: -16.9753, nav: 'Skaftafell Visitor Centre',
      teaser: 'Una cascada enmarcada por columnas de basalto negro, a la que se llega con una subida desde el centro de visitantes de Skaftafell.',
      winter: 'El sendero sube y se hiela con facilidad: microcrampones y consultar su estado en el centro de visitantes.',
      safety: 'Si el sendero está helado o cerrado, cámbialo por el paseo llano a Skaftafellsjökull.',
      links: { official: link('Visit South Iceland', 'https://www.south.is/en/destinations/nature/national-parks-and-nature-reserves/national-parks/svartifoss-waterfall'), readMore: link('Wikipedia', WP('Svartifoss')) },
      sources: [src('Visit South Iceland – Svartifoss', 'https://www.south.is/en/destinations/nature/national-parks-and-nature-reserves/national-parks/svartifoss-waterfall', 'regional')]
    }),
    P({
      id: 'skaftafellsjokull', name: 'Glaciar Skaftafellsjökull (sendero de observación)', localName: 'Skaftafellsjökull',
      aliases: ['skaftafellsjokull', 'glaciar skaftafell'],
      kind: 'glaciar', region: 'sureste', priority: 'recommended', season: 'caution', visitMinutes: 75,
      lat: 64.0150, lon: -16.9400, nav: 'Skaftafell Visitor Centre',
      teaser: 'Un sendero relativamente llano desde el centro de visitantes hasta la vista de la lengua glaciar. Buena alternativa si Svartifoss está helado.',
      winter: 'Consulta el estado del sendero en el centro de visitantes.',
      safety: 'No subas al hielo ni te acerques al frente glaciar sin guía.',
      links: { official: link('Vatnajökull NP – Skaftafellsjökull', 'https://www.vatnajokulsthjodgardur.is/en/areas/skaftafell/destination-skaftafellsjokull') },
      sources: [src('Vatnajökull National Park – Skaftafellsjökull', 'https://www.vatnajokulsthjodgardur.is/en/areas/skaftafell/destination-skaftafellsjokull', 'oficial')]
    }),
    P({
      id: 'skaftafell_hike', name: 'Caminata guiada por glaciar (Skaftafell)', localName: 'Falljökull / Skaftafell – glacier walk',
      aliases: ['caminata glaciar', 'glacier hike', 'falljokull', 'crampones', 'tour glaciar'],
      kind: 'glaciar', region: 'sureste', priority: 'optional', season: 'guided', visitMinutes: 210,
      lat: 64.0168, lon: -16.9690, nav: 'Skaftafell Visitor Centre',
      teaser: 'Caminata sobre el hielo con guía, crampones y casco desde la zona de Skaftafell. Equivalente a la de Sólheimajökull: elige una de las dos.',
      winter: 'Compara operadores (equipo, punto de encuentro, requisitos, cancelación por mal tiempo) antes de reservar.',
      safety: 'Solo con guía especializado.',
      links: { official: SKAFTAFELL },
      sources: [src('Vatnajökull National Park – Skaftafell', 'https://www.vatnajokulsthjodgardur.is/en/areas/skaftafell', 'oficial', 'Operadores pendientes de comparar.')]
    }),
    P({
      id: 'svinafellsjokull', name: 'Glaciar Svínafellsjökull', localName: 'Svínafellsjökull',
      aliases: ['svinafellsjokull'],
      kind: 'glaciar', region: 'sureste', priority: 'optional', season: 'unknown', visitMinutes: 45,
      lat: 64.0010, lon: -16.8740, nav: 'Svínafellsjökull',
      teaser: 'Una lengua glaciar muy agrietada cerca de Skaftafell, escenario de rodajes.',
      winter: 'El acceso ha tenido restricciones por riesgo de desprendimientos en la ladera: consulta el parque nacional antes de ir.',
      safety: 'Respeta cualquier cierre.',
      links: { official: SKAFTAFELL },
      sources: [src('Vatnajökull National Park – Skaftafell', 'https://www.vatnajokulsthjodgardur.is/en/areas/skaftafell', 'oficial', 'Estado del acceso pendiente de verificar.')]
    }),
    P({
      id: 'hofskirkja', name: 'Hofskirkja (iglesia de turba)', localName: 'Hofskirkja',
      aliases: ['hofskirkja', 'iglesia de turba', 'hof'],
      kind: 'pueblo', region: 'sureste', priority: 'optional', season: 'feasible', visitMinutes: 20,
      lat: 63.9119, lon: -16.6905, nav: 'Hofskirkja',
      teaser: 'Una pequeña iglesia con tejado de hierba en Hof, junto a la carretera. Parada breve si se duerme en la zona.',
      winter: '',
      safety: '',
      links: {},
      sources: [SOUTH_TOP]
    }),
    P({
      id: 'mulagljufur', name: 'Cañón Múlagljúfur', localName: 'Múlagljúfur',
      aliases: ['mulagljufur'],
      kind: 'paisaje', region: 'sureste', priority: 'optional', season: 'caution', visitMinutes: 150,
      lat: 63.9960, lon: -16.3960, nav: 'Múlagljúfur canyon parking',
      teaser: 'Un cañón verde con cascadas y vistas al glaciar, poco conocido, entre Skaftafell y Jökulsárlón.',
      winter: 'Sendero de montaña con pendiente y borde expuesto. Con nieve o hielo no es una ruta fácil: descártalo salvo buenas condiciones y experiencia.',
      safety: 'No te acerques al borde del cañón con nieve.',
      links: {},
      sources: [SAFE_WINTER]
    }),
    P({
      id: 'fjallsarlon', name: 'Laguna glaciar Fjallsárlón', localName: 'Fjallsárlón',
      aliases: ['fjallsarlon', 'laguna glaciar'],
      kind: 'glaciar', region: 'sureste', priority: 'recommended', season: 'feasible', visitMinutes: 40,
      lat: 64.0150, lon: -16.3700, nav: 'Fjallsárlón parking',
      teaser: 'Una laguna con icebergs al pie del glaciar Fjallsjökull, más tranquila que Jökulsárlón y a pocos minutos de ella.',
      winter: 'Corta caminata desde el aparcamiento. Las excursiones en barco son de temporada estival.',
      safety: 'No pises el hielo de la orilla ni el flotante.',
      links: { readMore: link('Wikipedia', WP('Fjallsárlón')) },
      sources: [src('Wikipedia – Fjallsárlón', WP('Fjallsárlón'), 'wiki')]
    }),
    P({
      id: 'jokulsarlon', name: 'Laguna glaciar Jökulsárlón', localName: 'Jökulsárlón',
      aliases: ['jokulsarlon', 'laguna glaciar', 'glacier lagoon', 'icebergs', 'focas'],
      kind: 'glaciar', region: 'sureste', priority: 'must', season: 'feasible', visitMinutes: 75,
      lat: 64.0485, lon: -16.1795, nav: 'Jökulsárlón parking',
      teaser: 'Una laguna llena de icebergs que se desprenden del Vatnajökull y salen al mar. A veces se ven focas, aunque no está garantizado.',
      winter: 'Aparcamiento de pago (Parka); según la especificación del grupo, el pago puede servir también para Fellsfjara el mismo día: confirma las condiciones actuales.',
      safety: 'No subas ni pises el hielo flotante ni los bloques de la orilla.',
      links: { official: link('Visit South Iceland', 'https://www.south.is/en/destinations/nature/glaciers/jokulsarlon-glacier-lagoon'), booking: link('Pago del aparcamiento (Parka)', 'https://parka.is/pay/jokulsarlon/'), readMore: link('Wikipedia', WP('Jökulsárlón')) },
      sources: [src('Visit South Iceland – Jökulsárlón', 'https://www.south.is/en/destinations/nature/glaciers/jokulsarlon-glacier-lagoon', 'regional'), src('Parka – Jökulsárlón', 'https://parka.is/pay/jokulsarlon/', 'operador')]
    }),
    P({
      id: 'diamond_beach', name: 'Diamond Beach (Fellsfjara)', localName: 'Fellsfjara / Breiðamerkursandur',
      aliases: ['diamond beach', 'playa de los diamantes', 'playa diamantes', 'fellsfjara', 'breidamerkursandur', 'icebergs playa'],
      kind: 'paisaje', region: 'sureste', priority: 'must', season: 'caution', visitMinutes: 45,
      lat: 64.0440, lon: -16.1770, nav: 'Diamond Beach parking',
      teaser: 'Fragmentos de hielo glaciar varados sobre arena negra, junto a la salida de Jökulsárlón al mar. Cambia cada día según las mareas y el oleaje.',
      winter: 'Puede haber pocos o muchos bloques; no hay garantía. Se visita en la misma parada que Jökulsárlón.',
      safety: 'Olas peligrosas: mantente lejos de la orilla y no te subas a los bloques de hielo.',
      links: { official: link('Visit South Iceland', 'https://www.south.is/en/destinations/nature/national-parks-and-nature-reserves/national-parks/breidamerkursandur'), readMore: link('Wikipedia', WP('Breiðamerkursandur')) },
      sources: [src('Visit South Iceland – Breiðamerkursandur / Fellsfjara', 'https://www.south.is/en/destinations/nature/national-parks-and-nature-reserves/national-parks/breidamerkursandur', 'regional')]
    }),
    P({
      id: 'crystal_icecave', name: 'Cueva natural de hielo en Vatnajökull (tour)', localName: 'Breiðamerkurjökull – íshellir',
      aliases: ['cueva de hielo', 'ice cave', 'cueva de cristal', 'crystal ice cave', 'vatnajokull'],
      kind: 'glaciar', region: 'sureste', priority: 'recommended', season: 'guided', visitMinutes: 180,
      lat: 64.0475, lon: -16.1850, nav: 'Jökulsárlón parking',
      teaser: 'Cuevas naturales de hielo azul que se forman bajo el glaciar en la temporada fría. Es la experiencia más especial del invierno en el sureste.',
      winter: 'Solo con operador autorizado y según condiciones. Las cuevas cambian cada año: no prometas una cueva concreta. Reserva con antelación y revisa la política de cancelación.',
      safety: 'Nunca por libre: el hielo se mueve y puede colapsar.',
      links: { official: SKAFTAFELL },
      sources: [src('Vatnajökull National Park – Skaftafell', 'https://www.vatnajokulsthjodgardur.is/en/areas/skaftafell', 'oficial', 'Operadores y temporada 2027 pendientes de comparar.')]
    }),
    P({
      id: 'stokksnes', name: 'Stokksnes y Vestrahorn', localName: 'Stokksnes',
      aliases: ['stokksnes', 'vestrahorn', 'dunas', 'viking cafe'],
      kind: 'paisaje', region: 'sureste', priority: 'optional', season: 'feasible', visitMinutes: 75,
      lat: 64.2496, lon: -14.9867, nav: 'Viking Café Stokksnes',
      teaser: 'Dunas negras con hierba y la montaña Vestrahorn reflejada en la arena mojada. Muy fotogénico, pero lejos de la base del sureste.',
      winter: 'Pista de grava y entrada de pago en una finca privada (Viking Café). Solo con buen tiempo y si el desvío desde la base es razonable.',
      safety: 'No organices el día en torno a una foto: suma bastantes kilómetros.',
      links: { readMore: link('Wikipedia', WP('Stokksnes')) },
      sources: [src('Wikipedia – Stokksnes', WP('Stokksnes'), 'wiki')]
    }),
    P({
      id: 'hofn', name: 'Höfn', localName: 'Höfn í Hornafirði',
      aliases: ['hofn', 'cigalas', 'langosta'],
      kind: 'pueblo', region: 'sureste', priority: 'optional', season: 'feasible', visitMinutes: 60,
      lat: 64.2539, lon: -15.2082, nav: 'Höfn',
      teaser: 'Pueblo pesquero con servicios, conocido por las cigalas. Es el extremo este del alcance y no forma parte de la ruta base.',
      winter: 'Solo si se cambia la base del sureste; añade kilómetros a la vuelta.',
      safety: '',
      links: { readMore: link('Wikipedia', WP('Höfn')) },
      sources: [src('Wikipedia – Höfn', WP('Höfn'), 'wiki')]
    }),

    /* ===================== Reikiavik y Reykjanes ===================== */
    P({
      id: 'reykjavik_centro', name: 'Centro de Reikiavik', localName: 'Reykjavík – Hallgrímskirkja, Harpa',
      aliases: ['reikiavik', 'reykjavik', 'hallgrimskirkja', 'harpa', 'sun voyager', 'capital', 'laugavegur'],
      kind: 'pueblo', region: 'reykjavik', priority: 'recommended', season: 'feasible', visitMinutes: 180,
      lat: 64.1460, lon: -21.9300, nav: 'Hallgrímskirkja',
      teaser: 'Paseo por la iglesia de Hallgrímskirkja, el auditorio Harpa, la escultura Sun Voyager y la calle Laugavegur. Se adapta bien a un día de mal tiempo.',
      winter: 'Aceras con hielo: calzado con buena suela. No hace falta convertir la capital en un itinerario de atracciones de pago.',
      safety: '',
      links: { official: link('Hallgrímskirkja', 'https://www.hallgrimskirkja.is/'), readMore: link('Wikivoyage', 'https://en.wikivoyage.org/wiki/Reykjav%C3%ADk') },
      sources: [src('Wikivoyage – Reykjavík', 'https://en.wikivoyage.org/wiki/Reykjav%C3%ADk', 'wiki'), src('Hallgrímskirkja', 'https://www.hallgrimskirkja.is/', 'oficial'), src('Harpa', 'https://www.harpa.is/', 'oficial')]
    }),
    P({
      id: 'piscinas_rvk', name: 'Piscinas geotérmicas municipales de Reikiavik', localName: 'Sundlaugar Reykjavíkur',
      aliases: ['piscina', 'piscinas', 'laugardalslaug', 'sundlaug', 'bano termal barato'],
      kind: 'termal', region: 'reykjavik', priority: 'recommended', season: 'feasible', visitMinutes: 90,
      lat: 64.1465, lon: -21.8786, nav: 'Laugardalslaug',
      teaser: 'Las piscinas públicas con jacuzzis de agua geotérmica son parte de la vida diaria islandesa y una alternativa mucho más económica a los grandes balnearios.',
      winter: 'Tarifas y horarios en la web municipal (pueden cambiar). Es obligatorio ducharse sin bañador antes de entrar.',
      safety: '',
      links: { official: link('Tarifas oficiales', 'https://reykjavik.is/en/swimming-pools/fees') },
      sources: [src('Ayuntamiento de Reikiavik – piscinas', 'https://reykjavik.is/en/swimming-pools/fees', 'oficial')]
    }),
    P({
      id: 'sky_lagoon', name: 'Sky Lagoon', localName: 'Sky Lagoon (Kópavogur)',
      aliases: ['sky lagoon', 'balneario', 'spa'],
      kind: 'termal', region: 'reykjavik', priority: 'optional', season: 'feasible', visitMinutes: 120,
      lat: 64.1155, lon: -21.9440, nav: 'Sky Lagoon',
      teaser: 'Laguna termal con piscina infinita frente al mar, a pocos minutos del centro. Experiencia conocida y cara: compénsala solo si apetece un plan de balneario.',
      winter: 'Requiere reserva; precios y condiciones en su web.',
      safety: '',
      links: { official: link('Web oficial', 'https://www.skylagoon.com/') },
      sources: [src('Sky Lagoon', 'https://www.skylagoon.com/', 'operador')]
    }),
    P({
      id: 'blue_lagoon', name: 'Laguna Azul (Blue Lagoon)', localName: 'Bláa lónið',
      aliases: ['blue lagoon', 'laguna azul', 'blaa lonid', 'balneario'],
      kind: 'termal', region: 'reykjavik', priority: 'optional', season: 'unknown', visitMinutes: 150,
      lat: 63.8804, lon: -22.4495, nav: 'Blue Lagoon Iceland',
      teaser: 'El balneario más famoso de Islandia, cerca del aeropuerto. Es caro y está junto a una zona volcánica activa.',
      winter: 'La zona de Grindavík ha tenido erupciones recientes: comprueba en su web y en las fuentes oficiales que está abierto y que el acceso es posible. Requiere reserva.',
      safety: 'No te acerques a zonas cerradas ni a lava reciente.',
      links: { official: link('Web oficial', 'https://www.bluelagoon.com/'), readMore: link('Información volcánica (Visit Iceland)', 'https://www.visiticeland.com/article/volcano-info/') },
      sources: [src('Blue Lagoon', 'https://www.bluelagoon.com/', 'operador', 'La web bloquea la comprobación automática; abrir manualmente.'), VOLCANO]
    }),
    P({
      id: 'puente_continentes', name: 'Puente entre continentes', localName: 'Miðlína',
      aliases: ['puente entre continentes', 'bridge between continents', 'midlina'],
      kind: 'paisaje', region: 'reykjavik', priority: 'optional', season: 'unknown', visitMinutes: 30,
      lat: 63.8681, lon: -22.6755, nav: 'Bridge Between Continents',
      teaser: 'Una pasarela simbólica sobre una grieta entre las placas norteamericana y euroasiática, en la península de Reykjanes, cerca del aeropuerto.',
      winter: 'Reykjanes es una zona volcánica dinámica: comprueba restricciones el día de la visita.',
      safety: 'Viento muy fuerte y frecuente.',
      links: { official: link('Visit Reykjanes', 'https://www.visitreykjanes.is/en') },
      sources: [REYKJANES_GEO]
    }),
    P({
      id: 'gunnuhver', name: 'Gunnuhver y faro de Reykjanesviti', localName: 'Gunnuhver / Reykjanesviti',
      aliases: ['gunnuhver', 'reykjanesviti', 'faro', 'fumarolas'],
      kind: 'paisaje', region: 'reykjavik', priority: 'optional', season: 'unknown', visitMinutes: 45,
      lat: 63.8191, lon: -22.6847, nav: 'Gunnuhver',
      teaser: 'Fumarolas y barro hirviendo junto a los acantilados del extremo de Reykjanes. Buena parada el último día si queda tiempo antes del aeropuerto.',
      winter: 'Comprueba accesos y restricciones volcánicas el mismo día.',
      safety: 'No salgas de las pasarelas: el terreno geotermal quema.',
      links: { official: link('Visit Reykjanes', 'https://www.visitreykjanes.is/en') },
      sources: [REYKJANES_GEO, VOLCANO]
    }),
    P({
      id: 'seltun', name: 'Seltún (Krýsuvík)', localName: 'Seltún',
      aliases: ['seltun', 'krysuvik', 'kleifarvatn'],
      kind: 'paisaje', region: 'reykjavik', priority: 'optional', season: 'unknown', visitMinutes: 45,
      lat: 63.8954, lon: -22.0533, nav: 'Seltún geothermal area',
      teaser: 'Zona geotermal de colores con fumarolas, entre Reikiavik y la costa sur de Reykjanes.',
      winter: 'La carretera 42 tiene curvas y tramos que se hielan; además, la península tiene restricciones volcánicas cambiantes.',
      safety: 'Quédate en las pasarelas.',
      links: { readMore: link('Wikipedia: Krýsuvík', WP('Krýsuvík')) },
      sources: [src('Wikipedia – Krýsuvík', WP('Krýsuvík'), 'wiki'), REYKJANES_GEO]
    }),

    /* ===================== Zonas para intentar ver auroras ===================== */
    P({
      id: 'aurora_hella', name: 'Auroras: campo abierto de Hella / Hvolsvöllur', localName: 'Rangárvellir',
      aliases: ['auroras', 'aurora boreal', 'northern lights', 'hella'],
      kind: 'aurora', region: 'sur', priority: 'recommended', season: 'feasible', radiusKm: 9,
      lat: 63.8100, lon: -20.3000, nav: 'Hella',
      teaser: 'Llanura agrícola con pocas luces alrededor de Hella y Hvolsvöllur. Si el cielo despeja, a menudo basta con alejarse unos minutos del alojamiento.',
      aurora: {
        dark: 'Zona rural con poca contaminación lumínica.',
        access: 'Desde la base de Hella / Hvolsvöllur, a pocos minutos. Busca un aparcamiento público o el propio del alojamiento; no entres en fincas privadas.',
        risk: 'Hielo en carreteras secundarias sin iluminación. No pares en el arcén de la carretera 1.'
      },
      winter: 'Zona aproximada: no es un punto exacto de observación.',
      safety: 'No hay garantía de ver auroras: dependen de la actividad solar y, sobre todo, de las nubes.',
      links: { official: VEDUR_AURORA },
      sources: [src('Vedur – previsión de auroras', 'https://en.vedur.is/weather/forecasts/aurora/', 'oficial')]
    }),
    P({
      id: 'aurora_vik', name: 'Auroras: alrededores de Vík (lejos de la playa)', localName: 'Mýrdalur',
      aliases: ['auroras', 'aurora boreal', 'northern lights', 'vik'],
      kind: 'aurora', region: 'vik', priority: 'recommended', season: 'caution', radiusKm: 6,
      lat: 63.4400, lon: -18.9500, nav: 'Vík í Mýrdal',
      teaser: 'Fuera del casco urbano de Vík el cielo es oscuro. Lo más sensato es observar desde el alojamiento o un aparcamiento permitido cercano.',
      aurora: {
        dark: 'Pueblo pequeño; a pocos minutos ya hay poca luz.',
        access: 'Desde la base de Vík. No hace falta conducir lejos.',
        risk: 'No bajes a Reynisfjara ni a otras playas de noche: el oleaje es imprevisible y no se ve.'
      },
      winter: 'Zona aproximada: elige el punto en el lugar, siempre en terreno permitido.',
      safety: 'Nunca te acerques a la orilla de noche.',
      links: { official: VEDUR_AURORA },
      sources: [src('Vedur – previsión de auroras', 'https://en.vedur.is/weather/forecasts/aurora/', 'oficial')]
    }),
    P({
      id: 'aurora_sureste', name: 'Auroras: Hof / Öræfi / Hali (desde el alojamiento)', localName: 'Öræfi – Suðursveit',
      aliases: ['auroras', 'aurora boreal', 'northern lights', 'hof', 'hali', 'oraefi'],
      kind: 'aurora', region: 'sureste', priority: 'recommended', season: 'feasible', radiusKm: 12,
      lat: 64.0200, lon: -16.4500, nav: 'Hof í Öræfum',
      teaser: 'Una de las zonas más oscuras de la ruta. Si se duermen dos noches en el sureste, hay dos oportunidades de mirar al cielo sin desplazarse.',
      aurora: {
        dark: 'Muy pocos núcleos habitados en decenas de kilómetros.',
        access: 'Desde el propio alojamiento o su aparcamiento.',
        risk: 'No propongas trayectos nocturnos largos a Jökulsárlón; evita el hielo y el agua de la laguna de noche.'
      },
      winter: 'Zona aproximada.',
      safety: 'Alternativa siempre válida: no desplazarse y mirar desde la base.',
      links: { official: VEDUR_AURORA },
      sources: [src('Vedur – previsión de auroras', 'https://en.vedur.is/weather/forecasts/aurora/', 'oficial')]
    }),
    P({
      id: 'aurora_thingvellir', name: 'Auroras: Þingvellir', localName: 'Þingvellir',
      aliases: ['auroras', 'aurora boreal', 'northern lights', 'thingvellir'],
      kind: 'aurora', region: 'circulo', priority: 'optional', season: 'caution', radiusKm: 6,
      lat: 64.2600, lon: -21.1000, nav: 'Þingvellir Visitor Centre Hakið',
      teaser: 'Paisaje famoso y oscuro, pero lejos de las bases previstas de la ruta.',
      aurora: {
        dark: 'Valle sin núcleos urbanos.',
        access: 'Unos 45–60 minutos desde Reikiavik o Selfoss por carreteras que pueden helarse.',
        risk: 'No es una recomendación por defecto: implica conducir de noche con posible hielo.'
      },
      winter: 'Zona aproximada.',
      safety: 'Mejor una zona cercana a la base o un tour guiado.',
      links: { official: VEDUR_AURORA },
      sources: [src('Vedur – previsión de auroras', 'https://en.vedur.is/weather/forecasts/aurora/', 'oficial')]
    }),
    P({
      id: 'grotta_aurora', name: 'Auroras: Grótta (Reikiavik)', localName: 'Grótta',
      aliases: ['auroras', 'aurora boreal', 'northern lights', 'grotta', 'faro reikiavik'],
      kind: 'aurora', region: 'reykjavik', priority: 'optional', season: 'caution', radiusKm: 1.5,
      lat: 64.1640, lon: -22.0219, nav: 'Grótta lighthouse parking',
      teaser: 'Alternativa urbana en el extremo de Seltjarnarnes, con menos luz que el centro de Reikiavik.',
      aurora: {
        dark: 'Algo de contaminación lumínica de la ciudad.',
        access: 'A unos 10 minutos del centro; aparcamiento junto a la costa.',
        risk: 'El istmo hacia el faro se inunda con la marea alta: no lo cruces de noche.'
      },
      winter: 'Zona aproximada.',
      safety: '',
      links: { official: VEDUR_AURORA, readMore: link('Wikipedia: Grótta', WP('Grótta')) },
      sources: [src('Wikipedia – Grótta', WP('Grótta'), 'wiki')]
    }),
    P({
      id: 'aurora_reykjanes', name: 'Auroras: Reykjanes', localName: 'Reykjanes',
      aliases: ['auroras', 'aurora boreal', 'northern lights', 'reykjanes', 'keflavik'],
      kind: 'aurora', region: 'reykjavik', priority: 'optional', season: 'unknown', radiusKm: 6,
      lat: 63.8500, lon: -22.6000, nav: 'Reykjanesviti',
      teaser: 'Zona sin luces cerca del aeropuerto. Puede servir la noche de llegada si se duerme en Keflavík y no hay cansancio.',
      aurora: {
        dark: 'Pocas luces fuera de Keflavík y Grindavík.',
        access: 'Solo si el estado volcánico, el viento y el acceso lo permiten.',
        risk: 'Zona volcánica con restricciones cambiantes y viento fuerte.'
      },
      winter: 'Zona aproximada.',
      safety: 'No conduzcas cansado tras el vuelo.',
      links: { official: VEDUR_AURORA, readMore: link('Información volcánica (Visit Iceland)', 'https://www.visiticeland.com/article/volcano-info/') },
      sources: [VOLCANO]
    }),
    P({
      id: 'aurora_tour_rvk', name: 'Tour guiado de auroras desde Reikiavik', localName: 'Northern lights tour',
      aliases: ['tour auroras', 'auroras', 'aurora boreal', 'northern lights tour'],
      kind: 'aurora', region: 'reykjavik', priority: 'optional', season: 'guided',
      lat: 64.1440, lon: -21.9380, nav: 'Reykjavík',
      teaser: 'Plan alternativo si el grupo no quiere conducir de noche: el guía busca zonas despejadas.',
      aurora: {
        dark: 'Depende de adónde lleve el operador.',
        access: 'Recogida en Reikiavik (según operador).',
        risk: 'Ninguno al volante; aun así, abrigo de invierno.'
      },
      winter: 'Algunos operadores ofrecen repetir si no hay avistamiento: comprueba las condiciones concretas de cada oferta. Nunca hay auroras garantizadas.',
      safety: '',
      links: { official: VEDUR_AURORA },
      sources: [src('Vedur – previsión de auroras', 'https://en.vedur.is/weather/forecasts/aurora/', 'oficial', 'Operadores pendientes de comparar.')]
    }),

    /* ===================== Servicios (pocos y genéricos) ===================== */
    P({
      id: 'serv_kef', name: 'Aeropuerto de Keflavík (KEF)', localName: 'Keflavíkurflugvöllur',
      aliases: ['aeropuerto', 'kef', 'keflavik', 'vuelo'],
      kind: 'servicio', region: 'reykjavik', priority: 'must', season: 'feasible',
      lat: 63.9850, lon: -22.6056, nav: 'Keflavík International Airport',
      teaser: 'Inicio y final del viaje. Recogida y devolución del coche según el contrato de la empresa de alquiler.',
      winter: 'Fechas y horarios de los vuelos pendientes de decisión del grupo.',
      safety: 'Evita conducir cansado tras una llegada nocturna.',
      links: { official: link('Web oficial de KEF', 'https://www.kefairport.com/') },
      sources: [src('Aeropuerto de Keflavík', 'https://www.kefairport.com/', 'oficial')]
    }),
    P({
      id: 'serv_selfoss', name: 'Selfoss: servicios', localName: 'Selfoss',
      aliases: ['selfoss', 'supermercado', 'gasolinera'],
      kind: 'servicio', region: 'circulo', priority: 'recommended', season: 'feasible',
      lat: 63.9330, lon: -21.0000, nav: 'Selfoss',
      teaser: 'La localidad más grande del sur: supermercados y gasolineras. Buen punto para comprar comida antes de la costa sur.',
      winter: 'Sucursales y horarios concretos por confirmar.', safety: '', links: {},
      sources: [src('Wikivoyage – South Iceland', 'https://en.wikivoyage.org/wiki/South_Iceland', 'wiki')]
    }),
    P({
      id: 'serv_vik', name: 'Vík: servicios', localName: 'Vík í Mýrdal',
      aliases: ['vik', 'supermercado', 'gasolinera'],
      kind: 'servicio', region: 'vik', priority: 'recommended', season: 'feasible',
      lat: 63.4195, lon: -18.9990, nav: 'Vík í Mýrdal',
      teaser: 'Supermercado y gasolinera antes del tramo largo hacia el sureste.',
      winter: 'Sucursales y horarios concretos por confirmar. Llena el depósito: entre Vík y Skaftafell hay pocos servicios.', safety: '', links: {},
      sources: [src('Wikivoyage – Vík í Mýrdal', 'https://en.wikivoyage.org/wiki/V%C3%ADk_%C3%AD_M%C3%BDrdal', 'wiki')]
    }),
    P({
      id: 'serv_klaustur', name: 'Kirkjubæjarklaustur: servicios', localName: 'Kirkjubæjarklaustur',
      aliases: ['klaustur', 'gasolinera', 'supermercado'],
      kind: 'servicio', region: 'sureste', priority: 'recommended', season: 'feasible',
      lat: 63.7930, lon: -18.0480, nav: 'Kirkjubæjarklaustur',
      teaser: 'Último pueblo con servicios antes de Skaftafell y la región de Vatnajökull.',
      winter: 'Sucursales y horarios concretos por confirmar.', safety: '', links: {},
      sources: [src('Wikipedia – Kirkjubæjarklaustur', WP('Kirkjubæjarklaustur'), 'wiki')]
    }),

    /* ===================== Fuera de la ruta base (ocultos por defecto) ===================== */
    P({
      id: 'kirkjufell', name: 'Kirkjufell (Snæfellsnes)', localName: 'Kirkjufell',
      aliases: ['kirkjufell', 'snaefellsnes'], scope: 'out',
      kind: 'paisaje', region: 'fuera', priority: 'optional', season: 'feasible',
      lat: 64.9265, lon: -23.3110, nav: 'Kirkjufellsfoss parking',
      teaser: 'La montaña más fotografiada del país, en la península de Snæfellsnes. Muy fotogénica, pero requiere días extra y buen tiempo: no está en la ruta base.',
      winter: 'Solo como alternativa si sobra tiempo.', safety: '',
      links: { readMore: link('Wikipedia', WP('Kirkjufell')) },
      sources: [src('Wikipedia – Kirkjufell', WP('Kirkjufell'), 'wiki')]
    }),
    P({
      id: 'landmannalaugar', name: 'Landmannalaugar (Tierras Altas)', localName: 'Landmannalaugar',
      aliases: ['landmannalaugar', 'tierras altas', 'highlands', 'carretera f'], scope: 'out',
      kind: 'paisaje', region: 'fuera', priority: 'optional', season: 'unavailable',
      lat: 63.9902, lon: -19.0605, nav: 'Landmannalaugar',
      teaser: 'Montañas de riolita de colores en las Tierras Altas.',
      winter: 'Fuera de la ruta: las carreteras F están cerradas en invierno. Tener un 4x4 no permite circular por una pista F cerrada.', safety: '',
      links: { readMore: link('Wikipedia', WP('Landmannalaugar')) },
      sources: [src('Wikipedia – Landmannalaugar', WP('Landmannalaugar'), 'wiki')]
    }),
    P({
      id: 'studlagil', name: 'Cañón Stuðlagil (este)', localName: 'Stuðlagil',
      aliases: ['studlagil'], scope: 'out',
      kind: 'paisaje', region: 'fuera', priority: 'optional', season: 'unavailable',
      lat: 65.1600, lon: -15.3100, nav: 'Stuðlagil',
      teaser: 'Cañón de columnas de basalto en el este de Islandia.',
      winter: 'No encaja en siete jornadas de invierno por el sur.', safety: '',
      links: { readMore: link('Wikipedia', WP('Stuðlagil')) },
      sources: [src('Wikipedia – Stuðlagil', WP('Stuðlagil'), 'wiki')]
    }),
    P({
      id: 'dettifoss', name: 'Cascada Dettifoss (norte)', localName: 'Dettifoss',
      aliases: ['dettifoss', 'norte'], scope: 'out',
      kind: 'cascada', region: 'fuera', priority: 'optional', season: 'unavailable',
      lat: 65.8146, lon: -16.3846, nav: 'Dettifoss',
      teaser: 'Cascada muy caudalosa del norte de Islandia.',
      winter: 'Fuera del alcance de un primer viaje de invierno por el sur.', safety: '',
      links: { readMore: link('Wikipedia', WP('Dettifoss')) },
      sources: [src('Wikipedia – Dettifoss', WP('Dettifoss'), 'wiki')]
    }),
    P({
      id: 'ingolfshofdi', name: 'Ingólfshöfði (frailecillos en verano)', localName: 'Ingólfshöfði',
      aliases: ['ingolfshofdi', 'frailecillos', 'puffins'], scope: 'out',
      kind: 'fauna', region: 'sureste', priority: 'optional', season: 'unavailable',
      lat: 63.8040, lon: -16.6420, nav: 'Ingólfshöfði',
      teaser: 'Cabo donde anidan frailecillos en verano, visitable con excursión estival.',
      winter: 'Fuera de temporada en febrero-marzo.', safety: '',
      links: { readMore: link('Wikipedia', WP('Ingólfshöfði')) },
      sources: [src('Wikipedia – Ingólfshöfði', WP('Ingólfshöfði'), 'wiki')]
    })
  ];
})(typeof window !== 'undefined' ? window : globalThis);
