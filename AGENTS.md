# AGENTS.md

## Proyecto
Calendario de eventos: crear, editar, eliminar y archivar tareas ya completadas.
La única especificación de producto es `README.md`; léelo antes de cambiar el alcance.

## Stack y toolchain
- JavaScript vanilla, HTML, CSS, Bootstrap 5 y Bootstrap Icons. Sin framework ni bundler.
- **Bun** es el toolchain obligatorio. No usar npm/yarn/pnpm ni Python
  (`python -m http.server` no debe usarse aquí).
- Comandos: `bun install`, `bun run dev` (recarga en caliente), `bun run start`,
  `bun test` (pruebas en `tests/*.test.js` con `bun:test`).

## Estructura
- `server.ts`: servidor estático de Bun; expone `/vendor/bootstrap/*` y
  `/vendor/bootstrap-icons/*` desde `node_modules`. Si agregas otra librería,
  añade su prefijo en `RUTAS_VENDOR`.
- `public/index.html`, `public/app.js`, `public/styles.css`: UI sin build.
- `public/utils.js`: lógica pura de fechas; pon ahí lo que deba probarse sin DOM.
- `public/clima.js`: pronóstico general de 16 días y **consulta por día** al
  seleccionar una fecha (con `AbortController` para cancelar la anterior).
  Geolocalización con respaldo en San Salvador, caché de 30 min en
  `localStorage` (`calendario.clima.v1`), umbral rojo en 60% de lluvia y viento
  desde 30 km/h. Los iconos de Bootstrap se eligen con `tipoClima`/`iconoClima`.
- Los eventos se guardan solo en el navegador (`localStorage`, clave
  `calendario.eventos.v1`); no hay backend ni API propia. El clima se consulta
  directo desde el navegador.

## Convenciones
- Documentación, texto de la UI y mensajes de commit en español ("primer commit").
- Verificar cambios en el navegador con `bun run dev` (http://localhost:3000);
  no hay CI.
