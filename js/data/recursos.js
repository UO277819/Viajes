/* =========================================================================
   Directorios estáticos: alquiler de coches y apps útiles.
   Sin calculadoras, sin presupuestos y sin reservas integradas.
   Enlaces comprobados (carga y título) el 2026-12-23.
   ========================================================================= */
(function (g) {
  'use strict';

  g.CARS = {
    intro: 'Para cuatro adultos con ropa de invierno y maletas: un SUV/4x4 de 5 plazas con buen maletero. Compara un Dacia Duster o similar con un SUV algo más amplio. El 4x4 ayuda, pero no elimina el hielo.',
    pickup: 'Si se llega de noche a Keflavík y se duerme cerca, recoger el coche a la mañana siguiente evita conducir cansados. Para un vuelo que sale pasada la medianoche, comprueba si se puede devolver la tarde o noche anterior según el horario del contrato. El alquiler se cuenta por bloques y condiciones del proveedor, no por días de viaje.',
    providers: [
      { name: 'Blue Car Rental', url: 'https://www.bluecarrental.is/', why: 'Empresa local con documentación en español; publica cómo cobra la tasa por kilómetro desde 2027.', check: 'Total final, restricciones por edad y coberturas incluidas.' },
      { name: 'Zero Car Rental', url: 'https://www.zerocar.is/', why: 'Su fórmula se basa en seguros con franquicia cero.', check: 'Exclusiones reales y cómo calcula la tasa por kilómetro; no asumir «cero riesgo».' },
      { name: 'Lotus Car Rental', url: 'https://www.lotuscarrental.is/', why: 'Empresa local; útil para comparar la misma clase de coche y cobertura.', check: 'Garantía retenida, conductor adicional y asistencia 24/7.' },
      { name: 'Go Car Rental', url: 'https://www.gocarrental.is/', why: 'Empresa local a contrastar.', check: 'Clase de coche, equipamiento de invierno, depósito y seguro.' },
      { name: 'Northbound', url: 'https://northbound.is/', why: 'Comparador con varios proveedores.', check: 'Qué empresa firma el contrato, sus condiciones y los cobros que se hacen fuera del comparador.' },
      { name: 'Hertz Iceland', url: 'https://www.hertz.is/', why: 'Referencia adicional si una oferta concreta es competitiva.', check: 'Cómo repercute el kilometraje y las tasas administrativas.' }
    ],
    checklist: [
      'Clase de coche exacta (SUV/4x4, 5 plazas) y capacidad del maletero.',
      'Neumáticos de invierno incluidos.',
      'Depósito o garantía retenida en la tarjeta.',
      'Franquicia (excess) de cada seguro.',
      'Seguros: colisión, robo, grava (GP), arena y ceniza (SAAP), cristales, ruedas, bajos y daños por viento en las puertas.',
      'Kilometraje incluido y cómo se cobra la tasa islandesa por kilómetro.',
      'Política de combustible: cómo se entrega y se devuelve, tipo de combustible y recargos.',
      'Edad mínima, antigüedad del permiso y suplementos por conductor joven o adicional.',
      'Asistencia en carretera, grúa y qué hacer si se avería.',
      'Horario de recogida y devolución, y recargos fuera de horario.',
      'Limpieza, cancelación y precio final del contrato (no solo el precio por día del anuncio).'
    ],
    kmFee: {
      what: 'Desde la reforma de 2026, Islandia cobra una tasa por kilómetro recorrido. Según Ísland.is, son 6,95 ISK por kilómetro para turismos y SUV de hasta 3.500 kg; los vehículos más pesados tienen otras tarifas.',
      why: 'Cada empresa de alquiler la repercute a su manera: por kilómetro, como cuota diaria o incluida. Hay que mirarlo en el contrato antes de comparar precios.',
      official: { label: 'Ísland.is – tasa por kilómetro', url: 'https://island.is/en/kilometer-fee/fee-for-vehicles-under-10-tonnes' },
      example: 'Blue Car Rental publica una cuota propia de 1.770 ISK por día de alquiler a partir del 1 de enero de 2027, pagada por adelantado. Es solo un ejemplo: no significa que otras empresas cobren lo mismo ni que salga más barato.',
      exampleLink: { label: 'Blue Car Rental – peajes y tasas', url: 'https://www.bluecarrental.is/es/informacion-util/peajes/' }
    },
    insurance: 'Revisa la franquicia de cada cobertura y qué queda excluido. «Todo riesgo» no significa «todo incluido»: en Islandia son habituales los daños por grava, arena y ceniza, y por viento al abrir las puertas.',
    fuel: 'Pregunta cómo se entrega y se devuelve el depósito y si hay recargos por repostar. En muchas gasolineras se paga en el surtidor con tarjeta y PIN, y en zonas remotas hay pocas. Nunca des por hecho que el combustible está incluido salvo que lo diga el contrato.',
    parking: {
      text: 'Algunos aparcamientos de lugares naturales cobran por matrícula, a veces con cámaras, y puede haber recargos si no se paga a tiempo. Entrar al lugar y pagar el aparcamiento son cosas distintas. Comprueba el método de pago y qué hacer con un coche de alquiler.',
      links: [
        { label: 'Parka (pago de aparcamientos)', url: 'https://parka.app/' },
        { label: 'Parka – Jökulsárlón', url: 'https://parka.is/pay/jokulsarlon/' },
        { label: 'Parka – Skaftafell', url: 'https://parka.is/pay/skaftafell/' },
        { label: 'Parka – Reynisfjara', url: 'https://www.parka.is/pay/reynisfjara/' }
      ]
    }
  };

  /* store: true solo si se ha verificado que es una app instalable con página oficial */
  g.APPS = [
    { group: 'Imprescindibles', items: [
      { name: 'SafeTravel / ICE-SAR', what: 'Alertas de seguridad, consejos para conducir y la posibilidad de dejar un plan de viaje. Consúltala antes de cada salida.', type: 'Web y app oficial',
        links: [['Web', 'https://safetravel.is/'], ['App', 'https://safetravel.is/safetravel-app/'], ['Plan de viaje', 'https://safetravel.is/travel-plans/'], ['En español', 'https://safetravel.is/es/']] },
      { name: 'Umferðin (Vegagerðin)', what: 'Estado oficial de las carreteras, avisos y cierres. Consúltala el mismo día: la ruta dibujada semanas antes no sirve.', type: 'Web adaptada a móvil',
        links: [['Abrir', 'https://umferdin.is/en']] },
      { name: 'Vedur (Icelandic Met Office)', what: 'Tiempo, viento, alertas y previsión de nubosidad y auroras. Se usa como web; no se ha verificado una app oficial.', type: 'Web adaptada a móvil',
        links: [['Tiempo', 'https://en.vedur.is/'], ['Auroras', 'https://en.vedur.is/weather/forecasts/aurora/'], ['Cómo leer la previsión', 'https://en.vedur.is/weather/articles/nr/2588']] },
      { name: '112 Iceland', what: 'Emergencias. La app ayuda a enviar tu ubicación; el 112 funciona siempre como teléfono de emergencias.', type: 'App oficial',
        links: [['App 112', 'https://www.112.is/en/112-appid'], ['Web', 'https://www.112.is/en']] },
      { name: 'Google Maps y mapas descargados', what: 'Navegar hasta los aparcamientos exactos. Descarga la zona antes del viaje por si te quedas sin datos; el mapa sin conexión no sustituye a la información de carreteras en vivo.', type: 'App',
        links: [['Google Maps', 'https://maps.google.com/'], ['Cómo descargar mapas', 'https://support.google.com/maps/answer/6291838?hl=es']] }
    ] },
    { group: 'Muy útiles', items: [
      { name: 'Parka', what: 'Pagar aparcamientos turísticos por matrícula. Revisa las zonas y normas de cada sitio.', type: 'App y web',
        links: [['Abrir', 'https://parka.app/']] },
      { name: 'EasyPark Iceland', what: 'Aparcamiento en zonas urbanas y otras localidades donde opera. Compara sus comisiones con pagar directamente.', type: 'App y web',
        links: [['Abrir', 'https://www.easypark.com/en-is/where-to-park']] },
      { name: 'Google Traductor', what: 'Carteles y frases; muchos servicios atienden en inglés. No sustituye las instrucciones oficiales de seguridad.', type: 'App y web',
        links: [['Abrir', 'https://translate.google.com/']] },
      { name: 'Visit Iceland', what: 'Información turística oficial para contrastar lugares y descubrir servicios.', type: 'Web',
        links: [['Web', 'https://www.visiticeland.com/es/'], ['Mapa', 'https://map.visiticeland.com/']] },
      { name: 'Piscinas municipales de Reikiavik', what: 'Baños geotérmicos a precio municipal, alternativa económica a los grandes balnearios. Precios y horarios actualizados en su web.', type: 'Web',
        links: [['Tarifas', 'https://reykjavik.is/en/swimming-pools/fees']] }
    ] },
    { group: 'Opcionales', items: [
      { name: 'Apps de aviso de auroras', what: 'Hay apps de terceros que avisan de actividad auroral. Verifica editor, tienda oficial y privacidad antes de instalar. Nunca sustituyen al mapa de nubosidad de Vedur ni predicen con un mes de antelación.', type: 'Pendiente de elegir', links: [] },
      { name: 'Splitwise / Tricount', what: 'Repartir gastos del grupo, si os resulta útil. Esta guía no gestiona gastos.', type: 'Apps externas',
        links: [['Splitwise', 'https://www.splitwise.com/'], ['Tricount', 'https://www.tricount.com/']] },
      { name: 'Organic Maps', what: 'Navegación alternativa sin conexión con datos de OpenStreetMap. Solo si queréis un segundo navegador.', type: 'App',
        links: [['Web oficial', 'https://organicmaps.app/']] },
      { name: 'Comparadores de alojamiento', what: 'Páginas externas para consultar, sin integrar cuentas personales.', type: 'Webs',
        links: [['Google Hotels', 'https://www.google.com/travel/hotels'], ['Booking', 'https://www.booking.com/'], ['Airbnb', 'https://www.airbnb.es/']] }
    ] }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
