---
title: "La aplicación instalada abre sola, se actualiza y avisa sin conexión"
ticket: 2
status: built
baseline_revision: "910481b"
---

# Historia 9.2 – resultado de la construcción

Commit de contratos: `4dc3082`. Pruebas de aceptación: `f14c501`. Web: `eb6f7fa`. Convergencia: `f7a27f3`, después de la fusión `06e028c`. Arreglos: `5585a9f`. Simplificación: `fc5d4b6`. Documentos: `cd3ffcd`. `origin/main`, con E11 y E12 ya en el árbol, entró en `d726606`.

## Qué se construyó

El service worker `apps/web/src/sw/sw.ts` y los scripts que lo publican como `/sw.js` (`apps/web/scripts/sw/`), con su interruptor `SW_DISABLED`; su registro y la recarga sola en Casa (`register-sw.ts`, `reload-gate.ts` y `reload-rules.ts`); y la línea bajo el código en la aplicación instalada. La API no cambia.

## Convergencia

Lo resuelto está en `apps/api/test/CONTRACTS-9.2.md`, «Rulings of the convergence» (R527 a R533).

## Después de la convergencia

- Revisión de seguridad: ningún hallazgo crítico ni alto, dos medios y ocho bajos. QA en el navegador: uno importante, uno menor y uno de aspecto.
- Los arreglos son R534 a R544. La recarga comprueba antes que el servidor responde y, mientras llega la página nueva, la antigua no acepta nada. La web deja fuera de cualquier respuesta las claves que no conoce. Una instalación que falla para pronto y mira antes si hay sitio. Un almacén que no contesta no retiene al worker.
- El «!» escrito delante de los avisos es ahora el icono `warning`, por decisión del responsable de producto (D-E09-28). El dibujo falta por aprobar.
- Los límites aceptados están en `CONTRACTS-9.2.md`, «Accepted, and noted».
- Simplificación sin cambios de comportamiento: 20.000 peticiones al azar dan las mismas respuestas, las mismas cachés y las mismas peticiones a la red antes y después, y ninguna de `/api` ni de otro método que `GET` se contesta o se guarda.

## Después de la comprobación en `preview`

Con una red que no contesta nunca, el worker servía su página a los 4 s, pero la pantalla seguía en blanco: `/sprites/sprites.css` retiene lo que se pinta y se pedía a la red sin plazo. Ahora una página que sale de la caché toma de ahí todos sus archivos, y los archivos sin hash que pide una página de la red tienen también 4 s (R498, R514, R530 y R545). El huevo y «Un momento…» se pintan a los 4,1 s en Chromium y en el WebKit de Playwright.

Con este arreglo: `pnpm test` 10.414 pruebas superadas (`apps/api` 9.023), `pnpm e2e` 2.580 superadas y 63 omitidas, `service-worker.spec.ts` contra el build 61 superadas y 1 omitida y `pnpm e2e:ci` 77 superadas. Las cifras que siguen son las de antes.

## Cifras

Sobre el código final: `pnpm test` 10.390 pruebas superadas (`apps/api` 8.999, `rules` 1.093, `contracts` 285, `content` 13). `pnpm e2e`, 2.580 superadas y 62 omitidas, ejecutada entera dos veces: tras los arreglos y tras la simplificación. `service-worker.spec.ts` contra el build, 60 superadas y 1 omitida, también dos veces. `pnpm e2e:ci`, 77 superadas. `lint`, `typecheck` y `art:check`, sin errores. `pnpm e2e:all` no está entre las comprobaciones hechas.

## Verification & AC Proof

«Node» es `apps/api/test/node/install/`. «Navegador» es `e2e/specs/service-worker.spec.ts` contra el build, salvo donde se dice. Las reglas son las de `CONTRACTS-9.2.md`.

| ID | Implementación | Evidencia | Resultado |
|---|---|---|---|
| E09-REQ-21, E09-REQ-37 | `scripts/sw/` (R484, R487 a R491) | Node `precache-list` | Pass |
| E09-REQ-22 | `app/register-sw.ts` (R485, R486) | Navegador, también contra `pnpm dev` | Pass |
| E09-REQ-23, E09-REQ-24 | `sw/sw.ts` (R492 a R494, R538 a R541) | Node `worker`, Navegador | Pass |
| E09-REQ-25, E09-REQ-28, E09-REQ-33, E09-REQ-38 | `sw/sw.ts` (R495, R499, R500, R522) | Node `worker`, Navegador `@ci` | Pass |
| E09-REQ-26, E09-REQ-27 | `sw/sw.ts` (R496 a R498, R530, R545) | Node `worker`, Navegador | Pass |
| E09-REQ-29, E09-REQ-42, E09-REQ-43 | `register-sw.ts`, `reload-gate.ts`, `reload-rules.ts`, `entry.tsx`, `home-screen.tsx` (R502 a R511, R534 a R537, R542) | Node `register-sw`, `reload-rules`, `pending-posts` y `web-answers`; Navegador | Pass |
| E09-REQ-30 | `public/_headers` (R482, R483) | Node `web-files`, Navegador | Pass en local; falta el borde de Cloudflare |
| E09-REQ-31, E09-REQ-40 | `sw/sw.ts` (R517, R518, R540) | Node `worker`, Navegador | Pass; falta un teléfono real |
| E09-REQ-32, E09-REQ-39 | `sw/sw.ts`, `loading-screen.tsx` (R512 a R514, R545) | Navegador `@ci` | Pass |
| E09-REQ-34, E09-REQ-35, E09-REQ-36 (OKR-2) | `code-screen.tsx` (R520, R521, R544) | `e2e/specs/install.spec.ts` | Pass |
| E09-REQ-41 | – | Una persona | NO VERIFICADO |
| E09-REQ-44 | `.github/workflows/ci.yml` (R516) | Node `ci-workflow` | Pass en `preview`; `production` es de la 1.6 |
| E09-REQ-45 | Ningún `import()` en `apps/web/src` (R525) | Node `web-files` | Pass |
| INV-1, INV-6, INV-10 | Nada de nadie en la caché ni en el armazón (R500, R512, R522) | Node `worker`, Navegador | Pass |

## Decisiones de construcción

Del responsable de producto, el 2027-01-01: D-E09-28, el icono de aviso, y una pull request por épica (`docs/process/epic-loop.md`). Pendientes de su revisión: D-E09-24 a D-E09-27, los puntos PINNED y los «Decidido por el orquestador» de `CONTRACTS-9.2.md`.

## Diferencias con los documentos

- Corregidas: el diseño imprimía el código del service worker y de su registro, que ya no era el construido; ahora dice qué hacen. `E09-REQ-42`, `EXPERIENCE.md` y la columna recogen D-E09-25 a D-E09-27.
- Aclarada, sin cambiar la regla: AD-44. Los esquemas de E01 siguen siendo estrictos y la web los lee dejando fuera lo que no conoce.

## NO VERIFICADO

Solo lo puede comprobar una persona o un entorno desplegado:

- La sesión tras instalar y tras un despliegue en un Android y en un iPhone reales (E09-REQ-41).
- Una actualización, abrir sin conexión y el apagado en esos móviles, y Safari: las pruebas son de Chromium.
- Que el borde de Cloudflare sirve `/sw.js` con sus cabeceras.
- Un lector de pantalla real y una ventana privada real.

## Pendiente

- La aprobación del icono de aviso por el responsable de producto, antes del push.
- La pull request de la épica, su ejecución de CI y la verificación en `preview`.
- Los pasos humanos 1, 3, 6 a 10 y 13 a 15 de `docs/process/pasos-humanos.md`, sección «Épica E09».
- El paso de `built` a `done`, después de la fusión.
