# Guía de Islandia · notas para Claude Code

Este archivo prevalece sobre el `CLAUDE.md` de la carpeta superior, que pertenece a otro proyecto (preparación de una entrevista).

- **Producto:** guía y mapa estático (HTML + CSS + JS clásico + Leaflet), sin backend, build ni dependencias npm. Se abre con doble clic en `index.html`.
- **Idioma:** español en la interfaz y en las respuestas.
- **Comprobar tras cada cambio:** `node tools/validar-datos.js` (debe dar 0 errores) y `node tools/comprobar-enlaces.js` si se tocan URL.
- **Datos:** en `js/data/*.js`. No inventar datos: si algo no está comprobado, usar `null` (la interfaz muestra «Por confirmar») y anotarlo en `docs/FUENTES_Y_VERIFICACIONES.md`.
- **No añadir:** asistentes de fechas, presupuestos, calculadoras, buscadores de vuelos, reservas, rastreadores ni estados «abierto ahora» sin una fuente oficial en tiempo real.
- **Almacenamiento:** claves `islandia2.*` (la ruta editable está en `islandia2.plan`, gestionada por `js/plan.js`). No tocar las claves `islandia.*` de la versión anterior (`archivo/v1`).
- **Seguridad:** todo texto va escapado con `U.esc`; las URL externas solo se aceptan si son `https` (`safeUrl`) y se abren con `rel="noopener noreferrer"`.
