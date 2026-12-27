---
title: "Caromagotchi instalable – Diseño técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.0.0
category: delivery
status: final
created: "2026-12-27"
updated: "2026-12-27"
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
- [Open questions](#open-questions) – decisiones pendientes de revisión
- [Assumptions](#assumptions) – lo que nadie había fijado

## Context and inherited spine

Este documento fija lo que comparten las historias 9.1 y 9.2 de [E09](../epic-caromagotchi-instalable.md), fase posterior al MVP. Necesita la base web de E01, Casa y el `sheet` de E02 y el generador de arte de E03.

| Historia | Qué entrega | Tras | Riesgo |
|---|---|---|---|
| 9.1 – El juego se instala desde el navegador | Manifiesto, iconos generados, metadatos, cabeceras, zonas seguras y `features/install` | 1.6, 2.4 y 3.1 | Medio |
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

Leído en este worktree el 2026-12-27.

| Costura construida | Qué hace hoy | Qué cambia E09 |
|---|---|---|
| `apps/web/index.html` | `charset`, `viewport` sin `viewport-fit`, título y estilos | Metadatos de [Cabecera del documento](#cabecera-del-documento) |
| `apps/web/public/_headers` | Un bloque `/*` con CSP (`default-src 'self'`, `base-uri`, `form-action`, `frame-ancestors`), `Referrer-Policy` y `nosniff` | Tres bloques más; la CSP no cambia |
| `apps/web/vite.config.ts` | `cloudflare` y `preact`, `assetsInlineLimit: 0`, CSP repetida en `server` | Plugin local `serviceWorker` |
| `apps/web/package.json` | `build`, `preview`, `typecheck`; sin pruebas propias | `typecheck` compila además `src/sw`; sin dependencias |
| `apps/api/wrangler.jsonc` | Archivos de `../web/dist/client`, `not_found_handling: "single-page-application"`, `run_worker_first: ["/api/*"]` | Nada |
| `apps/web/src/app/api-client.ts` | Único uso de `fetch` (regla de Biome) y `apiPost`, único camino de un `POST` | Biome excluye `apps/web/src/sw/**` de esa regla; cuenta los `POST` en curso (`pendingPosts()`) |
| `features/entry/entry.tsx` y `loading-screen.tsx` | Si la primera lectura falla: «No ha podido ser», «Reintentar» y reintento solo al volver la conexión | Nada: es la pantalla sin conexión |
| `features/entry/code-screen.tsx` | «Código de Familia» | Línea de ayuda en modo instalado |
| `features/me/me-screen.tsx` | Perfil, «Cambiar PIN», «Menos movimiento», administración y «Salir» | Entrada de instalar antes de «Salir» |
| `apps/web/src/app/styles.css` | `.screen` y `.pin-dock` ya usan `env(safe-area-inset-*)`, que hoy vale 0 sin `viewport-fit=cover`; `.band` no lo usa | Banda bajo la zona segura |
| `e2e/playwright.config.ts` | `E2E_TARGET=preview` arranca `pnpm preview` (compila y sirve en 4173); sin él, `pnpm dev` | `serviceWorkers: 'block'` por defecto |
| `.github/workflows/` y `package.json` raíz | `ci.yml` compila `preview` con `pnpm build`; `e2e:ci` y `e2e:preview` corren contra el build; `art:check` (E03) en `checks` | La compilación de `production` y `preview` recibe `SW_DISABLED` |

La web no tiene hoy ningún `import()` dinámico.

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
| `context.setOffline(true)` corta también las peticiones del worker y deja `navigator.onLine` en `false` | Sin conexión se prueba con ese método, sin abrir una sesión CDP en la misma prueba |

## Story seam contracts

**Rutas:** No aplica: E09 no añade rutas de API ni de la web.
**Reglas que el esquema no expresa:** No aplica: E09 no añade esquemas; las reglas están en [Reglas de instalación y caché](#reglas-de-instalación-y-caché).
**Matriz de permisos:** No aplica: E09 no añade acciones a `policy.ts`.

### Reparto por historia

Sin migraciones ni esquemas en `packages/contracts`. No se añaden carpetas a `apps/api/vitest.config.ts`: las pruebas van en `apps/api/test/node/install/`, que el proyecto `node` ya incluye.

| Historia | Paso 0 (se confirma antes de abrir las pistas) | Archivos de implementación |
|---|---|---|
| 9.1 | Firmas de `install-state.ts` y de `scaleIcon`, textos en `e2e/support/labels.ts` y `serviceWorkers: 'block'` en Playwright | `art/app-icon.art.txt`, `scripts/` (salida de iconos en el generador de E03), `public/{manifest.webmanifest,icons/}`, `public/_headers`, `index.html`, `styles.css`, `features/install/`, `features/me/`, Casa y `main.tsx` |
| 9.2 | `sw-list.ts` con su firma, `sw-plugin.ts` que emite un `sw.js` vacío, `src/sw/tsconfig.json`, excepción de Biome e `include` de `sw-list.ts` en `apps/api/tsconfig.node.json` | `src/sw/sw.ts`, `sw-list.ts`, `app/register-sw.ts`, `app/api-client.ts`, `main.tsx`, `vite.config.ts`, `biome.json`, bloque `/sw.js` de `_headers`, `code-screen.tsx`, Casa, `.github/workflows/` y `apps/api/test/README.md` |

Las rutas de la tabla son de `apps/web/`. **Choques** con otras épicas: `index.html`, `_headers`, `vite.config.ts`, `styles.css`, `features/me/`, Casa, `app/api-client.ts`, `.github/workflows/`, `e2e/playwright.config.ts` y el generador de E03.

### Costuras de prueba

| Necesidad | Cómo |
|---|---|
| Service worker en una prueba | `serviceWorkers: 'block'` por defecto para que `page.route` siga interceptando; `test.use({ serviceWorkers: 'allow' })` solo en `install.spec.ts` |
| Solo contra el build | `test.skip` si `E2E_TARGET` no es `preview` |
| Ofrecer «Instalar» sin el navegador | `window.dispatchEvent` de un `Event('beforeinstallprompt')` con `prompt()` y `userChoice` falsos |
| Simular iOS | `addInitScript` que define `navigator.standalone = false` y `navigator.maxTouchPoints = 5` y borra `window.onbeforeinstallprompt`; con `standalone = true`, la aplicación instalada |
| Segundo día | `localStorage['install.openDays'] = '["2027-01-04"]'` con `addInitScript` |
| Otra lista y apagado | La prueba sirve `apps/web/dist/client` con un `node:http` propio en `localhost` y cambia la primera línea de `sw.js`; después llama a `registration.update()`. Para el apagado, recarga y sondea hasta ver 0 cachés y 0 registros |
| Volver a la página | Redefinir `document.visibilityState` y emitir `visibilitychange`; `/api` se simula con `page.route`, que intercepta lo que el worker deja pasar; un comando en curso es un `POST` retenido |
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

Son cambios sobre las reglas existentes. `.screen` y `.pin-dock` ya cubren los demás lados. Una barra de pestañas o un `toast` fijo abajo, de épicas posteriores, suman `env(safe-area-inset-bottom)`.

### Iconos

Fuente única: `apps/web/art/app-icon.art.txt`, cabecera `# art v1 icon`, una sección `[icon]` de 32×32 con la [leyenda de E03](../../epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md#leyenda). Dibuja un huevo crema liso con una franja de musgo `L` en la base, dentro de un nido; `.` se rellena de `coral` (`R`), así ningún icono tiene transparencia. Sin motas ni lunares (D-E03-08) y la forma no es la de una consola.

| Archivo en `public/icons/` | Escala | Dibujo | Margen `coral` |
|---|---|---|---|
| `icon-192.png` | ×6 | 32 × 6 = 192 | (192 − 192) / 2 = 0 |
| `icon-512.png` | ×16 | 32 × 16 = 512 | 0 |
| `apple-touch-icon-180.png` | ×5 | 32 × 5 = 160 | (180 − 160) / 2 = 10 |
| `icon-maskable-512.png` | ×12 | 32 × 12 = 384 | (512 − 384) / 2 = 64 |

- **Zona enmascarable:** un círculo de radio 17 píxeles de arte desde el centro (16, 16) del dibujo de 32×32: ningún píxel distinto de `.` tiene su esquina más alejada a más de 17. En `icon-maskable-512.png` son 17 × 12 = 204 px, dentro del círculo de radio 512 × 0,4 = 204,8 px con el que puede recortar un lanzador.
- **Generador:** el de E03 (`apps/web/scripts/build-art.ts`) gana esta salida con la función pura `scaleIcon(grid, scale, size): Grid` y su `encodePng(grid: Grid): Uint8Array` ([codificación de E03](../../epic-escena-pixel-art/arch-epic-escena-pixel-art/arch-epic-escena-pixel-art.md#codificación-png)).
- **Puerta:** `pnpm art:check` falla si falta o sobra un archivo en `public/icons/` o si difieren `IHDR`, `PLTE`, `tRNS` o los datos descomprimidos.

### Service worker

`/sw.js` necesita los nombres con hash, así que no puede vivir en `public/`. Un plugin local lee en `generateBundle` los archivos del build del cliente (`index.html` incluido) y los de `public/`, compila `src/sw/sw.ts` con `transformWithOxc` de Vite y antepone `const BUILD = …;` y emite `dist/client/sw.js`. No publica ningún manifest ni añade dependencias. Comprobado sobre una primera versión: compila, pasa `tsc` y Biome (con la excepción de `fetch`) y funciona en Chromium. El código de abajo pasa `tsc` en modo estricto; la comprobación por tipo de contenido y el plazo de 4 s no se han probado en un navegador.

`apps/web/sw-list.ts`, puro y solo con `node:crypto`:

```ts
export interface SwBuild { readonly version: string; readonly precache: readonly string[]; readonly disabled: boolean }
export const PRECACHE_MAX_BYTES = 512 * 1024;
/** `files`: paths relative to the output, those of the client bundle and those of `public/`, `_headers` included. */
export function swBuild(files: ReadonlyMap<string, string | Uint8Array>, code: string, disabled: boolean): SwBuild;
```

`swBuild` recorre los nombres ordenados, omite de la lista los que empiezan por `.`, `_headers` y `sw.js`, convierte `index.html` en `/` y los demás en `/nombre`, lanza si falta `/`, si la lista pasa del máximo o si un archivo tiene una extensión sin tipo en `sw.ts` y calcula `version` (ver «Nombre y limpieza»).

`apps/web/sw-plugin.ts` exporta `serviceWorker(disabled: boolean): Plugin`, que `vite.config.ts` registra como `serviceWorker(process.env.SW_DISABLED === '1')`. Lleva `apply: 'build'`, `enforce: 'post'` (después de que Vite emita `index.html`) y `applyToEnvironment` solo para `client`. Lee `this.environment.config.publicDir`, emite `sw.js` como `asset` y nada más.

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
  const cache = await caches.open(CACHE);
  return cache.match(path, { ignoreSearch: true, ignoreVary: true });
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

Una respuesta de red con error HTTP (500, límite agotado) se entrega tal cual: solo un fallo de red, o una navegación sin respuesta en 4 s, lleva a la caché.

Solo se guardan los archivos de la lista y los de `/assets/`, que llevan hash. Nada de `/api` ni de una petición que no sea `GET` se intercepta o se guarda y ningún `POST` se repite ni se encola: la web no reenvía entradas con PIN. La protección es por ruta, no por cabecera.

**Nombre y limpieza.** `version` son 12 caracteres del SHA-256 del contenido de la lista (cada ruta con el SHA-256 de su contenido), del código del service worker y del contenido de `_headers`, que no entra en la precarga. Cambia el nombre si cambia un icono, una hoja o la CSP aunque la lista de rutas sea la misma; sin cambios, `sw.js` es idéntico byte a byte y el navegador no instala nada.

**Interruptor de apagado.** `SW_DISABLED=1 pnpm build` y desplegar. La 9.2 conecta la variable del repositorio `SW_DISABLED` al paso de compilación de `production` y de `preview` en `.github/workflows/`. Procedimiento: poner la variable a `1`, desplegar, comprobar y volver a `0`. Cada dispositivo lo recibe cuando vuelve a tener conexión y busca la versión nueva; el borrado ocurre normalmente en la segunda navegación, no al instante. La web sigue registrando `/sw.js`: en cada carga el worker vacío se instala y se da de baja, sin efecto. **Todo despliegue posterior a 9.2 publica `/sw.js`:** si falta, el navegador recibe HTML, rechaza la actualización y conserva el worker anterior.

### Registro

`apps/web/src/app/register-sw.ts`, llamado desde `main.tsx`:

```ts
/** `canReload`: Casa on screen, no `sheet` or dialog open and no `POST` in flight. */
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

`PROD` es cierto en el build y por tanto en `preview`. No hay temporizador ni mensajes a la página: la versión se busca al volver a ser visible y la recarga espera a la siguiente vuelta en Casa (D-E09-04). `canReload` se compone en `main.tsx` con la presencia de Casa, que ella marca al montarse, y `pendingPosts()` de `api-client.ts`.

## Component and state flows

### Estados de instalación

`features/install/install-state.ts`, sin imports. El primer caso que se cumple gana:

```ts
export type InstallMode = 'installed' | 'available' | 'ios' | 'dismissed' | 'unsupported';

export function installModeOf(signals: {
  standalone: boolean; // matchMedia('(display-mode: standalone)') or navigator.standalone === true
  installedNow: boolean; // `appinstalled`, or the native dialog accepted
  hasPrompt: boolean; // a `beforeinstallprompt` kept and not yet used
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
- **`install()`:** en `available`, llama a `prompt()` una vez, descarta el evento y espera `userChoice`; en `ios`, abre el `sheet`. La usan «Instalar» y «Ver cómo».
- **Claves de `localStorage`:** `install.openDays`, JSON con hasta 2 fechas locales `AAAA-MM-DD` distintas; `install.cardSeen`, `"1"`. Ninguna sale del dispositivo.
- **Día:** al arrancar y cada vez que la página vuelve a ser visible, se añade la fecha local de hoy si no está y hay menos de 2.
- **Tarjeta:** se pinta en Casa si el estado es `available` o `ios`, hay 2 fechas y no está puesto `install.cardSeen`. La clave se escribe al pulsar «Ver cómo» o «Ahora no» o al salir de Casa con la tarjeta a la vista; cerrar o recargar no cuenta como salir.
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
| Armazón antiguo contra una API más nueva | La navegación va primero a la red y, con la aplicación abierta, la versión se busca al volver. AD-19 y AD-44 garantizan un despliegue de compatibilidad | Nada dentro de esa garantía; quien no pasa por Casa sigue con la versión antigua hasta recargar |
| Despliegue a medias durante `install` | Comprobaciones de los pasos 2 y 3 | Sigue la versión anterior hasta otra visita |
| Primera apertura sin conexión | Sin worker instalado no hay armazón | Error del navegador. En iOS incluye la primera apertura de la aplicación instalada, con almacenamiento propio (A-E09-5) |
| El navegador ofrece instalar dos veces | Se guarda solo el último evento; `prompt()` se usa una vez y el evento se descarta antes de esperar | Un segundo toque no hace nada |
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
- **Rule:** `sw.js` lo emite el build con su lista (máximo 512 KiB) y sigue el [algoritmo](#algoritmo). Nunca responde a `/api`, a otro origen ni a un método que no sea `GET`, ni usa colas o sincronización en segundo plano. Se registra solo en el build. La web busca versión al volver a ser visible y solo se recarga en Casa sin nada en curso. No usa `import()` dinámico sin tratar su fallo.
- **Why:** INV-10, la regla de E01 de no repetir un inicio de sesión y una actualización sin aviso que llega también a una aplicación que lleva semanas abierta (AD-19).

### AD-83 – Interruptor de apagado

- **Binds:** 9.2 y todo despliegue posterior
- **Prevents:** no poder retirar un worker defectuoso de los dispositivos.
- **Rule:** `SW_DISABLED=1` en el build emite un worker que borra las cachés y se da de baja. La 9.2 es dueña de la variable del repositorio y de su procedimiento. `/sw.js` nunca deja de publicarse.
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
- **Rule:** La lista suma como máximo 524 288 bytes sin comprimir; `swBuild` rompe el build si se pasa. E09 añade 0 peticiones a `/api`, 0 filas leídas o escritas y 0 ms de CPU de API.
- **Why:** hoy la base medida ocupa unos 204 000 bytes (JS 142, tipografías 52 y CSS 8, en miles); con el máximo de E03 (153 600) quedan más de 150 000 libres.

Por instalación o versión nueva: una petición por ruta de la lista (hoy unas 11; con las hojas de E03, unas 65). En cada navegación, el navegador puede pedir `/sw.js`. Son archivos estáticos, que según Cloudflare no consumen la cuota de peticiones del Worker (sin comprobar aquí).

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
| Lista (Node) | Igual | `swBuild` contiene `/`, ningún `/api`, ni `_headers` ni ocultos; la versión cambia si cambia un contenido o `_headers`; falla sin `index.html`, con 524 289 bytes y con una extensión sin tipo; `disabled` |
| Estados (Node) | Igual | `installModeOf` y la regla de la tarjeta con la tabla de ejemplos |
| Navegador | `e2e/specs/install.spec.ts`, solo Chromium | Ver abajo |

**Sin etiqueta** (la CI de la pull request no las ejecuta; son de la puerta local o de la ejecución manual `full`): manifiesto servido como `application/manifest+json` con sus campos y sus iconos como `image/png`; el worker controla la página tras recargar; otra lista borra la caché anterior; la web no se recarga con un comando en curso ni fuera de Casa y sí al volver a Casa; `disabled`, recargando y sondeando, deja cero cachés y registros; los cinco estados, la tarjeta, el `sheet` con teclado y la línea de ayuda. Las pruebas de instalación que no necesitan worker corren también contra `pnpm dev`.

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
| Tras un despliegue, la aplicación instalada trae la versión nueva al abrirla o al volver a ella en Casa | 9.2 |
| Apagado: `SW_DISABLED` a `1`, desplegar, comprobar y volver a `0` | 9.2, cuando haga falta |
| El borde de Cloudflare aplica los tres bloques de `_headers` | Primer `preview` |

## Portability

| Pieza | En Cloudflare | En AWS (AD-21) |
|---|---|---|
| `sw.js`, manifiesto e iconos | Archivos estáticos del Worker | S3 tras CloudFront |
| Caché y tipos | `_headers` | Las mismas cabeceras y la CSP en CloudFront o en los metadatos del objeto |
| Respuesta de reserva de la página única | `not_found_handling` | Regla equivalente en CloudFront; las defensas contra HTML valen igual |
| Plugin, generador y `SW_DISABLED` | Build en Node | Igual |

Con dirección nueva (sin dominio propio) la aplicación instalada se instala de nuevo y el worker del origen antiguo no se puede retirar si ese origen deja de servir.

## Spine impact and deferred

Este documento no edita la columna.

| Dónde | Qué |
|---|---|
| AD-18 | Añadir las reglas de E09: se puede guardar en caché el armazón de la aplicación y nunca `/api`; la aplicación se actualiza al volver a ella |
| Consistency conventions, «Preferencias del dispositivo» | Sumar las dos claves de `localStorage` `install.openDays` e `install.cardSeen` (solo en el dispositivo, nunca se envían) |
| Índice de tickets de la iniciativa | E09 espera también a E02 (Casa y `sheet`) y a E03 (generador de arte) |
| Structural seed | Añadir `apps/web/src/sw/` y `apps/web/art/app-icon.art.txt` |
| Contract index | E09 no añade contratos de API |
| Operations | `/sw.js` se publica siempre; apagado con `SW_DISABLED=1`; volver a una versión anterior a 9.2 deja el worker funcionando y se retira con el interruptor |
| Explicitly deferred decisions | Cerrar «Caché de la aplicación, actualización e instalación»; queda enlazada a este documento |
| EXPERIENCE.md y DESIGN.md | Añadir la entrada de «Yo», la tarjeta de Casa, el `sheet` de iOS con sus iconos, el `toast`, la línea de «Código de Familia» y el icono de la aplicación |

**Aplazado:** notificaciones push, datos sin conexión y pantalla de inicio propia en iOS. E10 no necesita cambios: el worker no ve las conexiones WebSocket.

## Open questions

Ninguna abierta. Las decisiones pendientes de revisión están en `D-E09-01` a `D-E09-08` y los riesgos en `R-E09-01` a `R-E09-03`, en la [épica](../epic-caromagotchi-instalable.md).

## Assumptions

- **A-E09-1 – Lista:** `index.html` se precarga como `/` y la constante `DISABLED` de la épica es `BUILD.disabled`.
- **A-E09-2 – Tipos esperados:** la tabla `TYPES` de `sw.ts` fija el `Content-Type` por extensión; `swBuild` rompe el build ante una extensión sin tipo para que la instalación no falle en silencio en los dispositivos.
- **A-E09-3 – Caché:** no se guardan las navegaciones e `install` valida la página.
- **A-E09-4 – Acción en curso:** un `POST` sin respuesta o un `sheet` o diálogo abierto; la entrada con PIN no ocurre en Casa salvo en esos casos.
- **A-E09-5 – Primera apertura sin red:** «nunca una página de error del navegador» vale tras una primera apertura con red en ese dispositivo y mientras el sistema no borre la caché.
- **A-E09-6 – Tarjeta:** cerrar o recargar con la tarjeta a la vista no cuenta como salir de Casa; «Ver cómo» hace lo mismo que «Yo»; el día es la fecha local del dispositivo.
- **A-E09-7 – Instalación:** `dismissed` es el diálogo del navegador rechazado; la línea de ayuda se ve en cualquier modo instalado; en iOS, un navegador que no sea Safari ve los mismos pasos.
- **A-E09-8 – Componentes:** los pasos usan el `sheet` de E02, que «atrás» cierra con `cover`, y la tarjeta va en la Casa de E02 y E03.
- **A-E09-9 – Presupuesto:** la precarga tiene un tope de 512 KiB.
- **A-E09-10 – Playwright:** bloquear el service worker en las demás pruebas evita que cambie lo que ya comprueban con `page.route`.
