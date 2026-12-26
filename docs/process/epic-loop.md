# Loop por épica

Cada épica de Caromagotchi (E01–E10) pasa por el mismo ciclo de seis fases. Una épica no empieza hasta que las épicas de las que depende están cerradas, y no se cierra hasta que su fase 6 termina. El plan de producto vive en `_bmad-output/initiative-caromagotchi/`; este documento solo describe cómo se construye cada épica.

## Resumen

| Fase | Objetivo | Quién (BMad) | Modelo | Sale cuando |
|---|---|---|---|---|
| 1. Clarificación de arquitectura | Cerrar lo que la épica deja abierto antes de escribir código | Sofia (inception), Winston (`arch-epic`), Sally (`ux-epic`), John (`prd-epic`) | Opus para arquitectura, Sonnet para el resto | Épica `refined: true`, contratos escritos, preguntas abiertas respondidas por el product owner |
| 2. Análisis de dependencias | Convertir la épica en un grafo de historias y en oleadas paralelas | Sofia | Sonnet, verificación con Haiku | Grafo sin ciclos, cada requisito cubierto, oleadas y propiedad de archivos definidas |
| 3. Implementación y tests en paralelo | Construir cada oleada con dos pistas independientes por historia | Amelia (`ORCHESTRATE`) | Sonnet; Opus en zonas de riesgo | Tests de la historia en verde, lint y tipos limpios, oleada integrada |
| 4. QA en navegador | Probar la épica entera como la usaría la familia | Amelia (`TEST`), Sally (`ux-audit`) | Sonnet, evidencia con Haiku | Suite Playwright en verde y recorrido exploratorio sin hallazgos bloqueantes |
| 5. Simplificación, reuso y bugfixing | Limpiar el código y arreglar lo que QA encontró | `bmad-code-review`, `/simplify`, Amelia (`DEBUG`, `SIMPLIFY`) | Opus para la revisión de riesgo, Sonnet para los arreglos | Sin hallazgos abiertos de severidad alta o media, fase 4 repetida en verde |
| 6. Cierre | Dejar constancia y aprender | Revisión de fidelidad, `bmad-retrospective`, Sofia | Modelo principal | Aprobación humana, épica cerrada, un commit lógico |

Las fases 4 y 5 forman un bucle interior: cada arreglo de la fase 5 vuelve a pasar por la suite de la fase 4. El bucle se corta tras dos intentos fallidos sobre la misma causa raíz y el problema sube al product owner.

## Fase 1 – Clarificación de arquitectura

**Entrada.** Épica `refined: false` con sus dependencias cerradas.

1. Sofia abre la Epic Inception y lista las preguntas abiertas que el PRD asignó a la épica (por ejemplo OQ-5 para E02 u OQ-9 para E07).
2. El product owner responde las preguntas de producto. Ningún agente las decide por él.
3. Winston escribe un `arch-epic` cuando la épica toca contratos compartidos, migraciones, autenticación, concurrencia o límites diarios. Detalla tablas, cargas de la API y flujos de estado, y registra los contratos en `contract.yaml`.
4. Sally escribe un `ux-epic` cuando la épica añade pantallas o flujos que `EXPERIENCE.md` no cubre.
5. Sofia fija los requisitos EARS de la épica (`E0X-REQ-xx`), los invariantes que le aplican y su «Done when».

**Salida.** Épica `refined: true`. Si la clarificación contradice el PRD, el sistema UX o la arquitectura base, se para y se replanifica con Sofia (`REPLAN`) en lugar de adaptar el documento en silencio.

## Fase 2 – Análisis de dependencias entre tareas

1. Sofia parte la épica en pocas historias gruesas, cada una un recorrido de usuario de extremo a extremo, y registra sus dependencias en `tickets.toml`.
2. Se identifica la **historia de contrato**: la que crea los tipos, esquemas y migraciones que el resto consume. Va sola en la primera oleada.
3. Las demás historias se agrupan en **oleadas**: dos historias comparten oleada solo si no dependen entre sí y no escriben los mismos archivos. Cada historia declara las carpetas que posee.
4. Un agente de verificación comprueba con evidencia: el grafo no tiene ciclos, cada `E0X-REQ-xx` está cubierto por al menos una historia y `tickets.py status` no informa de errores.

**Salida.** Lista de oleadas con sus historias, propiedad de archivos y las historias marcadas como de riesgo alto (autenticación, permisos, concurrencia, migraciones, estado compartido).

## Fase 3 – Implementación y tests en paralelo

Cada oleada se ejecuta con `ORCHESTRATE`; cada historia trabaja en su propio worktree y un integrador une la oleada al terminar.

Dentro de cada historia corren dos pistas a la vez, ambas a partir de la historia refinada y de `packages/contracts`:

- **Pista de tests.** Un agente escribe los tests de aceptación desde las cláusulas EARS, sin ver la implementación: Vitest para `packages/rules` y para la API contra D1 local, y las especificaciones Playwright del recorrido.
- **Pista de implementación.** Otro agente construye la historia. Las historias de riesgo alto van a Opus; el resto a Sonnet.

Al converger, los tests se ejecutan contra la implementación. Si un test falla se decide con la historia en la mano cuál de los dos se equivoca; nunca se relaja un test solo para que pase. Lint y comprobación de tipos se ejecutan como evidencia antes de integrar.

**Salida.** Todas las oleadas integradas, suite unitaria y de integración en verde, un archivo de resultado por historia con su prueba de criterios de aceptación.

## Fase 4 – QA en navegador

Se prueba la épica integrada contra la aplicación local (Worker y D1 locales con datos sembrados).

1. **Suite automatizada.** Playwright ejecuta los recorridos de la épica y la regresión de las épicas anteriores en vista móvil (360 px) y de escritorio. La suite corre también en CI.
2. **Recorrido exploratorio.** Un agente conduce un navegador real, sigue los recorridos UJ del PRD como lo haría un niño o un adulto de la familia, y compara cada pantalla con los mockups y con `DESIGN.md`: estados vacíos y de error, límites diarios, sesión en dispositivo compartido, teclado y movimiento reducido.
3. **Auditoría UX.** En épicas con interfaz, Sally hace un `ux-audit` contra `DESIGN.md` y `EXPERIENCE.md`.
4. Cada fallo se registra como defecto con pasos de reproducción y captura. Lo que no se pudo probar se anota como `NOT VERIFIED`, nunca como aprobado.

**Salida.** Suite en verde y lista de defectos clasificada por severidad.

## Fase 5 – Simplificación, reuso de código y bugfixing

1. **Revisión de código.** `bmad-code-review` sobre el diff completo de la épica; profundidad alta en las zonas de riesgo.
2. **Simplificación y reuso.** `/simplify` sobre el diff: lógica duplicada que debe vivir en `packages/rules` o `packages/contracts`, abstracciones que sobran, código muerto. Las mejoras fuera del alcance de la épica se anotan, no se aplican.
3. **Bugfixing.** Cada defecto de la fase 4 y cada hallazgo verificado de la revisión se arregla con `DEBUG`: primero se reproduce, después se arregla y se añade un test que lo cubra.
4. Tras los cambios se repite la suite de la fase 4.

**Salida.** Sin hallazgos abiertos de severidad alta o media y fase 4 en verde. Lo aplazado queda apuntado con su motivo.

## Fase 6 – Cierre

1. Revisión de fidelidad: el diff final cumple la épica refinada y los contratos, sin alcance añadido.
2. Comprobación de deriva documental: PRD, sistema UX, arquitectura y `AGENTS.md` siguen siendo ciertos; lo que haya quedado desfasado se corrige.
3. `bmad-retrospective` registra el veredicto de la épica y propone mejoras a las comprobaciones y guías del repo.
4. El product owner prueba la épica y la aprueba.
5. Sofia cierra la épica y se elige la siguiente según el mapa de dependencias.

## Épicas en paralelo

El mapa del PRD permite solapar épicas una vez cerrada E02: E03, E04 y E05 no dependen entre sí. Se ejecutan como máximo dos o tres a la vez, cada una en su worktree y con su propio loop, para que la revisión humana siga el ritmo.

## Puertas humanas

El product owner interviene en tres puntos de cada épica: responde las preguntas de producto en la fase 1, decide cuando el bucle 4–5 se corta sin converger y aprueba el cierre en la fase 6.
