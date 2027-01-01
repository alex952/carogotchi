---
title: "Caromagotchi instalable – Diseño técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.2.0
category: delivery
status: final
created: "2026-12-27"
updated: "2027-01-01"
sources:
  - ../epic-caromagotchi-instalable.md
  - ../tickets/story-el-juego-se-instala-desde-el-navegador.md
  - ../tickets/story-la-aplicacion-instalada-abre-sola-se-actualiza-y-avisa-sin-conexion.md
  - ../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md
  - ../../../prd-caromagotchi/prd-caromagotchi.md
  - ../../../ux-system-caromagotchi/EXPERIENCE.md
companions: []
---

# Caromagotchi instalable – Diseño técnico

**Sin `contract.yaml`:** E09 no añade rutas, tablas, permisos ni esquemas de API; todo lo nuevo son archivos estáticos y código de la web. La fase 1 de [`docs/process/epic-loop.md`](../../../../../docs/process/epic-loop.md) permite omitirlo si se anota el motivo.

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine) – qué se hereda
- [Codebase grounding](#codebase-grounding) – lo leído y lo medido
- [Story seam contracts](#story-seam-contracts) – reparto, archivos y costuras de prueba
- [Data schema and migrations](#data-schema-and-migrations) – no aplica
- [Reglas de instalación y caché](#reglas-de-instalación-y-caché) – manifiesto, cabeceras, iconos y service worker
- [Component and state flows](#component-and-state-flows) – estados de instalación, pantallas y carreras
- [Invariants and decisions](#invariants-and-decisions) – AD-80 a AD-87
- [Security and privacy](#security-and-privacy) – amenazas y datos de menores
- [Test strategy](#test-strategy) – pruebas y pasos humanos
- [Portability](#portability) – reserva de AWS
- [Spine impact and deferred](#spine-impact-and-deferred) – enmiendas a la columna
- [Decisiones al preparar la construcción](#decisiones-al-preparar-la-construcción) – D-E09-09 a D-E09-28
- [Desajustes encontrados](#desajustes-encontrados) – entre documentos y con el código
- [Open questions](#open-questions) – lo que decide el responsable de producto
- [Assumptions](#assumptions) – lo que nadie había fijado

## Context and inherited spine

Este documento fija lo que comparten las historias 9.1 y 9.2 de [E09](../epic-caromagotchi-instalable.md), fase posterior al MVP. Necesita la base web de E01, Casa y el `sheet` de E02 y el generador de arte de E03.

| Historia | Qué entrega | Tras | Riesgo |
|---|---|---|---|
| 9.1 – El juego se instala desde el navegador | Manifiesto, iconos generados, metadatos, cabeceras, zonas seguras y `features/install` | 1.5, 2.4 y 3.1 | Medio |
| 9.2 – La aplicación instalada abre sola, se actualiza y avisa sin conexión | Service worker, registro en el build, línea de ayuda y comprobaciones en dispositivos reales | 9.1 | Alto |

- **Capacidad:** instalación (CAP-8). **OKR:** constancia de cuidado (OKR-2).
- **Invariantes:** INV-1 (la aplicación instalada no abre nada sin sesión ni pase), INV-6 (ningún dato nuevo del dispositivo llega al servidor) e INV-10 (nunca se guarda una respuesta de `/api`; jugar sigue exigiendo conexión).

| Decisión heredada de la [columna](../../../arch-spine-caromagotchi/arch-spine-caromagotchi.md) | Qué obliga aquí |
|---|---|
| Sesiones opacas (AD-14) | Mismas cookies `__Host-`; la web no guarda tokens. Un `POST` no se repite ni se encola |
| Preact sin librerías (AD-17) | Service worker e instalación escritos a mano, sin dependencias nuevas |
| Costuras para instalar (AD-18) | Se guarda la aplicación, nunca `/api`. En iOS la aplicación instalada arranca sin sesión ni pase |
| Migraciones que solo añaden (AD-19) | No hay migraciones. Una pestaña antigua solo tiene garantizado un despliegue de compatibilidad: la web se actualiza al volver |
| AWS de reserva y portabilidad (AD-21, AD-22) | Solo archivos estáticos y API web estándar |

## Codebase grounding

Leído el 2026-12-27 y contrastado otra vez el 2027-01-01 con lo construido hasta E08 (`7d8f648`).

| Costura construida | Qué hace hoy | Qué cambia E09 |
|---|---|---|
| `apps/web/index.html` | `charset`, `viewport` sin `viewport-fit`, título y dos hojas: `styles.css` y `/sprites/sprites.css` | Metadatos de [Cabecera del documento](#cabecera-del-documento) |
| `apps/web/public/_headers` | Un bloque `/*` con CSP (`default-src 'self'`, `base-uri`, `form-action`, `frame-ancestors`), `Referrer-Policy` y `nosniff`; `/sprites/*` un día y `/sprites/sprites.css` `no-cache` (E03) | Tres bloques más; la CSP no cambia, y `worker-config.test.ts` exige que sea la misma en `_headers`, Vite y la API |
| `apps/web/vite.config.ts` | `cloudflare` y `preact`, `assetsInlineLimit: 0`, CSP repetida en `server` | Plugin local `serviceWorker` |
| `apps/web/package.json` | `build`, `preview`, `typecheck`; sin pruebas propias | `typecheck` compila además `src/sw`; sin dependencias |
| `apps/api/wrangler.jsonc` | Archivos de `../web/dist/client`, `not_found_handling: "single-page-application"`, `run_worker_first: ["/api/*"]` | Nada |
| `apps/web/src/app/api-client.ts` | Único uso de `fetch` (regla de Biome) y `apiPost`, único camino de un `POST` | Biome excluye `apps/web/src/sw/**` de esa regla; cuenta los `POST` en curso (`pendingPosts()`) |
| `features/entry/entry.tsx` y `loading-screen.tsx` | Si la primera lectura falla: «No ha podido ser», «Reintentar» y reintento solo al volver la conexión | Nada: es la pantalla sin conexión |
| `features/entry/code-screen.tsx` | «Código de Familia» | Línea de ayuda en modo instalado |
| `features/me/me-screen.tsx` | Perfil, «Cambiar PIN», «Menos movimiento», administración y «Salir». No tiene hojas ni recibe `onCover` | Entrada de instalar antes de «Salir», su aviso y `onCover` para que «Atrás» cierre la hoja |
| `features/home/home-screen.tsx` | `isFree` (sin hoja, acción ni premio), `useReturn`, cola de avisos y «Mientras no estabas» encima al volver otro día | Tarjeta, su hoja y el permiso para recargar |
| `app/sheet.tsx` | Pinta siempre «Cerrar» y admite `initialFocus` | Opción para no pintar «Cerrar» (D-E09-15) |
| `app/tab-hold.ts` | `holdTabs` y `HELD_WITH_TABS`: 400 ms sin toques tras cerrar una hoja | Se usa al cerrar la hoja de iOS |
| `apps/web/scripts/art/` | `readSources`, `generate`, `checkArt` y `writeContactSheet`; solo conoce `public/sprites/` | Fuente `app-icon.art.txt` y salida `public/icons/` |
| `apps/web/src/app/styles.css` | `.screen`, `.pin-dock`, `.sheet`, `.segments` y `.tab-bar` ya usan `env(safe-area-inset-*)`, que hoy vale 0 sin `viewport-fit=cover`; `.band` no lo usa y `--band` coloca los segmentos bajo ella | Banda bajo la zona segura |
| `e2e/playwright.config.ts` | Fuera de la CI, `serve-workers.ts` da un servidor a cada proceso: `vite` o, con `E2E_TARGET=preview`, una sola compilación servida por `wrangler dev`. En la CI y en `e2e:ci`, `pnpm preview` | `serviceWorkers: 'block'` por defecto |
| `.github/workflows/` y `package.json` raíz | `ci.yml` compila `preview` con `pnpm build`; `e2e:ci` y `e2e:preview` corren contra el build; `art:check` (E03) en `checks` | El paso `pnpm build` del trabajo `preview` recibe `SW_DISABLED`. No existe aún un flujo de `production` (D-E09-16) |

La web no tiene hoy ningún `import()` dinámico (comprobado el 2027-01-01).

**Medido en una copia desechable** (`vite preview` y Chromium de Playwright 1.66.1; el borde real de Cloudflare se comprueba en el primer `preview`):

| Hecho | Consecuencia |
|---|---|
| Una ruta inexistente, `/sw.js` y `/assets/x.js` incluidos, responde 200 con `index.html` y `text/html` | El service worker no guarda HTML fuera de `/`; la prueba no se fía del estado |
| Con el bloque de `_headers`, un manifiesto ausente responde `index.html` con `application/manifest+json` | La prueba lee el manifiesto como JSON; el tipo no basta |
| `/index.html` responde 307 a `/` | Se precarga `/`: una respuesta redirigida no puede contestar una navegación |
| Las respuestas de `preview` llevan `Vary: Origin` | La caché se consulta con `ignoreVary` |
| El bundle del cliente incluye `.assetsignore`, del plugin de Cloudflare | Los archivos ocultos no entran en la lista |
| Manifiesto y service worker del mismo origen se registran sin avisos de CSP | No hacen falta `manifest-src` ni `worker-src`: heredan `'self'` |
| Con el service worker activo, `page.route` sigue interceptando `/api`, pero no lo que el worker responde | Las demás pruebas bloquean el service worker |
| La compilación de E08 pesa 408 126 bytes en 60 rutas (JS 286 498, tipografías 52 240, CSS 27 613, sprites 41 219 y la página 556); con el manifiesto y los iconos, 413 487 en 65 | El máximo de 512 KiB se quedaba corto (D-E09-10) |
| `context.setOffline(true)` corta también las peticiones del worker y deja `navigator.onLine` en `false` | Sin conexión se prueba con ese método, sin abrir una sesión CDP en la misma prueba |

**Prototipo del 2027-01-01.** El service worker, el plugin, el registro y los iconos de este documento se montaron en una copia desechable del código de E08, servida con `wrangler dev` como en `pnpm e2e:preview`, y se probaron en Chromium y en el WebKit de Playwright:

| Hecho | Consecuencia |
|---|---|
| La página queda controlada en la primera carga, con 65 entradas en una sola caché y ninguna de `/api`; `/api/me` no pasa por el worker | REQ-23, 25 y 38 se pueden cumplir con el código de abajo |
| Una navegación que no responde se sirve de la caché a los 4,04 s | El plazo de 4 s funciona |
| Sin red, al recargar: «No hay conexión», «No ha podido ser» y «Reintentar»; al volver la red, sigue sola | REQ-32 no necesita código nuevo en la entrada |
| `/assets/none.js` responde 200 con HTML y no se guarda. Una versión cuyo icono responde HTML no se instala y se conserva la anterior | La comprobación por tipo funciona |
| Una versión nueva cambia la caché sin recargar; la recarga llega en la vuelta siguiente | REQ-24, 29 y 42 |
| El apagado necesita de una a tres navegaciones. En Chromium, recargar cada 0,7 s lo aplaza sin fin; con 1 s de espera termina en la tercera | La prueba no recarga mientras un worker se instala o se activa |
| En Chromium, `Emulation.setSafeAreaInsetsOverride` por CDP da valores a `env(safe-area-inset-*)`; emular `display-mode` por CDP no funciona | Las zonas seguras se prueban en local; el modo instalado se simula sustituyendo `matchMedia` |
| El dibujo de `app-icon` mide 32×32, su esquina más alejada está a 17 píxeles justos del centro y los cuatro PNG pesan entre 506 y 1 561 bytes | El mapa de `DESIGN.md` cumple REQ-02 y REQ-04 sin cambios |
| En Casa a 360×740 con la tira, el hueco bajo las teclas empieza en 676 px y la barra, en 672 | La tarjeta queda entera fuera de la ventana y no cuenta como vista hasta que se desplaza (D-E09-21) |

## Story seam contracts

**Rutas:** No aplica: E09 no añade rutas de API ni de la web.
**Reglas que el esquema no expresa:** No aplica: E09 no añade esquemas; las reglas están en [Reglas de instalación y caché](#reglas-de-instalación-y-caché).
**Matriz de permisos:** No aplica: E09 no añade acciones a `policy.ts`.

### Reparto por historia

Sin migraciones ni esquemas en `packages/contracts`. No se añaden carpetas a `apps/api/vitest.config.ts`: las pruebas van en `apps/api/test/node/install/`, que el proyecto `node` ya incluye.

| Historia | Archivos de implementación |
|---|---|
| 9.1, arte | `art/app-icon.art.txt`, `scripts/art/`, `scripts/build-art.ts`, `public/icons/`, `src/app/install-icon-maps.ts` y `docs/art/hoja-de-contacto.png` |
| 9.1, web | `public/manifest.webmanifest`, `public/_headers`, `index.html`, `styles.css`, `features/install/`, `features/me/`, `features/home/`, `features/entry/entry.tsx`, `app/sheet.tsx` y `main.tsx` |
| 9.2 | `src/sw/sw.ts`, `scripts/sw/`, `app/register-sw.ts`, `app/reload-gate.ts`, `app/reload-rules.ts`, `features/install/`, `app/api-client.ts`, `main.tsx`, `vite.config.ts`, `package.json`, `tsconfig.json`, `biome.json`, bloque `/sw.js` de `_headers`, `features/entry/code-screen.tsx`, `features/home/home-screen.tsx`, `.github/workflows/ci.yml` y `apps/api/test/README.md` |

Las rutas de la tabla son de `apps/web/`. **Choques** con otras épicas: `index.html`, `_headers`, `vite.config.ts`, `styles.css`, `features/me/`, Casa, `app/api-client.ts`, `.github/workflows/`, `e2e/playwright.config.ts` y el generador de E03.

### Qué fija el commit de contratos

Cada historia deja además `apps/api/test/CONTRACTS-9.1.md` o `CONTRACTS-9.2.md`, como las demás épicas. En ambos commits pasan las puertas de la fase 3a del loop.

**9.1**

- `features/install/install-state.ts` completo (`InstallMode`, `installModeOf`, `nextOpenDays(days, today)` y `isCardDue({ mode, days, seen })`): es puro y las dos pistas lo usan.
- Firmas de `install-store.ts`: `useInstall(): { mode, asking, cardDue, install(), markCardSeen() }` y `onInstalled(listener)`.
- Firma de `scaleIcon` y `icon` en `ArtSources`; `app-icon.art.txt` copiado de `DESIGN.md` y los cuatro PNG. El archivo es obligatorio: los accesorios de `apps/api/test/node/art/` que montan su propia carpeta `art/` lo añaden en este commit.
- `app/install-icon-maps.ts` con `install-share` e `install-add`, que la pista web pinta y la de arte pone en la hoja de contacto.
- El manifiesto, los metadatos y las cabeceras, que son literales de este documento.
- Textos en `e2e/support/labels.ts`, los nombres accesibles de «Accessibility Floor» y `serviceWorkers: 'block'` en `e2e/playwright.config.ts`.
- La respuesta a UXQ-162, que es D-E09-21: la tarjeta entra en el commit con lo demás.

**9.2**

Está hecho, en `CONTRACTS-9.2.md` (R482 a R526):

- `scripts/sw/list.ts` con la firma de `swBuild`; `build-line.ts`, `compile.ts` y `plugin.ts`, completos, que emiten un `sw.js` sin escuchas: se instala y no responde a nada.
- `src/sw/tsconfig.json`, `exclude` de `src/sw` en el de la web, los dos en `typecheck` y la excepción de `fetch` en `biome.json`.
- Firmas de `register-sw.ts`, `reload-gate.ts` y `pendingPosts()`.
- El formato de la primera línea de `sw.js` (`const BUILD = {…};`), que las pruebas reescriben para simular otra versión y el apagado.
- El nombre de caché `caromagotchi-{version}`, la línea de «Código de Familia» en `labels.ts` y el archivo `service-worker.spec.ts` con sus saltos.
- Qué permite recargar con una instalación en marcha (R506): la recarga espera con el diálogo del navegador abierto y, tras aceptar, hasta `appinstalled` o hasta 60 s, lo que llegue antes, porque algún navegador no lo envía nunca. Después espera a que «¡Listo!» se haya visto, como cualquier Objeto ganado.
- Cómo tolera `register-sw.ts` un registro que no ocurre (R486): sin `serviceWorker`, con un rechazo o con `undefined`, que es lo que da Playwright con `serviceWorkers: 'block'`, el juego funciona igual y no dice nada.
- La función pura `mayReload` de `app/reload-rules.ts`, con todas las condiciones de la recarga (R504).
- El bloque `/sw.js` de `_headers` y `SW_DISABLED` en `ci.yml`, que son literales.

### Costuras de prueba

| Necesidad | Cómo |
|---|---|
| Service worker en una prueba | `serviceWorkers: 'block'` por defecto para que `page.route` siga interceptando; `test.use({ serviceWorkers: 'allow' })` solo en `service-worker.spec.ts` |
| Solo contra el build | `test.skip(!builtOutput, …)` con `builtOutput` de `e2e/support/local-server.ts` |
| Ofrecer «Instalar» sin el navegador | `window.dispatchEvent` de un `Event('beforeinstallprompt')` con `prompt()` y `userChoice` falsos |
| Simular iOS | `addInitScript` que define `navigator.standalone = false` y `navigator.maxTouchPoints = 5` y borra `window.onbeforeinstallprompt`; con `standalone = true`, la aplicación instalada |
| Simular Android u ordenador instalados | `addInitScript` que sustituye `matchMedia` para `(display-mode: standalone)` |
| Muesca | Sesión CDP con `Emulation.setSafeAreaInsetsOverride` (47 arriba y 34 abajo), en `install.spec.ts` |
| Segundo día | `localStorage['install.openDays'] = '["2027-01-04"]'` con `addInitScript` |
| Otra lista y apagado | La prueba pone delante del servidor real un `node:http` propio en `localhost`, que lo reenvía todo, cabeceras y `/api` incluidas, y solo cambia la primera línea de `sw.js` y una marca en la página (`deployments` de `e2e/support/service-worker.ts`); después emite `visibilitychange`. Para el apagado, recarga, espera a que no haya ningún worker en `installing`, `waiting` ni `activating` y repite, hasta 5 veces, hasta ver 0 cachés y 0 registros |
| Volver a la página | Redefinir `document.visibilityState` y emitir `visibilitychange`; `/api` se simula con `page.route`, que intercepta lo que el worker deja pasar; un comando en curso es un `POST` retenido |
| Navegación que no responde | El mismo servidor deja sin respuesta lo que llega con `sec-fetch-mode: navigate` |
| El service worker sin navegador | `startWorker` de `apps/api/test/node/install/worker-support.ts` ejecuta el código publicado con `self`, `caches` y `fetch` falsos |
| Lista y estados sin navegador | `swBuild(files, code, disabled)` y `installModeOf(...)` son funciones puras |

## Data schema and migrations

No aplica: E09 no añade tablas, índices, migraciones ni limpieza. El único estado nuevo son dos claves de `localStorage` y la caché del navegador.

## Reglas de instalación y caché

### Manifiesto

`apps/web/public/manifest.webmanifest`, sin `orientation`:

```json
{
  "name": "Caromagotchi",
  "short_name": "Caromagotchi",
  "lang": "es",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "theme_color": "#E4685D",
  "background_color": "#F3DFC1",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "/icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

### Cabecera del documento

En el `<head>` de `index.html`; la primera línea sustituye al `viewport` actual:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#E4685D" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="Caromagotchi" />
<link rel="manifest" href="/manifest.webmanifest" />
<link rel="apple-touch-icon" href="/icons/apple-touch-icon-180.png" />
```

### Cabeceras

Se añade a `apps/web/public/_headers`; el bloque `/*` no cambia y se sigue aplicando a estos archivos.

```text
/sw.js
  Cache-Control: no-cache
  Service-Worker-Allowed: /
/manifest.webmanifest
  Cache-Control: no-cache
  Content-Type: application/manifest+json
/icons/*
  Cache-Control: public, max-age=86400
```

### Zonas seguras

```css
:root {
  --band: calc(2.5rem + env(safe-area-inset-top));
}
.band {
  padding-top: calc(0.5rem + env(safe-area-inset-top));
  padding-inline: max(4px, env(safe-area-inset-left)) max(4px, env(safe-area-inset-right));
}
/* The band already covers the top inset. */
html:has(.band) .screen {
  padding-top: 0.75rem;
}
```

Son cambios sobre las reglas existentes. `.screen` y `.pin-dock` ya cubren los demás lados. La barra de pestañas de E04 ya suma la inferior, y los segmentos del Carodex y del Muro bajan con `--band`, que ahora incluye la superior.

### Iconos

Fuente única: `apps/web/art/app-icon.art.txt`, cabecera `# art v1 icon`, una sección `[icon]` de 32×32 con la [leyenda de E03](../../epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md#leyenda). Dibuja un huevo crema liso con una franja de musgo `L` en la base, dentro de un nido; `.` se rellena de `coral` (`R`), así ningún icono tiene transparencia. Sin motas ni lunares (D-E03-08) y la forma no es la de una consola.

| Archivo en `public/icons/` | Escala | Dibujo | Margen `coral` |
|---|---|---|---|
| `icon-192.png` | ×6 | 32 × 6 = 192 | (192 − 192) / 2 = 0 |
| `icon-512.png` | ×16 | 32 × 16 = 512 | 0 |
| `apple-touch-icon-180.png` | ×5 | 32 × 5 = 160 | (180 − 160) / 2 = 10 |
| `icon-maskable-512.png` | ×12 | 32 × 12 = 384 | (512 − 384) / 2 = 64 |

- **Zona enmascarable:** un círculo de radio 17 píxeles de arte desde el centro (16, 16) del dibujo de 32×32: ningún píxel distinto de `.` tiene su esquina más alejada a más de 17. En `icon-maskable-512.png` son 17 × 12 = 204 px, dentro del círculo de radio 512 × 0,4 = 204,8 px con el que puede recortar un lanzador.
- **Generador:** el de E03 (`apps/web/scripts/art/`) lee `app-icon.art.txt` con `readSources`, que lo exige como a `faces` y `unknown`, y `writeArt` y `checkArt` miran `public/icons/` además de `public/sprites/`. El presupuesto de peso de E03 sigue contando solo los sprites. Gana esta salida con la función pura `scaleIcon(grid, scale, size): Grid` y su `encodePng(grid: Grid): Uint8Array` ([codificación de E03](../../epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md#codificación-png)).
- **Puerta:** `pnpm art:check` falla si falta o sobra un archivo en `public/icons/` o si `difference` encuentra otros píxeles, como con las hojas.

### Service worker

`/sw.js` necesita los nombres con hash, así que no puede vivir en `public/`. Un plugin local lee en `generateBundle` los archivos del build del cliente (`index.html` incluido) y los de `public/`, compila `src/sw/sw.ts` con `transformWithOxc` de Vite y antepone `const BUILD = …;` y emite `dist/client/sw.js`. No publica ningún manifest ni añade dependencias. El código de abajo pasa `tsc` en modo estricto y se ha probado en Chromium y en WebKit ([Codebase grounding](#codebase-grounding)).

`apps/web/scripts/sw/build-line.ts`, puro y sin imports, tiene lo que comparten el build y las pruebas: la interfaz, el máximo, la tabla de tipos `CONTENT_TYPES`, `cacheNameOf` y `writeWorker` y `readWorker`, que escriben y leen la primera línea. `list.ts`, puro y solo con `node:crypto`, tiene `swBuild`, y `compile.ts`, `workerCode()`, el código sin esa línea:

```ts
export interface SwBuild { readonly version: string; readonly precache: readonly string[]; readonly disabled: boolean }
export const PRECACHE_MAX_BYTES = 768 * 1024;
/** `files`: paths relative to the output, those of the client bundle and those of `public/`, `_headers` included. */
export function swBuild(files: ReadonlyMap<string, string | Uint8Array>, code: string, disabled: boolean): SwBuild;
```

`swBuild` recorre los nombres ordenados, omite de la lista los que empiezan por `.`, `_headers` y `sw.js`, convierte `index.html` en `/` y los demás en `/nombre`, lanza si falta `/`, si la lista pasa del máximo o si un archivo tiene una extensión que no está en `CONTENT_TYPES` y calcula `version` (ver «Nombre y limpieza»).

`apps/web/scripts/sw/plugin.ts` exporta `serviceWorker(disabled: boolean): Plugin`, que `vite.config.ts` registra como `serviceWorker(process.env.SW_DISABLED === '1')`. Lleva `apply: 'build'`, `enforce: 'post'` (después de que Vite emita `index.html`) y `applyToEnvironment` solo para `client`. Lee `this.environment.config.publicDir`, emite `sw.js` como `asset` y nada más.

`apps/web/src/sw/sw.ts`. Es un guion clásico, sin `import` ni `export`. Su `tsconfig.json` propio usa `lib: ["es2024", "webworker"]`; el de la web excluye `src/sw` y `typecheck` ejecuta los dos.

```ts
/** Injected by the build as the first line of `/sw.js` (AD-82). */
declare const BUILD: { version: string; precache: readonly string[]; disabled: boolean };

const sw = self as unknown as ServiceWorkerGlobalScope;
const PREFIX = 'caromagotchi-';
const CACHE = `${PREFIX}${BUILD.version}`;

/** The `Content-Type` that each extension must come with. `/` is the only HTML. */
const TYPES: Record<string, readonly string[]> = {
  css: ['text/css'],
  js: ['text/javascript', 'application/javascript'],
  png: ['image/png'],
  svg: ['image/svg+xml'],
  webmanifest: ['application/manifest+json'],
  woff: ['font/woff'],
  woff2: ['font/woff2'],
};
const NAVIGATION_TIMEOUT_MS = 4000;

/** Whether a response may be stored. The fallback of the single page is a 200 with HTML. */
function storable(response: Response, path: string): boolean {
  const type = response.headers.get('content-type')?.split(';')[0]?.trim() ?? '';
  const expected = path === '/' ? ['text/html'] : TYPES[path.slice(path.lastIndexOf('.') + 1)];
  return (
    response.status === 200 &&
    response.type === 'basic' &&
    !response.redirected &&
    (expected?.includes(type) ?? false)
  );
}

async function precache(): Promise<void> {
  const cache = await caches.open(CACHE);
  await Promise.all(
    BUILD.precache.map(async (path) => {
      const response = await fetch(path, { cache: 'reload' });
      if (!storable(response, path)) throw new Error(`precache ${path}`);
      await cache.put(path, response);
    }),
  );
  // A deploy half way through can give the page of one version and the list of another.
  const page = await (await cache.match('/', { ignoreVary: true }))?.text();
  const named = page?.match(/\/assets\/[^"' )]+/g) ?? [];
  if (!page || named.some((path) => !BUILD.precache.includes(path))) throw new Error('precache /');
}

async function install(): Promise<void> {
  if (!BUILD.disabled) {
    try {
      await precache();
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  }
  await sw.skipWaiting();
}

async function activate(): Promise<void> {
  const names = await caches.keys();
  const old = names.filter((name) => BUILD.disabled || (name.startsWith(PREFIX) && name !== CACHE));
  await Promise.all(old.map((name) => caches.delete(name)));
  if (BUILD.disabled) await sw.registration.unregister();
  else await sw.clients.claim();
}

async function fromCache(path: string): Promise<Response | undefined> {
  try {
    const cache = await caches.open(CACHE);
    return await cache.match(path, { ignoreSearch: true, ignoreVary: true });
  } catch {
    // The storage of the browser fails: the network answers as if there were no copy.
    return undefined;
  }
}

async function networkFirst(request: Request, path: string): Promise<Response> {
  try {
    return await fetch(request);
  } catch {
    return (await fromCache(path)) ?? Response.error();
  }
}

/** The shell answers when the network fails or takes too long. Without a shell, only the network. */
async function navigate(request: Request): Promise<Response> {
  const network = fetch(request).catch(() => undefined);
  const shell = await fromCache('/');
  if (!shell) return (await network) ?? Response.error();
  const late = new Promise<undefined>((resolve) => setTimeout(resolve, NAVIGATION_TIMEOUT_MS));
  return (await Promise.race([network, late])) ?? shell;
}

async function cacheFirst(event: FetchEvent, path: string): Promise<Response> {
  const hit = await fromCache(path);
  if (hit) return hit;
  const response = await fetch(event.request);
  if (storable(response, path)) {
    const copy = response.clone();
    // A full disc must not spoil the answer.
    event.waitUntil(
      caches
        .open(CACHE)
        .then((cache) => cache.put(path, copy))
        .catch(() => {}),
    );
  }
  return response;
}

const NETWORK_FIRST = ['/manifest.webmanifest', '/sw.js'];

sw.addEventListener('install', (event) => event.waitUntil(install()));
sw.addEventListener('activate', (event) => event.waitUntil(activate()));
sw.addEventListener('fetch', (event) => {
  const { request } = event;
  if (BUILD.disabled || request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== sw.location.origin) return;
  const path = url.pathname;
  if (path === '/api' || path.startsWith('/api/')) return;
  if (request.mode === 'navigate') return event.respondWith(navigate(request));
  if (path.startsWith('/assets/')) return event.respondWith(cacheFirst(event, path));
  if (NETWORK_FIRST.includes(path) || path.startsWith('/icons/') || path.startsWith('/sprites/')) {
    event.respondWith(networkFirst(request, path));
  }
});
```

#### Algoritmo

1. **`install`:** si `disabled`, pasa al paso 4. Abre la caché `caromagotchi-{version}` y pide cada ruta de la lista sin usar la caché HTTP (`cache: 'reload'`).
2. Cada respuesta debe ser 200, de tipo `basic`, sin redirección y con el `Content-Type` esperado para su extensión (HTML solo en `/`).
3. Cada `/assets/…` que nombra la página guardada debe estar en la lista. Si falla el paso 2 o el 3, borra esa caché y rechaza: sigue el worker anterior y el navegador lo intentará en otra visita.
4. `skipWaiting()`.
5. **`activate`:** borra las cachés `caromagotchi-*` distintas de la actual y llama a `clients.claim()`. Si `disabled`, borra **todas** las cachés y se da de baja.
6. **`fetch`**, en este orden; «salir» es no llamar a `respondWith`: el navegador hace la petición como sin worker:

| Orden | Condición | Resultado |
|---|---|---|
| 6.1 | `disabled` | Salir |
| 6.2 | El método no es `GET` | Salir |
| 6.3 | Otro origen | Salir |
| 6.4 | Ruta `/api` o `/api/…` | Salir |
| 6.5 | `mode: navigate` | Red; `/` de la caché si la petición falla o si hay armazón y no responde en 4 s. La respuesta de red no se guarda |
| 6.6 | Ruta `/assets/…` | Caché; si falta, red y se guarda si pasa el paso 2 |
| 6.7 | `/manifest.webmanifest`, `/sw.js`, `/icons/…` o `/sprites/…` | Red; si falla, caché sin mirar la consulta (`?v=`) |
| 6.8 | Cualquier otra | Salir |

Si falla el propio almacén de cachés al responder, cuenta como no tener copia y contesta la red. Una respuesta de red con error HTTP (500, límite agotado) se entrega tal cual: solo un fallo de red, o una navegación sin respuesta en 4 s, lleva a la caché.

Solo se guardan los archivos de la lista y los de `/assets/`, que llevan hash. Nada de `/api` ni de una petición que no sea `GET` se intercepta o se guarda y ningún `POST` se repite ni se encola: la web no reenvía entradas con PIN. La protección es por ruta, no por cabecera.

**Nombre y limpieza.** `version` son 12 caracteres del SHA-256 del contenido de la lista (cada ruta con el SHA-256 de su contenido), del código del service worker y del contenido de `_headers`, que no entra en la precarga. Cambia el nombre si cambia un icono, una hoja o la CSP aunque la lista de rutas sea la misma; sin cambios, `sw.js` es idéntico byte a byte y el navegador no instala nada.

**Interruptor de apagado.** `SW_DISABLED=1 pnpm build` y desplegar. La 9.2 conecta la variable del repositorio `SW_DISABLED` al paso de compilación de `production` y de `preview` en `.github/workflows/`. Procedimiento: poner la variable a `1`, desplegar, comprobar y volver a `0`. Cada dispositivo lo recibe cuando vuelve a tener conexión y busca la versión nueva; el borrado ocurre en una a tres navegaciones, no al instante. La web sigue registrando `/sw.js`: en cada carga el worker vacío se instala y se da de baja, sin efecto. **Todo despliegue posterior a 9.2 publica `/sw.js`:** si falta, el navegador recibe HTML, rechaza la actualización y conserva el worker anterior.

### Registro

`apps/web/src/app/register-sw.ts`, llamado desde `main.tsx`:

```ts
/** `canReload` is that of `reload-gate.ts`: Casa on the screen with nothing open, sent or to be told. */
export function registerServiceWorker(canReload: () => boolean): void {
  // Not under `pnpm dev`. There is no `serviceWorker` outside a secure context.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const { serviceWorker } = navigator;
  let controller = serviceWorker.controller;
  let changed = false;
  let registration: ServiceWorkerRegistration | undefined;
  // The first worker to claim a page that had none is not an update.
  serviceWorker.addEventListener('controllerchange', () => {
    if (controller) changed = true;
    controller = serviceWorker.controller;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (changed && canReload()) return location.reload();
    // Offline it rejects; the next return tries again.
    registration?.update().catch(() => {});
  });
  const register = () => {
    // Without it the game works the same; nothing is sent about the failure (INV-6).
    serviceWorker
      .register('/sw.js')
      .then((result) => {
        registration = result;
      })
      .catch(() => {});
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
```

`PROD` es cierto en el build y por tanto en `preview`. No hay temporizador ni mensajes a la página: la versión se busca al volver a ser visible y la recarga espera a la siguiente vuelta en Casa (D-E09-04). `main.tsx` le pasa `canReload` de `apps/web/src/app/reload-gate.ts`:

```ts
import { pendingPosts } from './api-client';
import { type HomeNow, mayReload } from './reload-rules';

let look: (() => HomeNow) | undefined;

/** Casa gives, while it is on the screen, how to ask it. Gives how to stop. */
export function letReload(homeNow: () => HomeNow): () => void {
  look = homeNow;
  return () => {
    if (look === homeNow) look = undefined;
  };
}

export const canReload = (): boolean =>
  mayReload({ home: look?.(), pendingPosts: pendingPosts(), online: navigator.onLine });
```

`mayReload`, en `app/reload-rules.ts` y sin imports, es la regla entera. Casa llama a `letReload` en un `useLayoutEffect` y da `free` (su `isFree` de siempre: ninguna hoja, acción ni premio), `retrying` («Reintentar» a la vista), `untold` (lo ganado por contar, «¡Listo!» incluido) e `installing` (`isInstalling()` de `install-store.ts`). Sin conexión no se recarga (D-E09-24). `apiPost` suma 1 al enviar y resta 1 en un `finally`. Hace falta además de `free`, porque una acción de una Casa ya cerrada puede seguir en camino cuando se abre otra.

El aviso se registra en `main.tsx` antes de pintar, así que corre antes que los `useReturn` de la página. Las lecturas que estos lancen mientras se recarga se cortan sin efecto: ninguna escribe, y «Mientras no estabas» solo se marca con «¡Vale!».

La recarga pierde lo que solo vive en memoria: el Carogotchi elegido (D-E09-22), el punto de novedad de la Mochila, la capa de regalo y la posición del Muro. Es lo mismo que pierde cualquier apertura.

## Component and state flows

### Estados de instalación

`features/install/install-state.ts`, sin imports. El primer caso que se cumple gana:

```ts
export type InstallMode = 'installed' | 'available' | 'ios' | 'dismissed' | 'unsupported';

export function installModeOf(signals: {
  standalone: boolean; // matchMedia('(display-mode: standalone)') or navigator.standalone === true
  installedNow: boolean; // `appinstalled`, or the native dialog accepted
  hasPrompt: boolean; // a `beforeinstallprompt` kept and not yet used, or its dialog not yet answered
  refused: boolean; // the native dialog was closed without installing
  isIos: boolean; // 'standalone' in navigator && !('onbeforeinstallprompt' in window) && navigator.maxTouchPoints > 0
}): InstallMode;
```

| Estado | Condición | En «Yo» | Tarjeta en Casa |
|---|---|---|---|
| `installed` | `standalone` o `installedNow` | Nada | No |
| `available` | `hasPrompt` | «Poner en la pantalla de inicio» con «Instalar» | Si toca |
| `ios` | `isIos` | Botón «Poner en la pantalla de inicio», abre el `sheet` | Si toca |
| `dismissed` | `refused` | Nada hasta un evento nuevo | No |
| `unsupported` | Cualquier otro | Nada | No |

En Safari de iOS la entrada de «Yo» se sigue viendo aunque el juego ya esté instalado, porque desde Safari no se puede saber: es la excepción declarada a «la entrada desaparece una vez instalado». Los navegadores embebidos en otras aplicaciones no se distinguen de forma fiable y se acepta.

- **Aviso:** el `toast` «¡Listo! Ya está en tu pantalla» sale con `appinstalled`, también si se instaló desde la tarjeta, y entonces se muestra sobre Casa.
- **Captura:** `features/install/install-store.ts` registra `beforeinstallprompt` y `appinstalled` al importarse, desde `main.tsx`, antes de que haya sesión. Llama a `preventDefault()` y guarda el último evento en memoria.
- **`install()`:** solo en `available`: descarta el evento, llama a `prompt()` una vez y espera `userChoice`; de `prompt()` solo cuenta su fallo. Mientras, `asking` deja «Instalar» hundido, hasta la respuesta o hasta otra oferta (R479). En `ios` es la pantalla la que abre el `sheet`. La usan «Instalar» y «Ver cómo».
- **Claves de `localStorage`:** `install.openDays`, JSON con hasta 2 fechas locales `AAAA-MM-DD` distintas; `install.cardSeen`, `"1"`. Ninguna sale del dispositivo.
- **Día:** al arrancar y cada vez que la página vuelve a ser visible, se añade la fecha local de hoy si no está y hay menos de 2.
- **Tarjeta:** se pinta en Casa si el estado es `available` o `ios`, hay 2 fechas y no está puesto `install.cardSeen`. La clave se escribe al pulsar «Ver cómo» o «Ahora no» o al salir de Casa con la tarjeta a la vista; cerrar o recargar no cuenta como salir. Lo escribe `Entry` en su `onShow` cuando el paso va de `home` a `backpack`, `clan`, `wall`, `carodex` o `me`: «Mientras no estabas», un premio o el fin de la sesión también quitan Casa de la pantalla sin que nadie haya salido (D-E09-14). «A la vista» es haber tenido en la ventana al menos la mitad de la tarjeta (D-E09-21).
- **Sitio:** en el orden de la página, detrás del aviso de Casa y de «Reintentar» (D-E09-19).
- **Hoja:** entra en el `isFree` y el `useCover` de Casa. `opener` es «Yo» si se abrió desde la tarjeta, que ya no está.
- **Foco en «Yo» al desaparecer la fila:** va al control anterior con una referencia propia; `useKeptFocus` no sirve, porque la casilla de «Menos movimiento» no tiene texto.
- **Safari borra** el almacenamiento de una web que pasa 7 días de uso sin abrirse (política de WebKit, sin comprobar aquí). En una pestaña de Safari la cuenta puede volver a empezar y la tarjeta, salir otra vez. Se acepta.
- **Sin almacenamiento** (el navegador lo niega o el valor no se puede leer): no hay tarjeta; la entrada de «Yo» no cambia.

| Ejemplo | `openDays` antes | Se abre el | `openDays` después | Tarjeta (estado `ios`, sin `cardSeen`) |
|---|---|---|---|---|
| Primera vez | `[]` | 2027-01-04 | `["2027-01-04"]` | No |
| El mismo día | `["2027-01-04"]` | 2027-01-04 | `["2027-01-04"]` | No |
| Segundo día distinto | `["2027-01-04"]` | 2027-01-09 | `["2027-01-04","2027-01-09"]` | Sí; `cardSeen` al tocar un botón o salir de Casa |
| Tercero | las dos | 2027-01-10 | sin cambio | No, ya vista |

### Pantallas

| Dónde | Contenido |
|---|---|
| «Yo», Android y ordenador | «Poner en la pantalla de inicio» e «Instalar»; al aceptar, `toast` «¡Listo! Ya está en tu pantalla» |
| `sheet` de iOS «Ponlo en tu pantalla» | Lista ordenada: «Toca Compartir (si no lo ves, toca antes “…”)» (icono cuadrado con flecha arriba), «Elige “Añadir a pantalla de inicio”» (cuadrado con «+») y «Toca “Añadir”». Debajo, «Mejor en tu propio móvil o tableta» y el botón «Entendido». Esc y «atrás» lo cierran y el foco vuelve a su origen |
| Tarjeta de Casa | «Pon el juego en tu pantalla», «Ver cómo» y «Ahora no» |
| Código, en modo instalado | Bajo el campo: «¿No tienes el código? Pídelo a quien lleva el clan» |
| Sin conexión al abrir | `LoadingScreen` con su fallo, la banda «No hay conexión» y el reintento ya construidos; solo tras una primera apertura con red en ese dispositivo |

Los números 1 a 3 de los pasos los pone el `<ol>`. Los iconos llevan texto al lado y van ocultos al lector de pantalla. «Entendido» y «Ahora no» funcionan sin conexión.

### Orden de una petición y lotes

No aplica: E09 no añade comandos ni cambia la tubería. **Lotes de cada comando:** No aplica: E09 no añade sentencias, guardas ni hechos.

### Carreras

Ninguna usa guardas ni lotes: no hay filas que leer ni escribir.

| Carrera | Qué la resuelve | Qué ve quien pierde |
|---|---|---|
| Dos pestañas durante una actualización | Un solo worker por origen; `skipWaiting` y `claim` lo cambian para ambas. Cada una se recarga la próxima vez que vuelve a ser visible en Casa sin nada en curso | Nada. Hasta entonces un archivo antiguo no cargado puede haber desaparecido (sin `import()` dinámico hoy no pasa) |
| Actualización en mitad de un comando | El worker no responde a ningún `POST`, el cambio de worker no corta la petición y no se recarga con un `POST` en curso | Nada. Un fallo de red sigue el camino actual: «No ha podido ser» y el mismo `commandId` al reintentar |
| Armazón antiguo contra una API más nueva | La navegación va primero a la red y, con la aplicación abierta, la versión se busca al volver. AD-19 y AD-44 garantizan un despliegue de compatibilidad. Las respuestas ignoran claves nuevas, salvo `Me`, que es estricta | Nada dentro de esa garantía; quien no pasa por Casa sigue con la versión antigua hasta recargar |
| Recarga con una instalación en marcha | Espera al diálogo y a `appinstalled`, como mucho 60 s (R506 de `CONTRACTS-9.2.md`) | Nada; si el navegador tarda más, puede faltar «¡Listo!» |
| Recarga y «Mientras no estabas» en la misma vuelta | La recarga va antes; al abrir, la entrada vuelve a pedir el resumen | Nada: el resumen sale antes de Casa |
| La tarjeta aparece al volver el segundo día y «Mientras no estabas» se abre encima | D-E09-14 | La tarjeta sigue pendiente y se ve al volver a Casa |
| Un despliegue de `preview` desde una rama anterior a la 9.2 | `/sw.js` responde HTML: el navegador rechaza la actualización y conserva el worker; las navegaciones van a la red | La web de esa rama, sin armazón nuevo sin conexión |
| Despliegue a medias durante `install` | Comprobaciones de los pasos 2 y 3 | Sigue la versión anterior hasta otra visita |
| Primera apertura sin conexión | Sin worker instalado no hay armazón | Error del navegador. En iOS incluye la primera apertura de la aplicación instalada, con almacenamiento propio (A-E09-5) |
| El navegador ofrece instalar dos veces | Se guarda solo el último evento; `prompt()` se usa una vez y el evento se descarta antes de esperar. Una oferta nueva con el diálogo abierto ocupa su lugar (R479) | Un segundo toque no hace nada |
| Cookies en la aplicación instalada de iOS | Almacén aparte de Safari (AD-18): sin pase ni sesión | «Código de Familia», perfil y PIN una vez; Safari sigue como estaba |
| Dos pestañas estrenan Casa | `install.cardSeen` se escribe al tocar un botón o salir de Casa | La tarjeta puede verse en las dos hasta entonces |

## Invariants and decisions

### AD-80 – Manifiesto

- **Binds:** 9.1
- **Prevents:** una instalación sin nombre, sin icono o con la barra del navegador.
- **Rule:** El manifiesto y los metadatos de este documento. Sin `orientation`.
- **Why:** bastan para Chromium y Safari y no bloquean a quien gira la tableta.

### AD-81 – Iconos generados

- **Binds:** 9.1 y E03
- **Prevents:** PNG que no se pueden revisar o que difieren de su fuente.
- **Rule:** Un mapa de 32×32, escalado entero por vecino más próximo con un script sin dependencias; los PNG se confirman y `art:check` es la puerta.
- **Why:** mismo circuito y misma leyenda que el resto del arte (AD-50 a AD-52).

### AD-82 – Service worker escrito a mano

- **Binds:** 9.2
- **Prevents:** una dependencia para unas decenas de líneas, respuestas privadas en caché y una web antigua con conexión.
- **Rule:** `sw.js` lo emite el build con su lista (máximo 768 KiB) y sigue el [algoritmo](#algoritmo). Nunca responde a `/api`, a otro origen ni a un método que no sea `GET`, ni usa colas o sincronización en segundo plano. Se registra solo en el build. La web busca versión al volver a ser visible y solo se recarga en Casa sin nada en curso. No usa `import()` dinámico sin tratar su fallo.
- **Why:** INV-10, la regla de E01 de no repetir un inicio de sesión y una actualización sin aviso que llega también a una aplicación que lleva semanas abierta (AD-19).

### AD-83 – Interruptor de apagado

- **Binds:** 9.2 y todo despliegue posterior
- **Prevents:** no poder retirar un worker defectuoso de los dispositivos.
- **Rule:** `SW_DISABLED=1` en el build emite un worker que borra las cachés y se da de baja. La 9.2 es dueña de la variable del repositorio y de su procedimiento y la conecta en `preview`; la 1.6, en `production` (D-E09-16). `/sw.js` nunca deja de publicarse.
- **Why:** borrar el archivo no desinstala nada.

### AD-84 – Cabeceras

- **Binds:** 9.1, 9.2 y AWS
- **Prevents:** un `sw.js` retenido por cachés intermedias.
- **Rule:** Los tres bloques de [Cabeceras](#cabeceras). La CSP no cambia.
- **Why:** `manifest-src` y `worker-src` heredan `'self'`, comprobado en Chromium.

### AD-85 – Sesión y pase en la aplicación instalada

- **Binds:** 9.1, 9.2
- **Prevents:** un camino de sesión paralelo o el traspaso de tokens entre almacenes.
- **Rule:** AD-14 sin cambios. El modo instalado solo decide qué se pinta y nunca se envía. El refresco de E02 no cambia.
- **Why:** Android y ordenador comparten cookies; iOS no y se admite entrar otra vez.

### AD-86 – Qué se registra

- **Binds:** 9.1, 9.2
- **Prevents:** telemetría sobre niños que nadie ha pedido.
- **Rule:** Nada nuevo. Ni instalaciones, ni modo de apertura, ni errores del service worker, ni los contadores del dispositivo. El efecto se lee en OKR-2.
- **Why:** INV-6.

### AD-87 – Presupuesto: peso de la precarga y peticiones

- **Binds:** 9.2 y toda épica que añada archivos a la web
- **Prevents:** una instalación que gaste datos o disco sin que nadie lo vea.
- **Rule:** La lista suma como máximo 786 432 bytes sin comprimir; `swBuild` rompe el build si se pasa. E09 añade 0 peticiones a `/api`, 0 filas leídas o escritas y 0 ms de CPU de API.
- **Why:** la web de E08 con los iconos ocupa 413 487 bytes, el doble que al refinar E09 (JS de 142 000 a 286 498). Si los sprites llegaran a su máximo de E03 (153 600) serían unos 526 000: con 512 KiB el build se rompería; con 768 quedan unos 260 000 para E10 y Especies nuevas.

Por instalación o versión nueva: una petición por ruta de la lista (65). En cada navegación, el navegador puede pedir `/sw.js`. Son archivos estáticos, que Cloudflare sirve [gratis y sin límite](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).

## Security and privacy

### Amenazas

| Amenaza | Defensa | Riesgo residual |
|---|---|---|
| Una respuesta privada queda en caché y la ve otra persona del dispositivo | `/api` y todo lo que no sea `GET` fuera antes de cualquier caché; solo se guardan la lista y `/assets/`; prueba `@ci` | Una ruta privada fuera de `/api` que se añadiera a `/assets/` se guardaría; hoy no existe ninguna |
| La familia se queda con una web antigua o rota | Navegación primero a la red, búsqueda de versión al volver e interruptor de apagado | Sin conexión se ve el armazón antiguo |
| HTML de reserva guardado como script o icono | HTML solo en `/`; `install` comprueba la página contra la lista | Ninguno conocido |
| Un worker malicioso persiste | CSP sin scripts ajenos ni en línea y `sw.js` del propio origen sin caché | Quien controle el despliegue controla la web, como hoy |
| La aplicación instalada da acceso sin sesión (INV-1) | El armazón no contiene datos; todo sale de `/api` con sus cookies | Ninguno nuevo |
| Dispositivo compartido en iOS (R-E09-03) | La aplicación instalada es un dispositivo nuevo y vuelve a pedir código y PIN; «Mejor en tu propio móvil o tableta» y recomendación de no instalar en tabletas compartidas | No hereda el historial de compartido: tiene sesión larga hasta que entre un segundo Miembro (AD-14). Aceptado |

**Registros:** AD-86. **Datos de menores (R-E09-01):** las dos claves de `localStorage` viven solo en el dispositivo y no identifican a nadie. **Caché y sesión (R-E09-02):** opción conservadora de AD-82 y AD-83. La caché solo tiene archivos públicos de un repositorio público.

**Observado en la revisión y fuera del alcance de E09:** el propio Chromium puede reenviar un `POST` cuando el servidor corta una conexión reutilizada, con service worker o sin él. Puede afectar a la regla de E01 de no reenviar nunca un inicio de sesión (cada uno cuenta como intento de PIN). E09 no lo resuelve: queda como pregunta para quien lleva el diseño de E01.

## Test strategy

| Capa | Dónde | Qué demuestra |
|---|---|---|
| Iconos (Node) | `apps/api/test/node/install/` | Tamaños 192, 512, 180 y 512; márgenes 0, 0, 10 y 64; círculo de radio 17; bytes estables; `art:check` falla con un PNG editado |
| Lista (Node) | Igual | `swBuild` contiene `/`, ningún `/api`, ni `_headers` ni ocultos; la versión cambia si cambia un contenido o `_headers`; falla sin `index.html`, con 786 433 bytes y con una extensión sin tipo; `disabled` |
| Estados (Node) | Igual | `installModeOf` y la regla de la tarjeta con la tabla de ejemplos |
| Navegador, 9.1 | `e2e/specs/install.spec.ts` | Contra `pnpm dev` y contra el build; las cabeceras, solo contra el build |
| Navegador, 9.2 | `e2e/specs/service-worker.spec.ts` | Solo contra el build. En local: `pnpm --filter @caromagotchi/e2e exec playwright test specs/service-worker.spec.ts` con `E2E_TARGET=preview` |

**Sin etiqueta** (la CI de la pull request no las ejecuta; son de la puerta local o de la ejecución manual `full`): manifiesto servido como `application/manifest+json` con sus campos y sus iconos como `image/png`; el worker controla la página tras recargar; otra lista borra la caché anterior; la web no se recarga con un comando en curso ni fuera de Casa y sí al volver a Casa; `disabled`, recargando y sondeando, deja cero cachés y registros; los cinco estados, la tarjeta, el `sheet` con teclado y la línea de ayuda. Las pruebas de instalación que no necesitan worker corren también contra `pnpm dev`. Ninguna necesita `@desktop`, salvo la disposición de la fila y de la tarjeta.

**`@ci`, dos:**

| Prueba | Comprueba | Por qué va en CI |
|---|---|---|
| «el service worker no guarda ni sirve respuestas de `/api`» | Con sesión y worker activo, `/api/me` y `/api/health` responden 200 con `response.fromServiceWorker()` falso y ninguna caché tiene una ruta `/api` | Regresión de acceso y comprobación que solo da el build |
| «la aplicación abre sin red y muestra la banda» | Tras una apertura con red, `setOffline(true)` y recargar: armazón, «No hay conexión» y «Reintentar»; al volver, la entrada | Plataforma: worker, lista y `_headers` solo existen en el build. `README.md` deja sin etiqueta la banda sin conexión: la 9.2 añade allí esta excepción |

**No verificable en local** (pasos humanos, en `preview` o producción):

| Qué | Historia |
|---|---|
| Instalar en un Android real y en un iPhone real, con su icono y nombre, y que el texto de los pasos corresponde a lo que se ve en el iPhone (no instalar en tabletas compartidas) | 9.1 |
| Zonas seguras en un iPhone con muesca | 9.1 |
| Android conserva la sesión; iOS pide código, perfil y PIN una vez y después conserva la sesión entre aperturas | 9.2 |
| La sesión sigue tras un despliegue: a mano y sin vaciar la base (D-E09-17) | 9.2 |
| Tras un despliegue, la aplicación instalada trae la versión nueva al abrirla o al volver a ella en Casa | 9.2 |
| Apagado: `SW_DISABLED` a `1`, desplegar, comprobar y volver a `0` | 9.2, un ensayo en `preview` antes de la 1.6 |
| El borde de Cloudflare aplica los tres bloques de `_headers` | Primer `preview` |

**Coste en la CI.** La 9.1 no añade pruebas `@ci`. La 9.2 añade dos, de unos segundos, a las 69 que ya hay: más de las 40 a 60 que pide `apps/api/test/README.md`, así que no se etiqueta ninguna más. Cada fragmento compila ya la web; el plugin añade menos de 0,1 s.

### Cómo se prueba cada requisito

| Requisitos | Vitest (`node`) | Playwright contra `dev` | Playwright contra el build | Solo un teléfono |
|---|---|---|---|---|
| 01, 02, 03, 19 | Campos del manifiesto contra los archivos | – | Tipo y campos servidos | Nombre e icono |
| 04 a 07 | Generador, márgenes, radio y `art:check` | – | – | Aspecto del icono |
| 08, 30 | Texto de `_headers` | – | Cabeceras servidas | – |
| 09 | – | Zonas seguras por CDP | – | iPhone con muesca |
| 10 a 18 | Estados, días y tarjeta | Sucesos y Safari simulados, foco y disposición | – | Diálogo real y textos de iOS |
| 20, 41 | – | – | – | Sí |
| 21, 23, 24, 37 | `swBuild` | – | Una caché, su nombre y su contenido | – |
| 22, 25 a 29, 31 a 33, 36, 38 a 40, 42, 43 | – | Sin registro en `dev` (22) | `service-worker.spec.ts`; 38 y 39, `@ci` | Actualización tras un despliegue |
| 34, 35 | – | Modo simulado | – | Primera apertura en iOS |
| 44, 45 | Texto de `ci.yml`; ningún `import(` en `apps/web/src` | – | – | – |

## Portability

| Pieza | En Cloudflare | En AWS (AD-21) |
|---|---|---|
| `sw.js`, manifiesto e iconos | Archivos estáticos del Worker | S3 tras CloudFront |
| Caché y tipos | `_headers` | Las mismas cabeceras y la CSP en CloudFront o en los metadatos del objeto |
| Respuesta de reserva de la página única | `not_found_handling` | Regla equivalente en CloudFront; las defensas contra HTML valen igual |
| Plugin, generador y `SW_DISABLED` | Build en Node | Igual |

Con dirección nueva (sin dominio propio) la aplicación instalada se instala de nuevo y el worker del origen antiguo no se puede retirar si ese origen deja de servir.

## Spine impact and deferred

Aplicado en la columna (AD-18, convenciones, índice de decisiones y, el 2027-01-01, árbol y operaciones), en `EXPERIENCE.md` y en `DESIGN.md`. La tabla queda como registro.

| Dónde | Qué |
|---|---|
| AD-18 | Añadir las reglas de E09: se puede guardar en caché el armazón de la aplicación y nunca `/api`; la aplicación se actualiza al volver a ella |
| Consistency conventions, «Preferencias del dispositivo» | Sumar las dos claves de `localStorage` `install.openDays` e `install.cardSeen` (solo en el dispositivo, nunca se envían) |
| Índice de tickets de la iniciativa | E09 espera también a E02 (Casa y `sheet`) y a E03 (generador de arte), y no a la historia 1.6 |
| Structural seed | Añadir `apps/web/src/sw/`, `apps/web/scripts/sw/`, `apps/web/public/icons/` y `apps/web/art/app-icon.art.txt` |
| Contract index | E09 no añade contratos de API |
| Operations | `/sw.js` se publica siempre; apagado con `SW_DISABLED=1`; volver a una versión anterior a 9.2 deja el worker funcionando y se retira con el interruptor |
| Explicitly deferred decisions | Cerrar «Caché de la aplicación, actualización e instalación»; queda enlazada a este documento |
| EXPERIENCE.md y DESIGN.md | Añadir la entrada de «Yo», la tarjeta de Casa, el `sheet` de iOS con sus iconos, el `toast`, la línea de «Código de Familia» y el icono de la aplicación |

**Aplazado:** notificaciones push, datos sin conexión y pantalla de inicio propia en iOS. E10 no necesita cambios: el worker no ve las conexiones WebSocket.

## Decisiones al preparar la construcción

Del 2027-01-01, por motivos de arquitectura, al contrastar el diseño con lo construido hasta E08.

- **D-E09-09 – E09 antes de la 1.6:** la 9.1 deja de esperar a la historia 1.6. Alternativas: mantener la dependencia, que bloquearía E09 detrás de la 1.9 y la 1.6. Motivo: es el orden que acordó el responsable de producto el 2026-12-30 y el que supone `docs/process/epic-loop.md`, «Tareas de herramientas previstas».
- **D-E09-10 – 768 KiB de precarga:** sube desde 512. Alternativas: dejar fuera las siluetas o cargar los sprites a demanda. Motivo: la web ha doblado su tamaño y los sprites en su máximo de E03 ya romperían el build.
- **D-E09-11 – `apps/web/scripts/sw/`:** `list.ts` y `plugin.ts` van con los demás scripts de build. Alternativas: la raíz de `apps/web`. Motivo: `apps/api/tsconfig.node.json` ya incluye `../web/scripts` y las pruebas de Node los importan sin tocar la configuración.
- **D-E09-12 – Archivo de pruebas propio para la 9.2:** `service-worker.spec.ts`, con su puerta contra el build. Alternativas: todo en `install.spec.ts`. Motivo: necesita otro valor de `serviceWorkers` y otro servidor, y `pnpm e2e` se lo saltaría entero sin que nadie lo notara.
- **D-E09-13 – Casa autoriza la recarga:** `isFree`, nada ganado por contar y ningún `POST` en curso, solo con `visibilitychange`. Alternativas: usar `useReturn`, que también salta con `focus` y `online`. Motivo: en una ventana de ordenador el foco llega con el clic, y la recarga se lo comería.
- **D-E09-14 – Lo que se abre solo no es salir de Casa:** la tarjeta se da por vista solo al ir a otra pestaña o a «Yo». Alternativas: marcarla siempre que Casa se desmonte. Motivo: quien deja la aplicación abierta y vuelve el segundo día la perdería sin verla cuando «Mientras no estabas» se abre encima.
- **D-E09-15 – `Sheet` sin «Cerrar» y con espera:** una propiedad nueva y opcional quita el botón, y «Entendido» llama a `holdTabs` y pone `HELD_WITH_TABS` en lo que queda debajo. Alternativas: dejar los dos botones. Motivo: `DESIGN.md` y UXQ-89 piden un solo botón, y en «Yo» el segundo toque de uno doble podría caer en «Salir».
- **D-E09-16 – Cada flujo conecta su interruptor:** la 9.2 pasa `SW_DISABLED` en `ci.yml`; la 1.6 lo hace al crear el flujo de `production`. Alternativas: que la 9.2 cree ese flujo. Motivo: el flujo no existe y es de la 1.6.
- **D-E09-17 – Despliegue a mano para probar la sesión:** la persona despliega `preview` dos veces sin vaciar la base. Alternativas: esperar a `production`. Motivo: cada pull request vacía la D1 de `preview` y cierra todas las sesiones, así que nunca podría demostrar E09-REQ-41.
- **D-E09-18 – El arte pasa por los circuitos que ya hay:** el icono es una fuente obligatoria del generador; los pictogramas son mapas de `src/app/` en la hoja de contacto. Alternativas: PNG sueltos. Motivo: `art:check` los vigila y el responsable de producto los aprueba en un solo sitio.
- **D-E09-19 – La tarjeta, detrás del aviso:** en el orden de la página va tras el aviso y «Reintentar». Alternativas: justo bajo el marco. Motivo: el resultado de una tecla sigue junto a las teclas y nada lo empuja.
- **D-E09-20 – El aviso de instalado, solo en «Yo» y en Casa:** si se instala desde el menú del navegador con otra pantalla a la vista, no se dice nada. Alternativas: un aviso global. Motivo: es lo que dice `EXPERIENCE.md` y no hay aviso común a todas las pantallas.

Las tres siguientes son de producto. El orquestador ha tomado la recomendación de cada pregunta para no parar la construcción.

- **D-E09-21 – La tarjeta cuenta como vista con la mitad a la vista (UXQ-162, opción A):** salir de Casa solo la gasta si al menos la mitad ha estado en la ventana desde que se abrió esa Casa. Quien no desplaza la sigue teniendo pendiente. Alternativas: subirla encima de la mascota, que ese día baja las teclas, o gastarla sin que se vea. Motivo: sale una sola vez y a 360×740 queda entera tras la barra. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-22 – Tras la recarga sola se ve el primer Carogotchi (UXQ-163, opción A):** como en cualquier apertura. Alternativas: guardar en la pestaña el id del que se veía, un dato nuevo en el dispositivo. Motivo: pasa como mucho una vez por versión. Se fija en la 9.2. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-23 – Instalar se ofrece desde el primer día en `production` (UXQ-164, opción A):** ni la fila ni la tarjeta esperan a que el juego esté en uso. Alternativas: esconderlas hasta entonces, que pide otro despliegue. Motivo: es lo construido y la tarjeta ya espera al segundo día de cada dispositivo. El PRD dice otra cosa y no se ha cambiado: queda en «Desajustes encontrados». Decidido por el orquestador; pendiente de revisión del responsable de producto.

Del commit de contratos de la 9.2:

- **D-E09-24 – La recarga sola espera a la red y a «Reintentar»:** al volver a Casa sin conexión, o con «Reintentar» a la vista, no se recarga; se mira otra vez en la vuelta siguiente. Alternativas: recargar igualmente. Motivo: sin conexión, Casa se cambiaría por el huevo de «No hay conexión», y el botón desaparecería con la acción que repite. Decidido por el orquestador; pendiente de revisión del responsable de producto.

De la revisión y del recorrido en el navegador de la 9.2:

- **D-E09-25 – Antes de recargar se comprueba que el servidor responde:** la página pide `/api/health` y solo se recarga si contesta bien en 4 s; si no, o si la persona toca algo mientras tanto, sigue como está y se mira otra vez en la vuelta siguiente. Lo que se abre solo sobre Casa («Mientras no estabas») espera a esa respuesta. Alternativas: fiarse de `navigator.onLine`, que también es cierto en una red sin internet. Motivo: es la intención de D-E09-24, que Casa no se cambie por el huevo, y la recarga no puede comerse un toque. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-26 – Decidida la recarga, la página antigua no acepta nada:** queda `inert` y ningún `POST` sale, sin que se vea nada, hasta que llega la nueva, unos 4 s como mucho si hay copia. Si en 8 s no ha llegado, deja de esperarla y vuelve a funcionar. Alternativas: un aviso o un indicador. Motivo: lo que se escribiera o se cuidara en ese rato se perdería o se vería atrasado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-27 – La pantalla de carga que ha fallado también puede recargarse:** si no se ha podido saber quién está y hay versión nueva, al volver se recarga con las mismas condiciones, salvo que una entrada sin respuesta haya podido dejar una sesión abierta. Alternativas: solo Casa. Motivo: un juego instalado no tiene botón de recargar y una página antigua que no entiende la respuesta no llega nunca a Casa. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **D-E09-28 – El «!» de los avisos es un icono de píxel:** un triángulo `warning` separado de las palabras, en los cuatro sitios en que se pintaba el carácter. Alternativas: seguir con el carácter. Motivo: delante de una frase en español parecía una exclamación que se abre y no se cierra. Decidido por el responsable de producto el 2027-01-01; el dibujo está pendiente de que lo apruebe.

## Desajustes encontrados

Ninguno se ha resuelto cambiando un documento para que siga al código.

| Dónde | Qué choca | Propuesta |
|---|---|---|
| `prd-caromagotchi.md`, «Scope and non-goals» y A-5, contra `epic-loop.md`, «Tareas de herramientas previstas» | El PRD pone E09 cuando el MVP está en uso; el orden acordado la pone antes de abrir | Que el responsable de producto cambie el disparador del PRD. E09 ya sigue el orden (D-E09-09) y se ofrece desde el primer día (D-E09-23). **Sin resolver:** el PRD no se ha tocado |
| E09-REQ-44 contra `.github/workflows/` | Pide la variable en el flujo de `production`, que no existe | D-E09-16 y nota en la historia 1.6 |
| E09-REQ-41 contra `ci.yml`, «Empty the preview database» | Cada pull request cierra las sesiones de `preview` | D-E09-17 |
| E09-REQ-36 contra E08 | «Mientras no estabas» sale antes que Casa | Requisito corregido: E08 está aprobada |
| `DESIGN.md` y UXQ-89 contra `app/sheet.tsx` | La hoja de iOS no lleva «Cerrar» y `Sheet` siempre lo pinta | D-E09-15: manda el documento |
| E09-REQ-17 y UXQ-88 contra D-E05-27 | Casa llena la ventana de 360×740 y la tarjeta única se gastaría sin haberse visto | UXQ-162, resuelta con D-E09-21 |
| `apps/api/test/README.md`, «40 to 60 tests» | Hay 69 etiquetas `@ci` | Fuera de E09: la tarea de bajar pruebas a Vitest, prevista tras E09 |
| `epic-loop.md`, «`pnpm e2e` una vez» como ejecución completa de la historia | No ejecuta nada de la 9.2 | D-E09-12; el loop no cambia |

## Open questions

Para el responsable de producto, con sus opciones en [EXPERIENCE.md](../../../ux-system-caromagotchi/EXPERIENCE.md#open-questions): **UXQ-95** (el icono y los dos pictogramas) está aprobada desde el 2027-01-01. **UXQ-162**, **UXQ-163** y **UXQ-164** las cierran D-E09-21, D-E09-22 y D-E09-23, pendientes de su revisión.

Del recorrido de la 9.1 en el navegador salen tres más, abiertas. Ninguna bloquea:

- **UXQ-165:** tras «Ahora no», nada dice que instalar sigue en «Yo».
- **UXQ-166:** «Instalar» no dice que solo aparece un icono.
- **UXQ-167:** los pasos de iOS no dicen dónde está «Compartir».

Las decisiones pendientes de revisión están en `D-E09-01` a `D-E09-08` y los riesgos en `R-E09-01` a `R-E09-03`, en la [épica](../epic-caromagotchi-instalable.md).

## Assumptions

- **A-E09-1 – Lista:** `index.html` se precarga como `/` y la constante `DISABLED` de la épica es `BUILD.disabled`.
- **A-E09-2 – Tipos esperados:** la tabla `CONTENT_TYPES` de `build-line.ts` fija el `Content-Type` por extensión; `sw.ts`, que no puede importar, lleva una copia y una prueba comprueba que coinciden; `swBuild` rompe el build ante una extensión sin tipo para que la instalación no falle en silencio en los dispositivos.
- **A-E09-3 – Caché:** no se guardan las navegaciones e `install` valida la página.
- **A-E09-4 – Acción en curso:** un `POST` sin respuesta o un `sheet` o diálogo abierto; la entrada con PIN no ocurre en Casa salvo en esos casos.
- **A-E09-5 – Primera apertura sin red:** «nunca una página de error del navegador» vale tras una primera apertura con red en ese dispositivo y mientras el sistema no borre la caché.
- **A-E09-6 – Tarjeta:** cerrar o recargar con la tarjeta a la vista no cuenta como salir de Casa; «Ver cómo» hace lo mismo que «Yo»; el día es la fecha local del dispositivo.
- **A-E09-7 – Instalación:** `dismissed` es el diálogo del navegador rechazado; la línea de ayuda se ve en cualquier modo instalado; en iOS, un navegador que no sea Safari ve los mismos pasos.
- **A-E09-8 – Componentes:** los pasos usan el `sheet` de E02, que «atrás» cierra con `cover`, y la tarjeta va en la Casa de E02 a E08.
- **A-E09-9 – Presupuesto:** la precarga tiene un tope de 768 KiB (D-E09-10).
- **A-E09-10 – Playwright:** bloquear el service worker en las demás pruebas evita que cambie lo que ya comprueban con `page.route`.
