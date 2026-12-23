/* =========================================================================
   Zonas de pernocta (bases) y alojamientos candidatos.
   - NADA está reservado ni confirmado. No se muestran precios calculados.
   - Cada campo desconocido es null y la interfaz lo muestra como «Por confirmar».
   - `facts` recoge lo comprobado en la web del establecimiento el 2026-12-23
     (ver docs/FUENTES_Y_VERIFICACIONES.md); `pending` lo que falta comprobar.
   ========================================================================= */
(function (g) {
  'use strict';
  const D = '2026-12-23';
  const booking = q => `https://www.booking.com/searchresults.es.html?ss=${encodeURIComponent(q)}&group_adults=4&no_rooms=1`;
  const gHotels = q => `https://www.google.com/travel/search?q=${encodeURIComponent(q)}`;

  /* Bases: lo que se ve por defecto en el mapa («Dormir en …») */
  g.BASES = [
    { id: 'kef', nav: 'Reykjanesbær, Iceland', name: 'Dormir en Keflavík / Reykjanesbær', short: 'Keflavík', lat: 63.9900, lon: -22.5700, nights: 'Noche de llegada',
      why: 'Llegada nocturna: dormir cerca del aeropuerto evita conducir cansados de madrugada. El coche puede recogerse a la mañana siguiente.' },
    { id: 'selfoss', nav: 'Selfoss, Iceland', name: 'Dormir en Selfoss / Hella', short: 'Selfoss', lat: 63.9360, lon: -20.9970, nights: '1 noche',
      why: 'Al final del Círculo Dorado y al principio de la costa sur: deja la jornada siguiente en buena posición.' },
    { id: 'vik', nav: 'Vík í Mýrdal, Iceland', name: 'Dormir en Vík', short: 'Vík', lat: 63.4200, lon: -19.0060, nights: '1 noche',
      why: 'Pueblo con servicios a mitad de camino entre las cascadas del sur y el sureste.' },
    { id: 'sureste', nav: 'Hof í Öræfum, Iceland', name: 'Dos noches en Hof / Öræfi / Hali', short: 'Hof / Hali', lat: 64.0200, lon: -16.4500, nights: '2 noches',
      why: 'Entre Skaftafell y Jökulsárlón. Dormir dos noches seguidas evita ir con prisas y da dos oportunidades de auroras con cielo oscuro.' },
    { id: 'hvolsvollur', nav: 'Hvolsvöllur, Iceland', name: 'Dormir en Hella / Hvolsvöllur', short: 'Hvolsvöllur', lat: 63.7530, lon: -20.2300, nights: '1 noche',
      why: 'Etapa de regreso pausado: parte el largo trayecto de vuelta y deja margen si cierra alguna carretera.' },
    { id: 'reykjavik', nav: 'Reykjavík, Iceland', name: 'Dormir en Reikiavik', short: 'Reikiavik', lat: 64.1440, lon: -21.9200, nights: '1 noche',
      why: 'Última noche: capital, piscina geotérmica y cerca del aeropuerto para el día de vuelta.' }
  ];

  const S = o => Object.assign({
    capacity4: null, beds: null, bathroom: null, kitchen: null, breakfast: null, parking: null, checkIn: null,
    officialUrl: null, roomsUrl: null, priceNote: null, facts: [], pending: [], verifiedAt: D
  }, o);

  g.STAYS = [
    /* ---------- Keflavík ---------- */
    S({
      id: 'start_hostel', name: 'START Hotel & Hostel', base: 'kef', town: 'Ásbrú (Reykjanesbær)', lat: 63.9720, lon: -22.5660,
      capacity4: 'Sí: habitaciones cuádruples de hotel', beds: null, bathroom: 'Privado (habitaciones de hotel)', kitchen: 'Cocina común (zona hostal)',
      breakfast: 'Bufé desde las 04:00 (de pago o incluido: por confirmar)', parking: null, checkIn: 'Recepción 24 horas',
      officialUrl: 'https://starthostel.is/', roomsUrl: 'https://starthostel.is/rooms',
      advantage: 'Recepción 24 h y desayuno muy temprano: pensado para llegadas nocturnas.',
      drawback: 'Está a unos 8 km de la terminal: hay que resolver el traslado de madrugada si el coche se recoge al día siguiente.',
      facts: ['Recepción 24 horas y desayuno desde las 04:00 (web oficial).', 'Habitaciones dobles, triples y cuádruples con baño propio (web oficial).'],
      pending: ['Disposición de camas de la cuádruple', 'Aparcamiento', 'Coste del taxi o traslado nocturno', 'Disponibilidad y precio para 4 adultos']
    }),
    S({
      id: 'aurora_hotel', name: 'Aurora Hotel Keflavík Airport', base: 'kef', town: 'Aeropuerto de Keflavík', lat: 63.9868, lon: -22.6080,
      capacity4: 'No confirmado para 4 adultos', beds: 'Habitación familiar: dos camas de 150 cm', bathroom: null, kitchen: null,
      breakfast: 'Desayuno temprano (condiciones por confirmar)', parking: null, checkIn: 'Recepción 24 horas (según la especificación del grupo)',
      officialUrl: 'https://www.aurorahotel.is/', roomsUrl: 'https://www.aurorahotel.is/rooms',
      advantage: 'A unos 150 m de la terminal: se llega andando.',
      drawback: 'Su «Family Room» de 4 plazas está pensada para dos adultos y dos niños; con más adultos puede haber suplementos.',
      facts: ['A 150 m de la terminal de KEF (web oficial).', 'Family Room: «up to four guests: two adults and two children» (web oficial).'],
      pending: ['Si admite 4 adultos y con qué suplemento', 'Alternativa de dos habitaciones dobles', 'Disponibilidad y precio']
    }),

    /* ---------- Selfoss ---------- */
    S({
      id: 'selfoss_hostel', name: 'Selfoss Hostel', base: 'selfoss', town: 'Selfoss', lat: 63.9370, lon: -21.0000,
      capacity4: 'Cuádruple de cuatro camas (anunciada)', beds: 'Cuatro camas', bathroom: null, kitchen: null, breakfast: null, parking: null, checkIn: null,
      officialUrl: 'https://selfosshostel.is/',
      advantage: 'Opción de presupuesto ajustado en el centro de Selfoss, con servicios cerca.',
      drawback: 'Hostal: baños y cocina por confirmar.',
      facts: ['Anuncia «Quadruple Room – Four beds» (web oficial).'],
      pending: ['Baño privado o compartido', 'Cocina en la unidad o común', 'Aparcamiento', 'Disponibilidad']
    }),
    S({
      id: 'gesthus_selfoss', name: 'Gesthús Selfoss', base: 'selfoss', town: 'Selfoss', lat: 63.9390, lon: -20.9930,
      capacity4: 'Por confirmar según la categoría (bungalows)', beds: null, bathroom: null, kitchen: null, breakfast: null, parking: null, checkIn: null,
      officialUrl: 'https://gesthus.is/',
      advantage: 'Bungalows y casas de verano en Selfoss: puede haber unidades independientes.',
      drawback: 'No confundir un bungalow para 2–3 personas con capacidad confirmada para 4 adultos.',
      facts: ['La web describe casas de verano, bungalows y camping.'],
      pending: ['Unidad concreta para 4 adultos', 'Cocina', 'Baño', 'Apertura y disponibilidad en invierno']
    }),

    /* ---------- Vík ---------- */
    S({
      id: 'carina', name: 'Guesthouse Carina', base: 'vik', town: 'Vík', lat: 63.4200, lon: -19.0090,
      capacity4: 'Sí: Economy Quad para 4 adultos', beds: 'Cama doble + 2 individuales', bathroom: 'Compartido',
      kitchen: 'Sin fogones: solo una cocina sencilla (según la especificación del grupo)', breakfast: 'Incluido según la ficha de la habitación (confirmar al reservar)',
      parking: 'Sí (según la especificación del grupo)', checkIn: '16:00–21:00 (según la especificación del grupo; confirmar)',
      officialUrl: 'https://guesthousecarina.is/', roomsUrl: 'https://guesthousecarina.is/economy-quad-room/',
      priceNote: 'La especificación del grupo cita una tarifa genérica «desde 205 €/noche» (no es para nuestras fechas y no apareció en el texto de la página al comprobarla).',
      advantage: 'Habitación real para cuatro adultos en el pueblo, con vistas al mar.',
      drawback: 'Baño compartido y sin cocina de fogones.',
      facts: ['Economy Quad: «Sleeps: 4 Adults», «Double + 2x Single», baño «Shared» (web oficial).', '«Breakfast Included: Yes» en la ficha de la habitación (web oficial).'],
      pending: ['Horario de entrada si se llega tarde', 'Precio final para 4 adultos y la fecha elegida']
    }),
    S({
      id: 'hi_vik', name: 'Vík HI Hostel', base: 'vik', town: 'Vík', lat: 63.4195, lon: -19.0040,
      capacity4: 'Habitaciones familiares (capacidad para 4 adultos por confirmar)', beds: null, bathroom: null, kitchen: 'Cocina para huéspedes',
      breakfast: null, parking: null, checkIn: null,
      officialUrl: 'https://www.hostel.is/en/hostels/hi-vik',
      advantage: 'Hostal con cocina: permite cenar barato.',
      drawback: 'Su web menciona un cierre en enero y una estancia mínima de 2 noches: comprobar si afecta a las fechas buscadas.',
      facts: ['Cocina, ropa de cama y habitaciones familiares (web oficial).', 'Abierto todo el año salvo del 5 al 31 de enero; aparece «minimum stay 2 nights» (web oficial).'],
      pending: ['Si la estancia mínima aplica en marzo', 'Habitación para 4 adultos', 'Baño', 'Disponibilidad']
    }),

    /* ---------- Sureste ---------- */
    S({
      id: 'hof_adventure', name: 'Adventure Hotel Hof', base: 'sureste', town: 'Hof í Öræfum', lat: 63.9110, lon: -16.6880,
      capacity4: 'Por confirmar (habitaciones familiares mencionadas por el grupo)', beds: null, bathroom: null, kitchen: null, breakfast: null, parking: null, checkIn: null,
      officialUrl: null,
      advantage: 'Bien situado entre Skaftafell y Jökulsárlón: puede ahorrar conducción.',
      drawback: 'Web oficial sin verificar: solo enlace de búsqueda.',
      facts: [],
      pending: ['Web oficial', 'Capacidad para 4 adultos', 'Cocina y desayuno', 'Disponibilidad']
    }),
    S({
      id: 'skyrhusid', name: 'Skyrhúsið Guesthouse', base: 'sureste', town: 'Hali', lat: 64.1160, lon: -16.0150,
      capacity4: 'Sí: habitación cuádruple', beds: null, bathroom: 'Compartido', kitchen: 'Cocina compartida equipada',
      breakfast: 'No incluido', parking: null, checkIn: null,
      officialUrl: 'https://skyrhusid.is/', roomsUrl: 'https://skyrhusid.is/room/quadruple-room/',
      priceNote: 'La especificación del grupo cita «desde 30.000 ISK» por cuádruple (no es una tarifa para nuestras fechas; no apareció en el texto de la página al comprobarla).',
      advantage: 'Muy interesante para dos noches: cocina para cenar y cielo oscuro para auroras.',
      drawback: 'Baño compartido; Hali está algo más lejos de Skaftafell que Hof.',
      facts: ['«Quadruple Room With Shared Bathroom», «Shared Kitchen», «No Breakfast Included» (web oficial).'],
      pending: ['Disposición de camas', 'Aparcamiento', 'Precio y disponibilidad para 4 adultos']
    }),
    S({
      id: 'hali_hotel', name: 'Hali Country Hotel', base: 'sureste', town: 'Hali', lat: 64.1175, lon: -16.0110,
      capacity4: 'Por confirmar: apartamentos de hasta 5 con cocina, o dos habitaciones', beds: null, bathroom: null, kitchen: 'Apartamentos con cocina (según la especificación del grupo)',
      breakfast: null, parking: null, checkIn: null,
      officialUrl: null,
      advantage: 'Junto a Jökulsárlón; abierto todo el año según la especificación del grupo.',
      drawback: 'Al comprobar la URL de su web de alojamiento, redirigió a un sitio ajeno sospechoso: no se enlaza hasta verificar el dominio correcto.',
      facts: [],
      pending: ['Dominio oficial correcto', 'Apartamento o dos habitaciones para 4 adultos', 'Disponibilidad']
    }),

    /* ---------- Hella / Hvolsvöllur ---------- */
    S({
      id: 'midgard', name: 'Midgard Base Camp', base: 'hvolsvollur', town: 'Hvolsvöllur', lat: 63.7520, lon: -20.2250,
      capacity4: 'Habitaciones familiares para 4 (según categoría)', beds: 'Según categoría (camas y literas)', bathroom: 'Privado o compartido según la categoría',
      kitchen: null, breakfast: null, parking: null, checkIn: null,
      officialUrl: 'https://midgardbasecamp.is/', roomsUrl: 'https://midgardbasecamp.is/room-types/',
      advantage: 'Ambiente de hostal con habitaciones familiares en el punto de regreso.',
      drawback: 'Hay que elegir bien la categoría para tener baño privado.',
      facts: ['Lista «Family Room, Private Bathroom» y «Family room, Shared Bathrooms» (web oficial).'],
      pending: ['Capacidad de 4 adultos en la categoría elegida', 'Cocina', 'Hora de entrada']
    }),
    S({
      id: 'hotel_hvolsvollur', name: 'Hótel Hvolsvöllur', base: 'hvolsvollur', town: 'Hvolsvöllur', lat: 63.7530, lon: -20.2330,
      capacity4: 'Por confirmar', beds: null, bathroom: null, kitchen: null, breakfast: null, parking: null, checkIn: null,
      officialUrl: 'https://www.hotelhvolsvollur.is/',
      advantage: 'Segunda opción en la misma base del regreso.',
      drawback: 'Solo se ha comprobado que la web existe; ninguna condición verificada.',
      facts: ['La web oficial carga (título «Home page of Hotel Hvolsvöllur»).'],
      pending: ['Habitación para 4 adultos o dos dobles', 'Baño, cocina y desayuno', 'Disponibilidad']
    }),

    /* ---------- Reikiavik ---------- */
    S({
      id: 'kex', name: 'KEX Hostel', base: 'reykjavik', town: 'Reikiavik (centro)', lat: 64.1458, lon: -21.9205,
      capacity4: 'Sí: habitación privada de 4 camas', beds: 'Cama doble + litera', bathroom: 'Compartido', kitchen: 'Cocinas comunes equipadas',
      breakfast: null, parking: null, checkIn: null,
      officialUrl: 'https://www.kexrvk.is/hostel', roomsUrl: 'https://www.kexrvk.is/services-amenities',
      advantage: 'Céntrico y con ambiente; cocinas comunes en cada planta.',
      drawback: 'Litera y baño compartido: valorar si a todos les encaja.',
      facts: ['Habitación privada con «a double bed and a bunk bed for 2» (web oficial).', 'Cocinas compartidas en las plantas de huéspedes (web oficial).'],
      pending: ['Aparcamiento cercano', 'Disponibilidad']
    }),
    S({
      id: 'hi_dalur', name: 'Reykjavík Dalur HI Hostel', base: 'reykjavik', town: 'Reikiavik (Laugardalur)', lat: 64.1430, lon: -21.8760,
      capacity4: 'Habitaciones privadas (configuración para 4 por confirmar)', beds: null, bathroom: null, kitchen: 'Cocina para huéspedes',
      breakfast: null, parking: 'Aparcamiento gratuito', checkIn: null,
      officialUrl: 'https://www.hostel.is/en/hostels/reykjavik-dalur-hi-hostel',
      advantage: 'Aparcamiento gratis y al lado de Laugardalslaug, la mayor piscina geotérmica de la ciudad. Práctico con coche.',
      drawback: 'Algo más lejos del centro histórico.',
      facts: ['«free parking», «guest kitchen» y cercanía a Laugardalslaug (web oficial).'],
      pending: ['Habitación para 4 adultos', 'Baño', 'Disponibilidad']
    })
  ];

  g.STAYS.forEach(s => {
    s.bookingUrl = booking(`${s.name}, ${s.town}, Iceland`);
    s.googleUrl = gHotels(`${s.name} ${s.town} Iceland`);
  });

  g.COMPARE_PLATFORMS = [
    { name: 'Google Hotels', url: 'https://www.google.com/travel/hotels', note: 'Contrastar el mismo alojamiento y fechas en distintos canales.' },
    { name: 'Booking.com', url: 'https://www.booking.com/', note: 'Filtrar 4 adultos, camas, aparcamiento, cancelación, cocina y precio final.' },
    { name: 'Airbnb', url: 'https://www.airbnb.es/', note: 'Apartamentos o cabañas completos; incluir limpieza y comisiones en el total.' },
    { name: 'Web del alojamiento', url: null, note: 'Preferible si el precio final es igual o mejor y las condiciones son claras. No siempre es más barato.' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
