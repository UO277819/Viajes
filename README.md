# Islandia · invierno 2027

Guía y mapa interactivo para cuatro amigos que preparan su primer viaje de invierno (febrero-marzo de 2027) por el **Círculo Dorado, la costa sur y el sureste hasta Jökulsárlón**. Fechas por confirmar; nada está reservado.

## Cómo abrirla

- **Doble clic en `index.html`.** No hay que instalar nada ni configurar nada al empezar.
- También funciona servida como sitio estático (por ejemplo, GitHub Pages), porque solo usa scripts clásicos con rutas relativas.
- **Requiere conexión** para el mapa (teselas de Esri y Leaflet desde cdnjs), los trazados por carretera (OSRM) y las fotos (Wikimedia Commons). Sin conexión, las fichas, la ruta y los directorios siguen visibles una vez cargada la página, y aparece un aviso de «Mapa no disponible». El mapa **no** funciona sin conexión.

## Qué incluye

| Pestaña | Contenido |
|---|---|
| **Mapa** | Lugares filtrables por zona, tipo e importancia, con búsqueda por nombre islandés, español o alias («avión», «playa de los diamantes», «pingüinos»…). Cada ficha incluye por qué ir, consejos de invierno, precauciones, «Cómo llegar», web oficial, fuentes y fecha de revisión. |
| **Ruta** | **Tu ruta editable** de 7 jornadas y 7 noches, que parte de la ruta sugerida: añadir, quitar, arrastrar y ordenar paradas; elegir alojamiento por noche; carga de cada día (horas de luz, coche y km, visitas, avisos); tiempo de coche entre paradas; «te pilla de camino»; planes A, B y C; navegación en Google Maps. |
| **Alojamientos** | Candidatos para 4 adultos por zona, con lo comprobado en su web y lo pendiente como «Por confirmar». Sin precios calculados. |
| **Alquiler de coches** | Directorio de compañías y comparadores, lista de qué comprobar antes de pagar, tasa por km de 2026, seguros, combustible y aparcamientos. Sin calculadoras. |
| **Apps útiles** | Herramientas imprescindibles, muy útiles y opcionales para seguridad, carreteras, tiempo, auroras, navegación y aparcamientos. |

Siempre visible: el aviso de seguridad invernal y los accesos a **Umferðin** (carreteras), **Vedur** (tiempo y auroras) y **SafeTravel**.

Opciones discretas: lista personal «quiero verlo», puntos propios y copia de seguridad (exportar e importar JSON). Todo se guarda solo en el navegador; no hay cuentas, servidor, cookies ni rastreadores.

## Estructura

```
index.html            Estructura y carga de scripts
css/styles.css        Estilos (escritorio, tableta y móvil)
js/data/viaje.js      Configuración del viaje (fechas, título) y vocabulario
js/data/lugares.js    Lugares, zonas de auroras y servicios (con fuentes)
js/data/alojamientos.js  Bases de pernocta y alojamientos candidatos
js/data/ruta.js       Ruta editorial de 7 jornadas
js/data/recursos.js   Directorios de coches y apps
js/app.js             Interfaz (pestañas, filtros, fichas, galería, copias)
js/plan.js            Tu ruta editable: jornadas, carga del día, sugerencias
js/map.js             Mapa Leaflet, marcadores y trazado OSRM
js/photos.js          Fotos de Wikimedia Commons con créditos
js/search.js          Búsqueda por alias
js/icons.js           Iconos SVG propios
js/utils.js, js/data-roads.js  Utilidades y red de carreteras de respaldo
tools/                Validador de datos y comprobador de enlaces
docs/                 Auditoría, fuentes, enlaces comprobados y capturas
archivo/v1/           Planificador anterior, intacto (mantenimiento)
```

## Mantenimiento

- **Cambiar las fechas o el título:** editar `TRIP` en `js/data/viaje.js`.
- **Validar los datos** (IDs, coordenadas, URL, referencias de la ruta, búsqueda por alias, ausencia de calculadoras): `node tools/validar-datos.js`
- **Comprobar los enlaces:** `node tools/comprobar-enlaces.js` (genera `docs/ENLACES_COMPROBADOS.md`).
- Añadir un lugar: copiar una entrada de `js/data/lugares.js`, con una fuente directa y fecha, y pasar el validador.

## Limitaciones

- La información de temporada es editorial y **no** está en tiempo real. Comprueba carreteras, viento y auroras el mismo día en las fuentes oficiales.
- Los trazados por carretera son orientativos y no indican si una carretera está abierta.
- Las coordenadas son aproximadas; la navegación usa el nombre del aparcamiento.
- Las fotos son de usuarios de Wikimedia Commons tomadas cerca del lugar y pueden ser de otra estación.

## Créditos

Mapas © Esri, HERE, Garmin, OpenStreetMap · [Leaflet](https://leafletjs.com) (BSD-2) · Trazados: [OSRM](https://project-osrm.org) · Fotos: Wikimedia Commons (autor y licencia en cada foto) · Iconos SVG propios.
