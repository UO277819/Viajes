# Fuentes y verificaciones

Comprobaciones hechas el **23-12-2026** con descarga directa de cada página: estado HTTP, título y búsqueda de las frases clave en el texto. El listado completo de URL está en [ENLACES_COMPROBADOS.md](ENLACES_COMPROBADOS.md) y se regenera con `node tools/comprobar-enlaces.js`.

Niveles de fuente (sección 12.1 de la especificación): **A** operativa oficial · **B** institucional o empresa propietaria · **C** guías colaborativas · **D** experiencias de viajeros (no se usan como evidencia).

## 1. Afirmaciones comprobadas en el contenido de la página

| Afirmación en la guía | Fuente (nivel) | Resultado |
|---|---|---|
| DC-3 de Sólheimasandur: 1973, aparcamiento junto a la carretera 1, prohibido acceder en coche, casi una hora a pie por trayecto | south.is/…/solheimasandur (B) | Encontrado: «In 1973 a DC-3 US Navy plane…», «driving to the wreck is forbidden… parking place by the main road #1», «Each way takes a little less t[han an hour]». |
| Frailecillos: de mayo a mediados de agosto | visiticeland.com/article/meet-the-peculiar-puffins-in-iceland (B) | Encontrado: «from May through mid-August». |
| Tasa por kilómetro: 6,95 ISK/km para turismos y SUV de hasta 3.500 kg | island.is/en/kilometer-fee/… (A) | Encontrado: «ISK 6.95 per kilometer for general passenger cars and SUVs/Jeeps…» y la tabla «0 – 3.500 → 6,95». |
| Blue Car Rental: 1.770 ISK por día de alquiler desde el 1-1-2027 | bluecarrental.is/es/informacion-util/peajes (B, proveedor) | Encontrado: «1.770 ISK al día … a partir del 1 de enero de 2027». |
| START: recepción 24 h, desayuno desde las 04:00, cuádruples con baño propio | starthostel.is y /rooms (B) | Encontrado. |
| Aurora Hotel: a 150 m de la terminal; Family Room «two adults and two children» | aurorahotel.is y /rooms (B) | Encontrado. Por eso **no** se presenta como opción confirmada para 4 adultos. |
| Selfoss Hostel: cuádruple de cuatro camas | selfosshostel.is (B) | Encontrado. |
| Guesthouse Carina: Economy Quad para 4 adultos, cama doble + 2 individuales, baño compartido, «Breakfast Included: Yes» | guesthousecarina.is/economy-quad-room (B) | Encontrado. **No** se encontraron en el texto el «desde 205 €», la cocina ni el horario de entrada: se muestran como datos de la especificación del grupo, pendientes de confirmar. |
| Vík HI Hostel: cocina, habitaciones familiares; cerrado del 5 al 31 de enero; «minimum stay 2 nights» | hostel.is/en/hostels/hi-vik (B) | Encontrado. No queda claro si la estancia mínima aplica en marzo: pendiente. |
| Skyrhúsið: cuádruple con baño compartido, cocina compartida, sin desayuno | skyrhusid.is/room/quadruple-room (B) | Encontrado. **No** se encontró «30.000 ISK» en el texto: pendiente. |
| Midgard: habitaciones familiares con baño privado y con baño compartido | midgardbasecamp.is/room-types (B) | Encontrado. |
| KEX: privada con «a double bed and a bunk bed for 2»; cocinas compartidas | kexrvk.is/hostel y /services-amenities (B) | Encontrado. |
| Reykjavík Dalur HI: aparcamiento gratuito, cocina, junto a Laugardalslaug | hostel.is/…/reykjavik-dalur-hi-hostel (B) | Encontrado. |

## 2. Incidencias detectadas

- **Hali Country Hotel:** la URL `hali.is/accommodation/` que daba la especificación **redirigió a un sitio ajeno de apuestas** al comprobarla. No se enlaza: solo hay búsqueda en Booking y Google Hotels hasta verificar el dominio correcto.
- **Adventure Hotel Hof:** sin web oficial verificada. Solo hay enlaces de búsqueda.
- **Árhús (Hella):** su web no respondió. No se incluye.
- **Hótel Hvolsvöllur:** solo se ha comprobado que la web existe. Todas sus condiciones están «Por confirmar». Se añade para que la base de Hvolsvöllur tenga dos candidatos.
- **Blue Lagoon y Northbound:** responden 403 (protección anti-bots). Funcionan en un navegador normal, pero no se han podido comprobar automáticamente.
- **Wikipedia:** no existen artículos en inglés de Brúarárfoss, Gljúfrabúi, Eldhraun, Skaftafellsjökull, Svínafellsjökull, Vestrahorn ni Sólheimasandur. Esas fichas no llevan enlace de Wikipedia. Los artículos enlazados se comprobaron con la API REST de Wikimedia.
- **Wikitravel:** responde 403 a la comprobación automática. No se enlaza en las fichas.
- **Visit Iceland, información volcánica:** el 23-12-2026 su título era «No ongoing volcanic eruption in Iceland». Es un dato operativo, así que la guía no lo muestra y remite a la fuente para consultarla el día del viaje.

## 3. Datos aproximados o editoriales (no verificados como hechos)

- **Coordenadas:** aproximadas (WGS84) para situar el lugar en el mapa. El botón «Cómo llegar» abre Google Maps con el **nombre del aparcamiento o acceso**, no con la coordenada. Las coordenadas exactas de los aparcamientos siguen pendientes.
- **Tiempos de visita:** estimaciones orientativas a pie. No son compromisos ni incluyen el coche.
- **Clasificación de temporada** («Visitable si accesos y clima lo permiten», «Precauciones especiales»…): valoración editorial, **no** una alerta en tiempo real.
- **Kilómetros por etapa:** distancia del trazado de OSRM (forma de la carretera). No indica que la carretera esté abierta ni el tiempo real en invierno.
- **Zonas de auroras:** círculos aproximados, sin pines en fincas privadas, playas ni arcenes. No hay porcentajes de probabilidad.

## 4. Pendientes de verificación (prioridad)

1. Precio final y disponibilidad de cada alojamiento **con 4 adultos y las fechas elegidas**: requiere fechas definitivas.
2. Dominio oficial de Hali Country Hotel y de Adventure Hotel Hof.
3. Si la estancia mínima de 2 noches de Vík HI aplica en marzo.
4. Coordenadas exactas de los aparcamientos de los lugares imprescindibles.
5. Operadores de cueva de hielo, caminata por glaciar y tour de auroras (autorización, equipo, punto de encuentro, cancelación) antes de añadir botones «Reservar».
6. Sucursales y horarios concretos de supermercados y gasolineras en Selfoss, Vík y Kirkjubæjarklaustur.
7. Revisar de nuevo, en las semanas previas al viaje, el estado volcánico de Reykjanes y Blue Lagoon, los cierres de senderos (Fjaðrárgljúfur, Svartifoss) y las tarifas de aparcamiento de Parka.
