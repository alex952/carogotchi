---
id: 2
type: story
title: "La aplicación instalada abre sola, se actualiza y avisa sin conexión"
parent: epic-caromagotchi-instalable
covers: ["E09-REQ-21", "E09-REQ-22", "E09-REQ-23", "E09-REQ-24", "E09-REQ-25", "E09-REQ-26", "E09-REQ-27", "E09-REQ-28", "E09-REQ-29", "E09-REQ-30", "E09-REQ-31", "E09-REQ-32", "E09-REQ-33", "E09-REQ-34", "E09-REQ-35", "E09-REQ-36", "E09-REQ-37", "E09-REQ-38", "E09-REQ-39", "E09-REQ-40", "E09-REQ-41", "E09-REQ-42", "E09-REQ-43", "E09-REQ-44", "E09-REQ-45"]
okrs: [OKR-2]
invariants: [INV-1, INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md"]
after: [1]
refined: true
hitl: true
risk: high
---

# La aplicación instalada abre sola, se actualiza y avisa sin conexión

## Description

La aplicación instalada abre el armazón aun sin red, se actualiza sola sin cachear `/api` y lleva a Casa a quien tiene sesión. Una persona comprueba la sesión en Android y en iOS tras instalar y tras un despliegue. Añade el service worker escrito a mano, la actualización al volver, su interruptor de apagado y la línea de ayuda de la aplicación instalada en iOS. No hay `contract.yaml` porque no añade rutas, tablas ni permisos.

**Riesgo alto:** una caché mal hecha deja a la familia con una web antigua o expone respuestas privadas.

## Requirements

- **E09-REQ-21 – Build del service worker:** La web deberá generar `dist/client/sw.js` desde `apps/web/src/sw/sw.ts` con un plugin local de `apps/web/vite.config.ts` que inyecta la lista de precarga sacada de `generateBundle`, sin dependencias nuevas y rompiendo el build si la lista pasa de 768 KiB (D-E09-10).
- **E09-REQ-22 – Registro solo en build:** WHEN termina el evento `load` en el build de producción o de `preview`, la web deberá llamar a `navigator.serviceWorker.register('/sw.js')`, sin registrarlo en `pnpm dev`.
- **E09-REQ-23 – Precarga:** WHEN se instala el service worker, la web deberá precargar `/`, JS, CSS, fuentes, hojas de sprites e iconos de la lista y llamar a `skipWaiting()`.
- **E09-REQ-24 – Limpieza de cachés:** WHEN se activa el service worker, la web deberá borrar las cachés de versiones anteriores, nombradas `caromagotchi-{hash}` con el hash del contenido de la lista, del código del service worker y de `_headers`, y llamar a `clients.claim()`.
- **E09-REQ-25 – La API no se toca:** IF una petición no es `GET`, es de otro origen o su ruta empieza por `/api/`, THEN el service worker deberá dejarla ir a la red sin llamar a `respondWith` y sin guardarla, repetirla ni encolarla.
- **E09-REQ-26 – Navegación:** WHEN llega una petición de navegación (`mode: navigate`), el service worker deberá pedirla primero a la red y servir `/` de la caché si la red falla o si no responde en 4 s habiendo armazón en caché.
- **E09-REQ-27 – Archivos estáticos:** WHEN llega una petición de un archivo estático propio, el service worker deberá servir primero de la caché los que llevan hash en el nombre (si faltan, red y guardar) y primero de la red `manifest.webmanifest`, `sw.js`, los iconos y `/sprites/`.
- **E09-REQ-28 – Respuestas que no se guardan:** IF una respuesta no es de un archivo de la lista de precarga ni de un archivo con hash del mismo origen, o no es un 200 de tipo `basic` con el `Content-Type` esperado para su extensión, THEN el service worker deberá no guardarla en ninguna caché.
- **E09-REQ-29 – Buscar versión al volver:** WHEN la página vuelve a ser visible, la web deberá llamar a `registration.update()` para que una versión nueva se descargue en segundo plano, sin aviso ni botón.
- **E09-REQ-30 – Cabeceras del service worker:** La web deberá declarar en `_headers` para `/sw.js` `Cache-Control: no-cache` y `Service-Worker-Allowed: /`, con `worker-src 'self'` en la CSP solo si el navegador lo exige.
- **E09-REQ-31 – Interruptor de apagado:** WHEN se activa un service worker construido con la variable `SW_DISABLED=1` (constante `DISABLED = true`), la web deberá borrar todas las cachés y darlo de baja con `registration.unregister()`.
- **E09-REQ-32 – Abrir sin conexión:** IF la aplicación instalada se abre sin red en un dispositivo donde ya se abrió con red y el sistema no ha borrado la caché, THEN la web deberá mostrar la pantalla de carga con la banda «No hay conexión» y reintentar sola, sin mostrar una página de error del navegador.
- **E09-REQ-33 – Nada del juego en el dispositivo:** La web deberá guardar en la caché del dispositivo solo el armazón estático, sin datos del juego ni respuestas de `/api` y sin enviar al servidor los errores del service worker.
- **E09-REQ-34 – Ayuda sin código:** WHILE la aplicación está instalada y sin pase de dispositivo, la web deberá mostrar bajo el campo del código «¿No tienes el código? Pídelo a quien lleva el clan».
- **E09-REQ-35 – Modo instalado:** La web deberá detectar el modo instalado con `matchMedia('(display-mode: standalone)')` o `navigator.standalone` solo para pintar la ayuda y ocultar la entrada de instalar, sin enviarlo al servidor.
- **E09-REQ-36 (OKR-2) – Casa sin volver a entrar:** WHEN un Miembro abre la aplicación instalada con una sesión vigente, la web deberá mostrar Casa, o antes «Mientras no estabas» si hay novedades (E08), sin pedir código ni PIN.
- **E09-REQ-37 – Prueba de la lista de precarga:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán comprobar que la lista de precarga contiene `/` y ningún recurso de `/api`.
- **E09-REQ-38 – La API fuera de la caché:** La integración continua deberá ejecutar en `e2e/specs/service-worker.spec.ts`, etiquetada `@ci`, la prueba «el service worker no guarda ni sirve respuestas de `/api`», en la que `/api/me` llega a la red y no aparece en `caches`.
- **E09-REQ-39 – Arranque sin red:** La integración continua deberá ejecutar en `service-worker.spec.ts`, etiquetada `@ci` como comprobación de plataforma y anotada como excepción en `apps/api/test/README.md`, la prueba «la aplicación abre sin red y muestra la banda».
- **E09-REQ-40 – Ciclo de vida en el navegador:** Las pruebas de navegador deberán comprobar en `service-worker.spec.ts`, sin etiqueta `@ci` (puerta local contra el build o ejecución manual `full`), que el service worker controla la página tras recargar, borra las cachés antiguas tras un despliegue con otra lista y con `SW_DISABLED=1` se da de baja, recargando y sondeando hasta ver 0 cachés y 0 registros, sin volver a recargar mientras un worker se instala o se activa.
- **E09-REQ-41 – Sesión en teléfonos reales:** Una persona deberá comprobar tras instalar y tras un despliegue que Android conserva la sesión y que en iOS se pide Código de Familia, perfil y PIN una sola vez y la sesión se conserva entre aperturas.
- **E09-REQ-42 – Recarga al volver a Casa:** IF el service worker que controla la página ha cambiado desde que se cargó, THEN la web deberá recargarse sola la próxima vez que vuelva a ser visible estando en Casa y sin ninguna acción ni entrada con PIN en curso. Antes comprueba que el servidor responde (D-E09-25), y vale también la pantalla de carga que ha fallado (D-E09-27).
- **E09-REQ-43 – Prueba de la recarga:** Las pruebas de navegador deberán comprobar en `service-worker.spec.ts`, sin etiqueta `@ci` (puerta local contra el build o ejecución manual `full`), que tras un cambio de service worker la web no se recarga con un comando en curso ni fuera de Casa y sí al volver a ser visible en Casa sin nada en curso.
- **E09-REQ-44 – Variable de apagado en el despliegue:** La integración continua deberá pasar la variable del repositorio `SW_DISABLED` al paso de compilación de cada despliegue: el de `preview` en esta historia y el de `production` cuando la 1.6 cree su flujo (D-E09-16).
- **E09-REQ-45 – Carga diferida con fallo tratado:** IF la web carga un módulo con `import()` dinámico, THEN la web deberá tratar su fallo, porque un trozo antiguo deja de existir tras actualizar.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único)
- Must not change: Las rutas y contratos de `/api`, las cookies `__Host-` y las sesiones (AD-14), ni el refresco al recuperar el foco y cada 60 s de E02.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-21, 22, 23, 24, 37 | Construir y servir con `preview`, recargar; arrancar `pnpm dev`; cambiar solo `_headers`; lista de 786 433 bytes | `dist/client/sw.js` con `/` en la lista y nada de `/api`; controla la página, una sola caché `caromagotchi-{hash}` que cambia con `_headers`; el build falla al pasar el máximo; en `dev` no hay registro | Prueba de Node y Playwright |
| E09-REQ-25, 28, 33, 38 | Con el service worker activo, pedir `/api/me`, hacer un `POST` e inspeccionar `caches`; pedir un archivo de `/assets/` que no existe | Llegan a la red sin `respondWith` y el worker no repite el `POST`; ninguna caché tiene `/api`, respuestas no `basic`, no 200 ni con un `Content-Type` que no corresponde a la extensión | Playwright `@ci` y prueba de Node |
| E09-REQ-26, 32, 39 | Tras una primera apertura con red, cortarla y recargar; devolverla; navegación que no responde en 4 s | Armazón con la banda «No hay conexión», sin página de error del navegador, y reintento solo; a los 4 s se sirve el armazón | Playwright (`@ci` la de sin red) |
| E09-REQ-27, 29, 30, 40 | Desplegar otra lista con una pestaña abierta, ocultarla y mostrarla; pedir `/sw.js` | `no-cache` y `Service-Worker-Allowed: /`; al volver busca la versión nueva, sin aviso, y las cachés antiguas desaparecen | Playwright |
| E09-REQ-42, 43 | Con el service worker ya cambiado, volver a la página: con un comando retenido, fuera de Casa y en Casa sin nada en curso | No se recarga en los dos primeros casos y sí en el tercero; la primera toma de control de una página sin worker no recarga | Playwright |
| E09-REQ-44, 45 | Leer `.github/workflows/ci.yml` y buscar `import(` en `apps/web/src` | La compilación de `preview` recibe `SW_DISABLED`; no hay `import()` sin tratar su fallo | Revisión |
| E09-REQ-31, 40 | Construir con `SW_DISABLED=1` y abrir donde había un service worker; recargar y sondear | Cero cachés y ningún registro, en dos o tres navegaciones | Playwright |
| E09-REQ-34, 35, 36 | Modo instalado sin pase; modo instalado con sesión vigente; navegador normal; revisar la red | Línea «¿No tienes el código? Pídelo a quien lleva el clan» solo en instalada sin pase; con sesión, Casa directa, o antes «Mientras no estabas»; el modo no viaja | Playwright con modo simulado |
| E09-REQ-41 | Instalar, abrir varias veces y desplegar, en Android y en iPhone | Android conserva la sesión; iOS pide código, perfil y PIN una vez y después la conserva; tras el despliegue se ve la versión nueva | Persona |

Verify: Contra el build, con la red cortada una recarga muestra el armazón con «No hay conexión» y, tras usar `/api/me`, ninguna caché contiene una respuesta de `/api`.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/epic-caromagotchi-instalable.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-14, AD-18, AD-19, AD-21, AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md (AD-82 a AD-87; «Decisiones al preparar la construcción»)

## Notes

- Orden de construcción: segunda historia; necesita la 9.1.
- No va en paralelo con la 9.1. Choca con otras épicas en `apps/web/vite.config.ts`, `apps/web/src/app/api-client.ts`, `.github/workflows/`, Casa, `apps/web/public/_headers`, `apps/web/index.html`, `apps/web/src/main.tsx` y la pantalla de Código de Familia.
- Las pruebas con service worker solo valen contra el build (`pnpm e2e:preview` o `pnpm e2e:ci`), no contra `pnpm dev`.
- Pasos de persona: comprobar la sesión en un Android y un iPhone reales tras instalar y tras un despliegue.
- Pasos de persona, apagado del service worker: 1) poner la variable del repositorio `SW_DISABLED` a `1`; 2) desplegar; 3) comprobar en un dispositivo que no quedan cachés ni registro (en dos o tres navegaciones, separadas un par de segundos); 4) volver a poner la variable a `0`.
- Contratos: `apps/api/test/CONTRACTS-9.2.md` (R482 a R544). Resuelve los dos avisos de la revisión de la 9.1: la recarga sola espera a una instalación en marcha, como mucho 60 s tras aceptar (R506), y `register` puede faltar, fallar o dar `undefined` (R486). D-E09-24: tampoco hay recarga sola sin conexión ni con «Reintentar» a la vista. UXQ-163 la cierra D-E09-22: tras la recarga sola se ve el primer Carogotchi.
- Sin pantallas nuevas: una línea en «Código de Familia». El icono de aviso que sustituye al «!» (D-E09-28) se añadió en los arreglos, por decisión del responsable de producto.
- `pnpm e2e` se salta `service-worker.spec.ts`: la puerta de esta historia añade ese archivo contra el build (D-E09-12).
- La sesión tras un despliegue no se puede comprobar con una pull request, que vacía la base de `preview`: los pasos están en `docs/process/pasos-humanos.md` (D-E09-17).
- El commit de contratos deja hechos `SW_DISABLED` en `ci.yml`, el bloque `/sw.js` de `_headers` y, en `apps/api/test/README.md`, la excepción `@ci` de «la aplicación abre sin red y muestra la banda». Hay una sola pista de implementación, la web: la API no cambia.
- Comprobación adicional (riesgo alto): revisión de seguridad del diff del service worker antes de fusionar.
