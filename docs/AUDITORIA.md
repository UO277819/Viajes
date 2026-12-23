# Auditoría del proyecto y decisiones (v1 → v2)

Fecha: 23-12-2026. Base: encargo `ESPECIFICACION_CLAUDE_CODE_ISLANDIA_2027_ACTUALIZADA.md` (v1.1).

## 1. Estado de partida (inspección antes de editar)

- **Repositorio:** no es un repositorio git. Copia íntegra de la versión anterior guardada en `archivo/v1/` (se abre y funciona igual que antes).
- **Rutas reales:** `index.html` cargaba `css/styles.css` y `js/*.js`, y esos archivos existían en esas rutas. No había rutas rotas. Dependencias externas: Leaflet 1.9.4 y SortableJS 1.15.2 (cdnjs), Google Fonts, teselas de Esri, rutas de OSRM y fotos de Wikimedia Commons.
- **Carga en el navegador:** sin errores de consola (Chrome sin ventana). Capturas de referencia en `docs/capturas/antes-asistente.png` y `antes-escritorio.png`.
- **Persistencia (`localStorage`):** `islandia.plans`, `islandia.current`, `islandia.customActs`, `islandia.customLodging`, `islandia.routes`, `islandia.routegeo` y `islandia.photos`. Exportación e importación JSON de planes.
- **Tamaño:** unas 3.360 líneas en 9 archivos JS y CSS; `app.js` tenía unas 1.100 líneas que mezclaban interfaz, presupuesto, formularios y modales.

## 2. Hallazgos: reutilizar · simplificar · eliminar

| Pieza | Decisión | Motivo |
|---|---|---|
| Leaflet, capas de Esri, OSRM con caché y cola de 1 petición/s, ruta de respaldo por la red de carreteras (`map.js`, `data-roads.js`, `utils.js`) | **Reutilizar** | Funcionan y son el núcleo del mapa. Esri se mantiene porque OpenStreetMap bloquea las peticiones desde `file://` (comprobado). |
| Fotos de Wikimedia Commons (`photos.js`) | **Reutilizar con moderación** | Una sola foto por ficha, con autor y licencia, y galería opcional. Sin foto si falla. Se corrigió una promesa rechazada sin manejar. |
| `utils.js` (escape de HTML, almacenamiento seguro, geografía) | **Reutilizar** | Sin cambios funcionales. |
| `data-activities.js` (≈ 90 actividades) | **Simplificar y auditar** → `js/data/lugares.js` | Se conservan los IDs cuando es razonable. Se eliminan puntuaciones numéricas, precios y la codificación `wy/sy` de acceso. Las zonas fuera de alcance (norte, este, Tierras Altas, Snæfellsnes) quedan ocultas por defecto. |
| Asistente de fechas, ritmo, horas máximas y zonas | **Eliminar** | Sobreparametrización: la guía funciona al abrirse. Las fechas son un texto editable en `js/data/viaje.js`. |
| `planner.js` (generador, optimizador, presupuesto, avisos) | **Eliminar** de la app (queda en `archivo/v1`) | La ruta pasa a ser editorial (`js/data/ruta.js`). `chooseLodging()` elegía hoteles con precios simulados, sin garantizar disponibilidad. |
| Pestaña «Coche y €», combustible, presupuesto, precios por noche | **Eliminar** | Decisión del grupo: sin simulador de costes. |
| `data-lodging.js` (precios orientativos, alojamientos genéricos) | **Sustituir** → `js/data/alojamientos.js` | Fichas cualitativas con lo comprobado en la web de cada alojamiento. Los alojamientos no verificados (Hótel Keflavík, Base Hotel, Magma, Fosshotel Glacier Lagoon, Hótel Rangá y los «genéricos») se archivan y no se muestran. |
| Selector, duplicado y comparador de planes | **Eliminar** de la interfaz | Sobrecarga sin beneficio para el grupo. |
| SortableJS y Google Fonts | **Eliminar** | Ya no hay arrastrar y soltar. Las fuentes del sistema evitan peticiones a terceros. |
| Enlaces de búsqueda en Wikipedia y Wikiviajes | **Sustituir** | URL exactas comprobadas, o ningún enlace si el artículo no existe (Brúarárfoss, Gljúfrabúi, Eldhraun, Vestrahorn…). |
| Puntos propios | **Conservar (discreto)** | Útiles para guardar recomendaciones del grupo. Están en «Añadir un punto propio», en el pie del panel. |
| Exportar e importar JSON | **Conservar como mantenimiento** | En «Copia de seguridad». Incluye también los datos de la versión anterior. |

## 3. Por qué se reescribió `app.js` en vez de recortarlo

Alrededor del 70 % del archivo original eran las piezas que la especificación pide retirar: asistente, presupuesto, comparador, arrastrar y soltar y formularios de coche. Recortarlo habría dejado funciones y callbacks muertos. El nuevo `app.js` reutiliza los patrones que funcionaban: delegación de eventos, galería, exportación e importación, escape de HTML y estado persistido. No hay código sin uso.

## 4. Compatibilidad de datos

- Las claves antiguas (`islandia.*`) **no se modifican ni se reutilizan**. La guía nueva usa `islandia2.favoritos`, `islandia2.puntos`, `islandia2.filtros`, `islandia2.migrado`, `islandia2.rutas` (caché de trazados) e `islandia2.fotos` (caché de fotos).
- La primera vez que se abre, la guía **copia** los puntos propios de `islandia.customActs` a `islandia2.puntos` y deja constancia en `islandia2.migrado`. El original sigue intacto (comprobado con una prueba automatizada).
- «Copia de seguridad → Exportar» guarda los favoritos y puntos nuevos **y** los datos de la versión anterior.
- «Importar» acepta copias de la guía nueva y exportaciones del planificador anterior (de estas solo recupera los puntos propios).
- El planificador anterior sigue disponible en `archivo/v1/index.html`. Comparte el almacenamiento del navegador, así que muestra los planes antiguos.

## 5. Riesgos conocidos

- Las coordenadas son aproximadas. El botón «Cómo llegar» usa el nombre del aparcamiento en Google Maps, más fiable que una coordenada estimada.
- OSRM público y las teselas de Esri requieren conexión y tienen límites de uso.
- La información estacional es editorial y no está conectada a fuentes en tiempo real. Por eso hay enlaces permanentes a Umferðin, Vedur y SafeTravel.

## 6. Funciones de v1 recuperadas (revisión del 23-12-2026)

Tras revisar la versión anterior con el grupo, se recuperan funciones de planificación que la especificación había retirado y que resultan útiles. Se integran sin volver al asistente ni al presupuesto:

| Función de v1 | Cómo vuelve en v2 |
|---|---|
| Plan por días editable (añadir, quitar, mover, arrastrar) | La pestaña **Ruta** es ahora **tu ruta editable** (`js/plan.js`, clave `islandia2.plan`). Parte de la ruta sugerida; se arrastra con SortableJS y también se mueve desde la ficha con «Añadir / Mover a una jornada». |
| Carga de cada día | Horas de luz (amanecer y anochecer para la ventana de fechas elegida), coche y km, tiempo de visitas, barra de carga y avisos de «día sobrecargado» y «más de 4 h de coche». |
| Tiempo de coche entre paradas | Tramo a tramo con OSRM (con un margen invernal de ×1,1) o estimado «≈» por la red de carreteras mientras carga. |
| Viabilidad «desde tu base» | La ficha muestra el desvío que supondría en cada jornada y el tiempo desde las dos bases más cercanas. |
| Actividades no escogidas en el mapa | En Ruta, casilla «Mostrar en el mapa las actividades no incluidas» (en gris). En Mapa, las que ya están en tu ruta llevan un anillo y un icono en la lista. |
| «Te pilla de camino» | Hasta 3 sugerencias por jornada con un desvío de 20 minutos o menos, además de las «sugeridas si queda tiempo». |
| Alojamiento por noche | Selector por jornada; los tiempos se calculan desde el alojamiento elegido. Siempre «sin reservar». |
| Ordenar paradas de un día | Botón «Ordenar paradas» (vecino más cercano + 2-opt con extremos fijos). |
| Puntos propios en el plan | Se pueden añadir a cualquier jornada. |

Siguen retirados por decisión del grupo: asistente de fechas, presupuesto y precios, y planes múltiples con comparador. La copia de seguridad incluye ahora también la ruta.
