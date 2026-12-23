/* =========================================================================
   Alojamientos, puntos de inicio/fin y opciones de coche
   - Los precios son ORIENTATIVOS (€/noche por unidad en temporada baja,
     feb-mar) y cambian mucho: compruébalos y edítalos en la app.
   - cap: personas por unidad (habitación / apartamento / cabaña).
   - gen: opción genérica (buscar apartamentos en esa zona).
   ========================================================================= */
(function (g) {
  const L = (id, n, town, reg, lat, lon, type, cap, p, extra) =>
    Object.assign({ id, n, town, reg, lat, lon, type, cap, p }, extra || {});

  g.LODGING = [
    /* Keflavík / Reykjanes */
    L('l_keflavik_hotel', 'Hótel Keflavík', 'Keflavík', 'reykjanes', 64.0013, -22.5578, 'Hotel', 2, 150),
    L('l_courtyard_kef', 'Courtyard by Marriott Keflavík Airport', 'Reykjanesbær', 'reykjanes', 63.9935, -22.5770, 'Hotel', 2, 170),
    L('l_base_hotel', 'Base Hotel (Ásbrú)', 'Reykjanesbær', 'reykjanes', 63.9690, -22.5900, 'Hotel', 3, 120, { note: 'Económico, a 5 min del aeropuerto.' }),
    L('l_northern_light_inn', 'Northern Light Inn', 'Grindavík', 'reykjanes', 63.8870, -22.4350, 'Hotel', 2, 200, { note: 'Junto a la Laguna Azul. Comprueba el estado de la zona por las erupciones.' }),
    L('l_gen_keflavik', 'Apartamento en Keflavík (genérico)', 'Keflavík', 'reykjanes', 64.0000, -22.5600, 'Apartamento', 4, 180, { gen: true }),

    /* Reikiavik */
    L('l_fosshotel_rvk', 'Fosshotel Reykjavík', 'Reikiavik', 'reykjavik', 64.1450, -21.9110, 'Hotel', 2, 170),
    L('l_hotel_borg', 'Hótel Borg', 'Reikiavik', 'reykjavik', 64.1471, -21.9393, 'Hotel', 2, 280),
    L('l_kex', 'Kex Hostel', 'Reikiavik', 'reykjavik', 64.1460, -21.9200, 'Hostal', 4, 150, { note: 'Habitaciones privadas para 4.' }),
    L('l_gen_rvk', 'Apartamento en el centro de Reikiavik (genérico)', 'Reikiavik', 'reykjavik', 64.1440, -21.9300, 'Apartamento', 4, 230, { gen: true }),

    /* Círculo Dorado */
    L('l_geysir', 'Hótel Geysir', 'Haukadalur', 'circulo', 64.3110, -20.3010, 'Hotel', 2, 260),
    L('l_gullfoss', 'Hótel Gullfoss', 'Brattholt', 'circulo', 64.3200, -20.1500, 'Hotel', 2, 200),
    L('l_efstidalur', 'Efstidalur II (granja)', 'Laugarvatn', 'circulo', 64.2290, -20.5850, 'Granja-hotel', 2, 190, { note: 'Granja con heladería y restaurante.' }),
    L('l_laugarvatn_hostel', 'Héraðsskólinn Laugarvatn', 'Laugarvatn', 'circulo', 64.2160, -20.7330, 'Hostal', 4, 140, { note: 'Antigua escuela con habitaciones familiares.' }),
    L('l_fludir', 'Hótel Flúðir', 'Flúðir', 'circulo', 64.1360, -20.3100, 'Hotel', 2, 190),
    L('l_grimsborgir', 'Hótel Grímsborgir', 'Grímsnes', 'circulo', 64.0590, -20.9250, 'Hotel', 2, 280, { note: 'Tiene apartamentos para 4-6 personas.' }),

    /* Costa sur: Selfoss / Hella / Hvolsvöllur */
    L('l_selfoss', 'Hótel Selfoss', 'Selfoss', 'sur', 63.9360, -20.9970, 'Hotel', 2, 170),
    L('l_gen_selfoss', 'Apartamento en Selfoss (genérico)', 'Selfoss', 'sur', 63.9330, -21.0000, 'Apartamento', 4, 180, { gen: true }),
    L('l_ranga', 'Hótel Rangá', 'Hella', 'sur', 63.7880, -20.3330, 'Hotel', 2, 350, { note: 'Observatorio y servicio de aviso de auroras.' }),
    L('l_stracta', 'Hótel Stracta', 'Hella', 'sur', 63.8370, -20.3940, 'Hotel', 4, 220, { note: 'Tiene apartamentos para 4.' }),
    L('l_arhus', 'Árhús (cabañas junto al río)', 'Hella', 'sur', 63.8300, -20.4000, 'Cabaña', 4, 160),
    L('l_hvolsvollur', 'Hótel Hvolsvöllur', 'Hvolsvöllur', 'sur', 63.7530, -20.2330, 'Hotel', 2, 170),
    L('l_midgard', 'Midgard Base Camp', 'Hvolsvöllur', 'sur', 63.7520, -20.2250, 'Hostal', 4, 160, { note: 'Ambiente aventurero, habitaciones familiares.' }),

    /* Costa sur: Skógar / Vík */
    L('l_skogafoss_hotel', 'Hótel Skógafoss', 'Skógar', 'sur', 63.5290, -19.5060, 'Hotel', 2, 190),
    L('l_skogar_hotel', 'Hótel Skógar', 'Skógar', 'sur', 63.5270, -19.4980, 'Hotel', 2, 200),
    L('l_kria', 'Hótel Kría', 'Vík', 'sur', 63.4196, -18.9958, 'Hotel', 2, 230),
    L('l_vik_hotel', 'Hótel Vík í Mýrdal', 'Vík', 'sur', 63.4200, -19.0020, 'Hotel', 2, 200),
    L('l_puffin_vik', 'Puffin Hotel Vík', 'Vík', 'sur', 63.4180, -19.0080, 'Hotel', 2, 170),
    L('l_katla_hotel', 'Hótel Katla (Höfðabrekka)', 'Vík', 'sur', 63.4380, -18.9150, 'Hotel', 2, 200, { note: 'A 5 km de Vík, con jacuzzis exteriores.' }),
    L('l_gen_vik', 'Apartamento o cabaña en Vík (genérico)', 'Vík', 'sur', 63.4210, -19.0000, 'Apartamento', 4, 220, { gen: true }),

    /* Sureste: Klaustur */
    L('l_hrifunes', 'Hrífunes Guesthouse', 'Hrífunes', 'sureste', 63.6300, -18.4800, 'Guesthouse', 2, 180, { note: 'Aislado y sin luces: genial para auroras.' }),
    L('l_klaustur', 'Hótel Klaustur', 'Kirkjubæjarklaustur', 'sureste', 63.7890, -18.0580, 'Hotel', 2, 190),
    L('l_magma', 'Magma Hotel', 'Kirkjubæjarklaustur', 'sureste', 63.7830, -18.0350, 'Hotel', 2, 330),
    L('l_nupar', 'Fosshotel Núpar', 'Núpar', 'sureste', 63.8400, -17.8100, 'Hotel', 2, 190),
    L('l_gen_klaustur', 'Cabaña en Kirkjubæjarklaustur (genérico)', 'Kirkjubæjarklaustur', 'sureste', 63.7920, -18.0500, 'Cabaña', 4, 170, { gen: true }),

    /* Sureste: Skaftafell / Öræfi / Jökulsárlón */
    L('l_skaftafell_hotel', 'Hótel Skaftafell (Freysnes)', 'Freysnes', 'sureste', 63.9880, -16.8920, 'Hotel', 2, 220),
    L('l_hof1', 'Hof 1 Hotel', 'Hof í Öræfum', 'sureste', 63.9110, -16.6880, 'Hotel', 2, 230),
    L('l_fosshotel_glacier', 'Fosshotel Glacier Lagoon', 'Hnappavellir', 'sureste', 63.9300, -16.5000, 'Hotel', 2, 280),
    L('l_hali', 'Hali Country Hotel', 'Hali', 'sureste', 64.1167, -16.0133, 'Hotel', 2, 200, { note: 'A 15 min de Jökulsárlón.' }),

    /* Sureste: Höfn */
    L('l_smyrlabjorg', 'Hótel Smyrlabjörg', 'Suðursveit', 'sureste', 64.2100, -15.7200, 'Hotel', 2, 180),
    L('l_hofn_hotel', 'Hótel Höfn', 'Höfn', 'sureste', 64.2540, -15.2100, 'Hotel', 2, 190),
    L('l_gen_hofn', 'Apartamento en Höfn (genérico)', 'Höfn', 'sureste', 64.2560, -15.2050, 'Apartamento', 4, 190, { gen: true }),

    /* Oeste y Snæfellsnes */
    L('l_b59', 'Hótel B59', 'Borgarnes', 'oeste', 64.5390, -21.9200, 'Hotel', 2, 200),
    L('l_husafell', 'Hótel Húsafell', 'Húsafell', 'oeste', 64.6990, -20.8690, 'Hotel', 2, 250),
    L('l_budir', 'Hótel Búðir', 'Búðir', 'oeste', 64.8220, -23.3840, 'Hotel', 2, 300),
    L('l_hellnar', 'Fosshotel Hellnar', 'Hellnar', 'oeste', 64.7520, -23.6430, 'Hotel', 2, 230),
    L('l_grundarfjordur', 'Hótel Grundarfjörður', 'Grundarfjörður', 'oeste', 64.9250, -23.2580, 'Hotel', 2, 180),

    /* Norte y Este */
    L('l_kea', 'Hótel Kea', 'Akureyri', 'norte', 65.6830, -18.0890, 'Hotel', 2, 200),
    L('l_fosshotel_myvatn', 'Fosshotel Mývatn', 'Mývatn', 'norte', 65.6400, -16.9550, 'Hotel', 2, 260),
    L('l_herad', 'Hótel Hérað', 'Egilsstaðir', 'este', 65.2640, -14.3950, 'Hotel', 2, 180)
  ];

  /* Puntos de inicio / fin del viaje */
  g.LOCATIONS = [
    { id: 'kef', n: 'Aeropuerto de Keflavík (KEF)', lat: 63.9850, lon: -22.6056 },
    { id: 'rvk', n: 'Reikiavik (centro)', lat: 64.1466, lon: -21.9426 },
    { id: 'rkv', n: 'Aeropuerto de Reikiavik (vuelos internos)', lat: 64.1300, lon: -21.9406 },
    { id: 'aey', n: 'Aeropuerto de Akureyri (AEY)', lat: 65.6600, lon: -18.0727 },
    { id: 'egs', n: 'Aeropuerto de Egilsstaðir (EGS)', lat: 65.2833, lon: -14.4014 },
    { id: 'sey', n: 'Seyðisfjörður (ferry)', lat: 65.2600, lon: -14.0100 }
  ];

  /* Tipos de coche con precio ORIENTATIVO para feb-mar (por día) */
  g.CAR_PRESETS = [
    { name: 'SUV 4x4 compacto (Dacia Duster o similar)', seats: 5, pricePerDay: 70, insurancePerDay: 20,
      notes: 'Justo para 4 personas; con maletas grandes se queda pequeño.' },
    { name: 'SUV 4x4 mediano (Toyota RAV4 / Kia Sportage o similar)', seats: 5, pricePerDay: 100, insurancePerDay: 20,
      notes: 'Recomendado para 4 personas con maletas en invierno.' },
    { name: 'SUV 4x4 grande de 7 plazas (Kia Sorento / Land Cruiser o similar)', seats: 7, pricePerDay: 150, insurancePerDay: 25,
      notes: 'Para 5-7 personas o mucho equipaje.' },
    { name: 'Furgoneta 4x4 de 9 plazas', seats: 9, pricePerDay: 190, insurancePerDay: 30,
      notes: 'Grupos grandes.' },
    { name: 'Turismo 2WD (Toyota Yaris / Corolla o similar)', seats: 5, pricePerDay: 50, insurancePerDay: 15,
      notes: 'Barato, pero en invierno no es recomendable fuera de la carretera 1.' }
  ];

  g.CAR_COMPANIES = [
    ['Blue Car Rental', 'https://www.bluecarrental.is'],
    ['Lotus Car Rental', 'https://www.lotuscarrental.is'],
    ['Go Car Rental', 'https://www.gocarrental.is'],
    ['Hertz Islandia', 'https://www.hertz.is'],
    ['Northbound (comparador)', 'https://northbound.is']
  ];

  g.USEFUL_LINKS = [
    ['Umferdin.is: estado de carreteras en tiempo real', 'https://umferdin.is'],
    ['Safetravel.is: avisos de seguridad y alertas', 'https://safetravel.is'],
    ['Vedur.is: previsión del tiempo', 'https://en.vedur.is'],
    ['Vedur.is: previsión de auroras y nubosidad', 'https://en.vedur.is/weather/forecasts/aurora/'],
    ['Wikiviajes: Islandia', 'https://es.wikivoyage.org/wiki/Islandia'],
    ['Visit Iceland (oficina oficial de turismo)', 'https://www.visiticeland.com'],
    ['Wikiloc: rutas de senderismo en Islandia', 'https://es.wikiloc.com/rutas/senderismo/islandia'],
    ['112 Iceland: emergencias (app oficial)', 'https://www.112.is']
  ];
})(typeof window !== 'undefined' ? window : globalThis);
