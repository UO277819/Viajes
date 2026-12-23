/* =========================================================================
   Ruta editorial de referencia: 7 jornadas, 7 noches, sin fechas fijas.
   Es una hipótesis de trabajo, no una reserva. Los ids de `main` y `extra`
   apuntan a PLACES; `base` a BASES (dónde se duerme al acabar la etapa).
   ========================================================================= */
(function (g) {
  'use strict';
  g.ROUTE = {
    intro: 'Unos 9 días de calendario, 7 jornadas de actividad y 7 noches de alojamiento, siempre según la hora real de llegada y de vuelta. Los tiempos dependen de la luz, el viento, la nieve y los cierres de carreteras.',
    rules: [
      'Plan A: carreteras abiertas, se hacen las paradas prioritarias.',
      'Plan B: si hace mal tiempo, visitas cercanas o interiores.',
      'Plan C: no salir del alojamiento o de una zona segura y reprogramar.',
      'Nunca cruzar el país de madrugada para recuperar un punto turístico, ni usar pistas F como atajo.'
    ],
    shorterTrip: 'Si el viaje acaba siendo más corto, se recortan actividades secundarias o el alcance del sureste, no los márgenes de conducción segura.',
    stages: [
      {
        id: 'n0', label: 'Llegada', title: 'Llegada a Keflavík', zone: 'Keflavík',
        summary: 'Llegar, recoger el equipaje y dormir. Evitar conducir cansados de madrugada.',
        main: ['serv_kef'], extra: [], base: 'kef', from: null,
        warning: 'Elige un alojamiento con recepción nocturna y un traslado sencillo desde la terminal.',
        planB: '—', planC: '—'
      },
      {
        id: 'j1', label: 'Jornada 1', title: 'Círculo Dorado', zone: 'Círculo Dorado',
        summary: 'Recoger el coche y hacer el clásico Círculo Dorado en su orden natural.',
        main: ['thingvellir', 'geysir', 'gullfoss'], extra: ['kerid', 'bruarafoss', 'secret_lagoon'], base: 'selfoss', from: 'kef',
        warning: 'Kerið, Brúarárfoss o un baño termal solo si hay tiempo y los accesos lo permiten. Con poca luz, prioriza los tres principales.',
        planB: 'Si el viento o la nieve complican el día: Þingvellir y Geysir, y terminar en Secret Lagoon o Fontana.',
        planC: 'Ir directamente a Selfoss por la carretera 1 si las carreteras del interior están cerradas.'
      },
      {
        id: 'j2', label: 'Jornada 2', title: 'Costa sur hasta Vík', zone: 'Costa sur occidental → Vík',
        summary: 'Las grandes cascadas del sur y la playa negra.',
        main: ['seljalandsfoss', 'skogafoss', 'reynisfjara', 'vik_pueblo'], extra: ['gljufrabui', 'kvernufoss', 'avion_dc3', 'solheimajokull', 'dyrholaey'], base: 'vik', from: 'selfoss',
        warning: 'Gljúfrabúi, Kvernufoss y el avión DC-3 consumen tiempo: no caben todas. En Reynisfjara, lejos de la orilla.',
        planB: 'Con mal tiempo: cascadas junto a la carretera y Lava Centre o Museo de Skógar como plan interior.',
        planC: 'Quedarse en Hella o Hvolsvöllur si cierran la carretera 1 hacia Vík.'
      },
      {
        id: 'j3', label: 'Jornada 3', title: 'De Vík al sureste', zone: 'Vík → sureste',
        summary: 'Campo de lava, cañón y llegada a Skaftafell.',
        main: ['eldhraun', 'fjadrargljufur', 'skaftafell'], extra: ['klaustur', 'svartifoss', 'skaftafellsjokull', 'hofskirkja'], base: 'sureste', from: 'vik',
        warning: 'Fjaðrárgljúfur solo si está abierto. No hagas senderos helados por obligación. Llena el depósito: entre Vík y Skaftafell hay pocos servicios.',
        planB: 'Si Svartifoss está helado, el paseo llano a Skaftafellsjökull.',
        planC: 'Con viento fuerte en el arenal de Mýrdalssandur, esperar en Vík o Kirkjubæjarklaustur.'
      },
      {
        id: 'j4', label: 'Jornada 4', title: 'Región de Vatnajökull', zone: 'Jökulsárlón',
        summary: 'Lagunas glaciares, Diamond Beach y una excursión guiada opcional. Segunda noche en la misma base.',
        main: ['jokulsarlon', 'diamond_beach', 'fjallsarlon'], extra: ['crystal_icecave', 'skaftafell_hike', 'stokksnes'], base: 'sureste', from: 'sureste',
        warning: 'Cuevas de hielo y caminatas por glaciar solo con operador cualificado y según condiciones. Stokksnes solo con buen tiempo: suma muchos kilómetros.',
        planB: 'Si se cancela la excursión: lagunas y playa en una mañana tranquila.',
        planC: 'Quedarse en la base: es el día con más margen del viaje.'
      },
      {
        id: 'j5', label: 'Jornada 5', title: 'Regreso pausado', zone: 'Sureste → Hella / Hvolsvöllur',
        summary: 'Día colchón: recuperar paradas pendientes del sur o cubrir un día perdido por el tiempo.',
        main: ['dyrholaey', 'solheimajokull'], extra: ['kvernufoss', 'gljufrabui', 'avion_dc3', 'lava_centre'], base: 'hvolsvollur', from: 'sureste',
        warning: 'Es el trayecto más largo: si cierran carreteras, invierte el orden o quédate en la base del sureste una noche más.',
        planB: 'Paradas cortas junto a la carretera 1.',
        planC: 'Permanecer en la base y reorganizar los dos últimos días.'
      },
      {
        id: 'j6', label: 'Jornada 6', title: 'Hacia Reikiavik', zone: 'Sur → Reikiavik',
        summary: 'Capital, paseo y piscina geotérmica local.',
        main: ['reykjavik_centro', 'piscinas_rvk'], extra: ['kerid', 'urridafoss', 'sky_lagoon'], base: 'reykjavik', from: 'hvolsvollur',
        warning: 'Si sobran horas, zona occidental próxima. Nunca los fiordos del este.',
        planB: 'Museos, Harpa y piscinas: Reikiavik funciona bien con mal tiempo.',
        planC: 'Si la carretera de Hellisheiði está cerrada, esperar en Selfoss o Hveragerði.'
      },
      {
        id: 'j7', label: 'Jornada 7', title: 'Reykjanes y vuelta', zone: 'Reikiavik / Reykjanes → KEF',
        summary: 'Lugares de Reykjanes si están abiertos, o actividades en la ciudad; devolución del coche.',
        main: ['puente_continentes', 'gunnuhver', 'serv_kef'], extra: ['blue_lagoon', 'seltun'], base: null, from: 'reykjavik',
        warning: 'Sin nueva noche si el vuelo sale pasada la medianoche. Confirma la hora de devolución del coche, la facturación y el horario real antes de fijar la última etapa. Reykjanes depende de la situación volcánica.',
        planB: 'Quedarse en Reikiavik hasta la hora de ir al aeropuerto.',
        planC: 'Ir directamente al aeropuerto con mucho margen.'
      }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
