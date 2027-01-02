# Loop por épica

Cada épica de Caromagotchi (E01–E12) pasa por el mismo ciclo de siete fases. Una épica no empieza hasta que las épicas de las que depende están cerradas, y no se cierra hasta que su fase 6 termina. Las fases 1 y 2 se hacen una vez por épica; las fases 3 a 6 se repiten por cada historia; la fase 7 cierra la épica. El plan de producto vive en `_bmad-output/initiative-caromagotchi/`; este documento solo describe cómo se construye cada épica.

## Resumen

| Fase | Alcance | Objetivo | Quién (BMad) | Modelo | Sale cuando |
|---|---|---|---|---|---|
| 1. Clarificación de arquitectura | Épica | Cerrar lo que la épica deja abierto antes de escribir código | Sofia (inception), Winston (`arch-epic`), Sally (`ux-epic`), John (`prd-epic`) | Opus para arquitectura, Sonnet para el resto | Épica `refined: true`, `arch-epic` y `contract.yaml` terminados, preguntas respondidas por el product owner |
| 2. Análisis de dependencias | Épica | Convertir la épica en un grafo de historias y en oleadas | Sofia | Sonnet, verificación con Haiku | Grafo sin ciclos, cada requisito cubierto una vez, oleadas y propiedad de archivos definidas |
| 3. Implementación y tests en paralelo | Historia | Contratos primero; después dos pistas aisladas | Amelia | Sonnet; Opus en zonas de riesgo | Tests en verde, lint y tipos limpios, pistas unidas |
| 4. QA en navegador | Historia | Probar lo construido como lo usaría la familia | Amelia (`TEST`), Sally (`ux-audit`) | Sonnet, evidencia con Haiku | Suite Playwright en verde contra el build y, si hay pantallas, recorrido exploratorio sin hallazgos bloqueantes |
| 5. Simplificación, reuso y bugfixing | Historia | Revisar, limpiar y arreglar | `bmad-code-review`, `/simplify`, Amelia (`DEBUG`) | Opus para la revisión de riesgo, Sonnet para los arreglos | Sin hallazgos abiertos altos o medios, puertas repetidas en verde |
| 6. Deriva documental | Historia | Que ningún documento diga algo que el código ya no hace | Agente de documentación; el orquestador decide lo que es decisión de diseño | Sonnet, búsqueda con Haiku | Documentos corregidos o escalados, trazabilidad limpia, commit de la historia |
| 7. Cierre | Épica | Dejar constancia y aprender | Revisión de fidelidad, `bmad-retrospective`, Sofia | Modelo principal | Pasos humanos hechos, aprobación del product owner, épica cerrada |

Las fases 4 y 5 forman un bucle interior: cada arreglo de la fase 5 vuelve a pasar por las puertas. El bucle se corta tras dos intentos fallidos sobre la misma causa raíz y el problema sube al product owner.

## Reglas que valen en todas las fases

- **Las decisiones de producto son del product owner.** Los agentes no fijan respuestas provisionales a preguntas de producto: se reúnen y se le plantean en un solo lote.
- **Un solo agente a la vez sobre documentos acoplados.** PRD, sistema UX, arquitectura base y diseño de épica se editan en serie, nunca en paralelo.
- **Los documentos de planificación mandan.** Si lo construido no encaja con ellos, se escala; no se adapta el documento en silencio.
- **Evidencia, no afirmaciones.** Las puertas (lint, tipos, tests, navegador) las repite un agente independiente después de cada ronda de cambios, incluidos los cambios de documentación. Qué pruebas de navegador se ejecutan en cada momento está en «Cuándo se ejecutan las pruebas de navegador».
- **El orquestador es dueño del estado.** Actualiza el estado de cada ticket y su archivo de resultado al cambiar de fase.
- **Ningún agente espera con un bucle.** No se espera a otro proceso con un bucle de shell sobre `pgrep` o `grep`: el bucle coincide con su propia línea de órdenes o espera una línea que nunca llega. Una orden larga se ejecuta en primer plano con un tiempo límite generoso, o en segundo plano confiando en el aviso de que ha terminado.
- **Una pull request por épica.** Siempre que se pueda, una sola pull request lleva todas las historias de la épica, y se piden una vez por épica la aprobación de las pantallas, el push, la verificación en `preview` y el permiso para fusionar. Una pull request de una sola historia necesita un motivo, que se escribe en su descripción.
- **El cupo de `preview`.** El plan gratuito de Cloudflare permite 100.000 filas escritas al día en D1 para toda la cuenta, y se renueva a las 00:00 UTC. Cada push a una pull request vacía y siembra `preview`, y una verificación larga escribe decenas de miles de filas. Antes de una verificación en `preview` se comprueba cuánto queda del cupo del día, y no se sube un arreglo suelto a una pull request el mismo día de una verificación larga: se agrupa con el siguiente push. Agotado el cupo, `preview` responde 500 hasta la renovación. Cuando exista `production` en la misma cuenta, compartirá ese cupo.
  - Decision: 2027-01-01 – Del responsable de producto. Sustituye a lo acordado el 2026-12-31, que permitía una pull request por historia cuando era más rápido.

## Cuándo se ejecutan las pruebas de navegador

La suite completa (`pnpm e2e`) es lenta. Se ejecuta así:

| Momento | Pruebas de navegador |
|---|---|
| Commit de contratos (3a) | Solo `pnpm e2e:ci`, con `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm art:check` |
| Pista de tests (3b) | Ninguna: sus archivos pasan la comprobación de tipos y `playwright test --list` |
| Convergencia (3c) | Mientras se itera, solo los archivos afectados. Al final, `pnpm e2e` una vez: es la ejecución completa de la historia |
| Ronda de arreglos y ronda de simplificación (fase 5) | Mientras se itera, solo los archivos afectados. Al final de cada ronda, `pnpm e2e` una vez |
| Cambios en el service worker, en su registro o en la recarga | Además, al final de cada ronda, `service-worker.spec.ts` contra el build, que `pnpm e2e` se salta casi entero (`CONTRACTS-9.2.md`, «The tags and the gates») |
| Antes del push | La doble ejecución completa contra tests inestables, una vez por épica |

- Decision: 2026-12-31 – Acordado con el responsable de producto. Vale desde E08.

## Fase 1 – Clarificación de arquitectura

**Entrada.** Épica `refined: false` con sus dependencias cerradas.

Esta fase es una puerta dura: ninguna historia de la épica empieza antes de que termine.

1. Sofia abre la Epic Inception y lista las preguntas abiertas que el PRD asignó a la épica.
2. El product owner recibe todas las preguntas de producto en un solo lote y las responde.
3. Winston escribe el `arch-epic` y su `contract.yaml` siempre que la épica tenga API, datos o permisos: tablas, endpoints, esquemas, códigos de error, matriz de permisos y carreras. Solo se omite en épicas sin contratos nuevos, y la omisión se anota con su motivo.
4. Sally escribe un `ux-epic` cuando la épica añade pantallas o flujos que `EXPERIENCE.md` no cubre.
5. Sofia fija los requisitos EARS de la épica, los invariantes que le aplican y su «Done when».

**Límite de tamaño.** Una épica se refina con el detalle mínimo que necesita su primera historia; una historia no pasa de unos 30 requisitos. Si los supera, se parte antes de aprobarla.

**Salida.** Épica `refined: true` con sus documentos adoptados. Si la clarificación contradice el PRD, el sistema UX o la arquitectura base, se replanifica con Sofia (`REPLAN`).

## Fase 2 – Análisis de dependencias entre tareas

1. Sofia parte la épica en pocas historias gruesas, cada una un recorrido de usuario de extremo a extremo, y registra sus dependencias en `tickets.toml`.
2. Las historias se agrupan en **oleadas**: dos historias comparten oleada solo si no dependen entre sí y no escriben los mismos archivos.
3. Para cada historia se fijan las carpetas que posee, los contratos que crea o consume, su nivel de riesgo, los archivos de cada pista y sus pasos solo humanos.
4. Un agente de verificación comprueba con evidencia: el grafo no tiene ciclos, cada requisito está cubierto exactamente una vez y `tickets.py status`, `trace` y `next` no informan de errores.

**Salida.** Plan de oleadas en la épica.

## Fase 3 – Implementación y tests en paralelo

Cada historia sigue tres pasos.

**3a. Contratos primero.** El implementador deja en un commit lo que ambas pistas necesitan: migraciones, esquemas en `packages/contracts`, rutas registradas con manejadores vacíos, puertos, dependencias instaladas, scripts y la forma en que los tests controlan el tiempo. En ese commit deben pasar `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm art:check` y `pnpm e2e:ci`; la suite completa de navegador no se ejecuta.

**3b. Dos pistas aisladas.** A partir del commit de contratos:

- **Worktrees.** Todos deben verse en la interfaz de Orca (skill `orca-cli`). Se crean con `orca worktree create --name <tarea> --base-branch <commit o rama> --branch <rama> --parent-worktree active --json` desde el checkout principal, o en cualquier ruta con `git worktree add` y después se nombran y enlazan con `orca worktree set --worktree path:<ruta> --display-name <tarea> --parent-worktree id:<repoId>::<ruta del checkout principal> --json`. El repositorio muestra en Orca los worktrees que no creó Orca.
- **Pista de tests.** Trabaja en su propio worktree, creado desde ese commit. Escribe los tests de aceptación desde los requisitos y el `contract.yaml`, citando el identificador de cada requisito. No lee el código de implementación ni comparte carpeta con él. Lo que no se puede probar en local se lista como tal, sin simularlo. No ejecuta las pruebas de navegador, que no pueden pasar sin la web: sus archivos deben pasar la comprobación de tipos y `playwright test --list`, y se ejecutan por primera vez en la convergencia.
- **Pista de implementación.** Trabaja en el worktree de la épica. Las historias de riesgo alto (autenticación, permisos, concurrencia, migraciones, estado compartido) van a Opus; el resto a Sonnet. Solo formatea sus propios archivos.

**3c. Convergencia.** Se une la rama de tests y se ejecutan contra la implementación. Si un test falla se decide con el requisito en la mano cuál de los dos se equivoca; nunca se relaja un test para que pase ni se adapta el código a un test que lee mal el requisito. Mientras se itera se ejecutan solo los archivos de navegador afectados; la suite completa, una vez al final.

Las comprobaciones por mutación no se repiten: la pista de tests y las de implementación conservan las suyas, y la convergencia inyecta fallos solo en la web y en las uniones entre capas (unos 40), no en las capas ya cubiertas.

**Salida.** Lint, tipos y tests en verde, y un archivo de resultado con la prueba de cada requisito.

## Fase 4 – QA en navegador

1. **Suite automatizada.** Playwright ejecuta los recorridos de la historia y la regresión anterior. Las puertas de cada pull request son dos: en la CI, los tests etiquetados `@ci` contra el build; en local, `pnpm e2e` contra el servidor de desarrollo (cuándo, en «Cuándo se ejecutan las pruebas de navegador»), con todos los tests en vista móvil (360 px) y en escritorio solo los de plataforma y los etiquetados `@desktop`, repartidos entre varios procesos. La suite completa en las dos vistas (`pnpm e2e:all`) ya no es una puerta de cada pull request: es obligatoria antes de publicar en `production` (historia 1.6). Contra el build se puede lanzar en local (`E2E_ALL=1 pnpm e2e:preview`) o a mano en la CI (opción `full`). Cada test nuevo que cumpla los criterios de `apps/api/test/README.md` se etiqueta `@ci`, `@desktop` o ambas.
   - Decision: 2026-12-29 – Decidido por el orquestador a petición del responsable de producto: la suite completa en las dos vistas deja de ser una puerta de cada pull request y pasa a serlo de cada publicación en `production`. Motivo: tardaba unas tres horas y casi todos los tests comprueban lo mismo en las dos vistas.
2. **Recorrido exploratorio.** Solo en historias con pantallas: un agente conduce un navegador real contra el build, sigue los recorridos del PRD y compara cada pantalla con `DESIGN.md`, `EXPERIENCE.md` y los mockups. La especificación manda sobre los mockups.
3. **Auditoría UX.** En historias con pantallas nuevas, Sally hace un `ux-audit`.
4. Cada fallo se registra con pasos de reproducción. Lo que no se pudo probar se anota como `NOT VERIFIED`, nunca como aprobado.

**Salida.** Suite en verde y lista de defectos clasificada por severidad.

## Fase 5 – Simplificación, reuso de código y bugfixing

1. **Revisión de código por historia.** `bmad-code-review` independiente sobre el diff de la historia, en modo solo informe; profundidad alta en las historias de riesgo alto. Cada hallazgo se reproduce antes de informarlo.
2. **Arreglos.** Cada hallazgo y cada defecto de la fase 4 se arregla con un test que falle contra el comportamiento anterior; la prueba se obtiene revirtiendo el arreglo y viendo fallar el test.
3. **Simplificación y reuso.** `/simplify` sobre el diff. Las mejoras fuera del alcance de la historia se anotan para la siguiente, no se aplican.
4. **Puertas repetidas.** Un agente independiente repite todas las puertas tras la última ronda de cambios. Durante los arreglos y la simplificación solo se ejecutan los archivos de navegador afectados; la suite completa, una vez al final de cada una de las dos rondas.
**Salida.** Sin hallazgos abiertos de severidad alta o media. Lo aplazado queda apuntado con su motivo.

## Fase 6 – Deriva documental

Se ejecuta en cada historia, con el código ya definitivo y antes de su commit de cierre. Su pregunta es una sola: ¿hay algún documento que este cambio haya dejado falso o incompleto?

1. **Qué cambió.** El orquestador resume el cambio de la historia: contratos tocados, comportamiento nuevo o distinto, campos, textos de pantalla, decisiones y rulings tomados durante las fases 3 a 5, y lo que quedó aplazado.
2. **Dónde buscar.** Un único agente recorre, con ese resumen: el PRD, el sistema UX (`DESIGN.md`, `EXPERIENCE.md`), la arquitectura base y su registro de decisiones, el diseño de la épica y su `contract.yaml`, la épica y sus historias, `docs/process/` (este loop y `pasos-humanos.md`), `AGENTS.md`, `README.md` y las notas de contrato de los tests (`apps/api/test/CONTRACTS-*.md`).
3. **Corregir o escalar.** Un documento que solo está desfasado se corrige para que coincida con el código final, con nombres y valores reales. Un documento que recoge una decisión de diseño distinta de lo construido no se edita: se escala al product owner o se replanifica.
4. **Lo que nunca entra en un documento.** Estado de avance en el `README.md` (qué historia va en curso, qué funciona hoy, recuentos de tests, fechas de comprobaciones): el estado vive en el árbol de tickets y en las pull requests. El repositorio es público: ni secretos, ni direcciones reales del despliegue, ni nombres de personas.
5. **Pasos humanos y preguntas.** Los pasos que solo puede hacer una persona se añaden a `pasos-humanos.md` con su comando exacto; las preguntas de UX o de producto que hayan salido se reúnen en la lista de preguntas abiertas para el siguiente lote.
6. **Comprobación.** Trazabilidad limpia (`tickets.py status`, `trace` y `next`), enlaces y rutas que resuelven, encabezados sin renombrar en los documentos de planificación.
7. **Commit de la historia.** Un commit por historia en la rama de la épica, con los documentos corregidos dentro; el orquestador pone el ticket en `built` y actualiza su archivo de resultado.

**Salida.** Ningún documento contradice el código; lo escalado queda apuntado con su pregunta.

## Pasos humanos

Los pasos que solo puede hacer una persona (cuentas, secretos, despliegues, pruebas con móviles) se acumulan en una única lista: `docs/process/pasos-humanos.md`. Una historia está `built` cuando pasa la fase 6 y `done` cuando además sus pasos humanos están hechos.

**Tope.** Como mucho dos historias pueden estar `built` sin haberse verificado en un entorno real. Al llegar al tope, el loop se detiene y pide al product owner que complete la lista antes de empezar otra historia.

## Fase 7 – Cierre de la épica

1. Revisión de fidelidad: lo construido cumple la épica refinada y los contratos, sin alcance añadido.
2. Deriva documental de la épica entera: una última pasada de la fase 6 sobre el conjunto, por si la suma de historias dejó algo incoherente entre documentos.
3. `bmad-retrospective` registra el veredicto de la épica y propone mejoras a este loop y a las guías del repo.
4. El product owner prueba la épica en el entorno real y la aprueba.
5. Sofia cierra la épica y se elige la siguiente según el mapa de dependencias.

## Épicas en paralelo

El mapa del PRD permite solapar épicas una vez cerrada E02: E03, E04 y E05 no dependen entre sí. Se ejecutan como máximo dos o tres a la vez, cada una en su worktree y con su propio loop.

## Puertas humanas

El product owner interviene en cuatro puntos: responde el lote de preguntas en la fase 1, completa los pasos humanos cuando se alcanza el tope, decide cuando el bucle 4–5 se corta sin converger y aprueba el cierre en la fase 7.

## Revisión de seguridad periódica

Cada seis meses, tras E10 y antes de publicar un cambio de acceso, permisos, service worker o despliegue, una sesión nueva sigue [la guía de la revisión periódica](revision-de-seguridad-periodica.md). No sustituye a la revisión de cada historia (fase 5) ni a E11.

- Decision: 2027-01-01 – la frecuencia la decidió el responsable de producto (PQ-E11-5).

## Tareas de herramientas previstas

- **Después de E09 y antes de la historia 1.6:** bajar a pruebas de componentes en Vitest las pruebas de navegador que solo comprueban textos, estados y rechazos. El navegador se queda para la disposición, el foco, los recorridos completos y los colores forzados.
