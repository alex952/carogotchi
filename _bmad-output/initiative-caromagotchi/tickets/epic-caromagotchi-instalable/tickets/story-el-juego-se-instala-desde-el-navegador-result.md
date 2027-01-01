---
title: "El juego se instala desde el navegador"
ticket: 1
status: built
baseline_revision: "7b3c802"
---

# Historia 9.1 – resultado de la construcción

Commit de contratos: `d88485a`. Arte: `296acd9`. Web: `14b7afe`. Pruebas de aceptación: `d146e68`. Convergencia: `ea1cc64`, después de las fusiones `0887402` y `7f54af4`.

## Qué se construyó

El manifiesto, los metadatos de la página y sus cabeceras; el icono de la aplicación como fuente del generador de arte y sus cuatro PNG en `apps/web/public/icons/`; las zonas seguras; y `apps/web/src/features/install/`: la fila de «Yo», la hoja «Ponlo en tu pantalla» para iPhone y iPad, la tarjeta única de Casa y «¡Listo! Ya está en tu pantalla». No hay service worker: es de la 9.2.

## Convergencia

Un fallo en la web: al irse la fila, un control tomaba el foco aunque nadie lo tuviera (R471). Fallaron seis pruebas de navegador en la primera ejecución, ninguna por un fallo del producto. De 60 fallos inyectados en la web y en sus uniones, 45 se detectaron a la primera, diez más con pruebas nuevas o más estrictas y cinco no cambian nada que se vea. Lo resuelto está en `apps/api/test/CONTRACTS-9.1.md`, «Rulings of the convergence» (R471 a R478).

## Después de la convergencia

- Revisión independiente y QA en el navegador: ningún hallazgo crítico, alto ni medio. Los arreglos son `2fdf77e` (R479 a R481): «Instalar» ya no puede quedarse hundido hasta recargar, «¡Listo!» retiene los toques cuando mueve «Salir» y el tercer paso de iOS se ve cortado con el móvil tumbado.
- Los límites aceptados están en `CONTRACTS-9.1.md`, «Accepted, and noted».
- La simplificación es `27d5145`: sin cambios de comportamiento, con las capturas de antes y después idénticas byte a byte.
- Los documentos se ajustaron a lo construido en `a8fbd4c`.
- `origin/main` seguía en `7b3c802`: no hubo nada que fusionar.

## Cifras

Sobre el código final: `pnpm test` 10.098 pruebas superadas (`apps/api` 8.707, `rules` 1.093, `contracts` 285, `content` 13). En el navegador, `install.spec.ts` es nuevo, `pnpm e2e:ci` tiene 75 pruebas superadas y `pnpm e2e`, 2.566 superadas y 2 omitidas, ejecutada entera dos veces: tras los arreglos y tras la simplificación. `install.spec.ts` contra el build, 106 superadas, tras los arreglos y antes de la simplificación. `lint`, `typecheck` y `art:check`, sin errores. `pnpm e2e:all` no está entre las comprobaciones hechas: solo se exige antes de publicar en producción.

## Verification & AC Proof

«Node» es `apps/api/test/node/install/` y, para el arte, `apps/api/test/node/art/`. «Navegador» es `e2e/specs/install.spec.ts`. Las reglas son las de `CONTRACTS-9.1.md`.

| ID | Implementación | Evidencia | Resultado |
|---|---|---|---|
| E09-REQ-01, E09-REQ-03 | `public/manifest.webmanifest`, `index.html` (R436, R442) | Node `web-files`, Navegador | Pass |
| E09-REQ-02, E09-REQ-04 | `art/app-icon.art.txt` (R436 a R438) | Node `icons` | Pass; arte aprobado (UXQ-95) |
| E09-REQ-05, E09-REQ-06, E09-REQ-07 | `scripts/art/icon.ts`, `build.ts` y `files.ts` (R437, R439, R440) | Node `icons`, `build`, `check` y `contact-sheet`; `art:check` | Pass |
| E09-REQ-08, E09-REQ-19 | `public/_headers` (R441) | Node `web-files`, Navegador contra el build | Pass en local; falta el borde de Cloudflare |
| E09-REQ-09 | `app/styles.css` (R443, R473) | Navegador, con las zonas seguras de Chromium | Pass; falta un iPhone con muesca |
| E09-REQ-10, E09-REQ-15 | `install-state.ts`, `install-row.tsx` (R444, R445, R450) | Node `install-state`, Navegador | Pass |
| E09-REQ-11, E09-REQ-12 | `install-store.ts`, `me-screen.tsx`, `home-screen.tsx` (R446 a R449, R451, R452, R471, R474, R479, R480) | Navegador, con la oferta simulada | Pass; falta el diálogo real |
| E09-REQ-13, E09-REQ-14 | `install-sheet.tsx`, `app/sheet.tsx` (R445, R453 a R456, R472, R477, R481) | Navegador, con Safari simulado; Node `install-icons` | Pass; falta un iPhone real |
| E09-REQ-16, E09-REQ-17 | `install-card.tsx`, `install-state.ts`, `entry.tsx` (R457 a R462, R475) | Node `install-state`, Navegador | Pass |
| E09-REQ-18 | `install-store.ts` (R463, R464) | Navegador | Pass |
| E09-REQ-20 | – | Una persona | NO VERIFICADO |
| INV-6 | Solo `install.openDays` e `install.cardSeen`, en el dispositivo | Navegador (R463, R464) | Pass |

## Decisiones de construcción

Del responsable de producto, el 2027-01-01: el arte (UXQ-95). Pendientes de su revisión: D-E09-01 a D-E09-23, R-E09-01 a R-E09-03, los puntos PINNED y los «Decidido por el orquestador» de `CONTRACTS-9.1.md`. Abiertas y sin bloquear nada: UXQ-165 a UXQ-167.

## Diferencias con los documentos

- Corregidas: la firma de `useInstall` y quién abre la hoja de iOS en el diseño, cuándo deja de estar hundido «Instalar» en `EXPERIENCE.md` y lo que enseña la hoja de contacto en `DESIGN.md`.
- Sin corregir, porque es del responsable de producto: el PRD («Más adelante» y A-5) pone E09 cuando el juego ya está en uso, y se ha construido antes de abrir (D-E09-09 y D-E09-23).

## NO VERIFICADO

Solo lo puede comprobar una persona o un entorno desplegado:

- Instalar en un Android y en un iPhone reales: el diálogo, el icono recortado por el lanzador y el nombre (E09-REQ-20).
- Que los tres pasos dicen lo que se ve en un iPhone, también con Chrome y dentro de una aplicación de mensajes.
- Una muesca real y Safari: las zonas seguras son las de Chromium.
- Un lector de pantalla real.
- Que el borde de Cloudflare aplica las cabeceras. Nada se ha comprobado en `preview`.

## Pendiente

- La pull request, su ejecución de CI, la verificación en `preview` y la aprobación del responsable de producto.
- Los pasos humanos 1, 3, 4, 5 y 10 de `docs/process/pasos-humanos.md`, sección «Épica E09».
- El paso de `built` a `done`, después de la fusión.
