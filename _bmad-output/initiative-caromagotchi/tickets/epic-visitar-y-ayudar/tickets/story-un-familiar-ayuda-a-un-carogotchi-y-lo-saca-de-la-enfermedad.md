---
id: 2
type: story
title: "Un familiar ayuda a un Carogotchi y lo saca de la enfermedad"
parent: epic-visitar-y-ayudar
covers: ["E06-REQ-27", "E06-REQ-28", "E06-REQ-29", "E06-REQ-30", "E06-REQ-31", "E06-REQ-32", "E06-REQ-33", "E06-REQ-34", "E06-REQ-35", "E06-REQ-36", "E06-REQ-37", "E06-REQ-38", "E06-REQ-39", "E06-REQ-40", "E06-REQ-41", "E06-REQ-42", "E06-REQ-43", "E06-REQ-44", "E06-REQ-45", "E06-REQ-46", "E06-REQ-47", "E06-REQ-48", "E06-REQ-49", "E06-REQ-50", "E06-REQ-51", "E06-REQ-52", "E06-REQ-53", "E06-REQ-54", "E06-REQ-55", "E06-REQ-56", "E06-REQ-57", "E06-REQ-58", "E06-REQ-59", "E06-REQ-60", "E06-REQ-61"]
okrs: [OKR-3]
invariants: [INV-1, INV-5, INV-7, INV-8, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md"]
after: [1, "2.6"]
refined: true
hitl: true
risk: high
---

# Un familiar ayuda a un Carogotchi y lo saca de la enfermedad

## Description

Un familiar da comida, limpia o anima a un Carogotchi ajeno y, con 3 Ayudas a un enfermo, lo cura sin que su dueño esté. Hay Límite diario, carreras resueltas y la medida de OKR-3. Una persona lo comprueba en `preview` con dos móviles de Familias distintas.

**Riesgo alto:** varias personas escriben a la vez sobre un Carogotchi ajeno y el Límite de INV-8 tiene que ser exacto.

## Requirements

- **E06-REQ-27 – Ayuda de un familiar:** WHEN `applyCare` recibe `ctx.by` `relative` con `ctx.help` `feed`, `clean` o `cheer`, el paquete `rules` deberá sumar, con tope 5760 (D-E06-93), 2880 a `food`, 4320 a `hygiene` o 2880 a `happiness` según `care.json`, sin gastar ni exigir `energy`, siendo `cheer` una acción propia del contexto `relative` que también vale para un `sick`.
- **E06-REQ-28 – Huevo o dormido:** IF la Ayuda es para un Huevo o para un Carogotchi dormido, THEN el Sistema deberá responder `state_changed` con `reason` `egg` o `asleep`, en ese orden de prioridad.
- **E06-REQ-29 – Medidor lleno:** IF la Ayuda es para un Carogotchi no `sick` con esa estadística en 5760 o más (4 segmentos o 5, D-E06-93), THEN el Sistema deberá responder `state_changed` con `reason` `not_needed` (un triste con Comida 7000 no admite «dar comida»).
- **E06-REQ-30 – A un enfermo siempre:** WHILE el Carogotchi está `sick` y despierto, el Sistema deberá aceptar cada Ayuda aunque su medidor esté lleno, subiendo la estadística como mucho hasta 5760 sin bajarla nunca (Comida 7000 queda en 7000 y cuenta, D-E06-93).
- **E06-REQ-31 – Contador de Ayudas al enfermo:** El Sistema deberá guardar en `carogotchis.sick_help_count` las Ayudas aceptadas desde que el Carogotchi está `sick`, escribiéndolo en todo guardado de `care`.
- **E06-REQ-32 – Sumar al enfermo:** WHEN se acepta una Ayuda sobre un Carogotchi `sick`, el Sistema deberá sumar 1 a su contador, venga de la misma persona o de otra, el mismo Día del Clan o en días distintos.
- **E06-REQ-33 – La tercera Ayuda cura:** WHEN el contador de un Carogotchi `sick` llega a 3 (`sickHelpsToRecover`), el Sistema deberá aplicar «Curar» en el mismo comando: subir a 2880 lo que esté por debajo, dejarlo `well` y poner el contador a 0.
- **E06-REQ-34 – Volver a empezar:** WHEN un Carogotchi sale de `sick` por cualquier vía (el «Curar» del dueño, una medicina o las Ayudas), el Sistema deberá poner `sickHelpCount` a 0, de modo que al volver a enfermar empiece de 0.
- **E06-REQ-35 – Bienestar tras la Ayuda:** WHEN se acepta una Ayuda sobre un Carogotchi no `sick`, el Sistema deberá recalcular al instante su bienestar (`sad` si queda alguna estadística baja, `well` si no).
- **E06-REQ-36 – Ruta de Ayuda:** WHEN un Miembro envía `POST /api/carogotchis/{id}/help` con `commandId`, `memberId` y `kind`, el Sistema deberá resolverlo contra el estado avanzado y responder 200 con `serverNow`, `carogotchi`, `transitions` e `interactions`.
- **E06-REQ-37 – Clase de Ayuda desconocida:** IF `kind` no es `feed`, `clean` ni `cheer` (enumerado del esquema, validado con el cuerpo antes de la sesión), THEN el Sistema deberá responder `validation_failed` sin cambiar nada.
- **E06-REQ-38 – Quién puede ayudar:** IF la Ayuda llega sin sesión, con PIN temporal o sobre un Carogotchi propio, inexistente, de un retirado o ajeno que descansa, THEN el Sistema deberá responder `unauthenticated`, `forbidden`, `forbidden`, `not_found`, `not_found` o `not_found` respectivamente. Con un `memberId` distinto del de la sesión deberá responder `forbidden`.
- **E06-REQ-39 – Solo por Interacciones:** IF un Miembro envía sobre un Carogotchi ajeno un comando que no es `carogotchi.help`, `carogotchi.gift`, el `carogotchi.date` que añadirá E07, el renombrado de administración de AD-11 ni un lote de retirada o reactivación, THEN el Sistema deberá rechazarlo sin cambiar su estado, con cualquier rol.
- **E06-REQ-40 – Límite diario de Ayuda:** IF el Miembro ya lleva 3 Ayudas aceptadas en el Día del Clan (sumando `feed`, `clean` y `cheer`) y la nueva es por lo demás válida, THEN el Sistema deberá responder 409 `daily_limit_reached` sin `details` y sin guardar nada.
- **E06-REQ-41 – Uso diario en `daily_usage`:** El Sistema deberá contar la Ayuda en `daily_usage` con `usage_type` `help` y el Día del Clan del `now` de la petición, comprobándolo en el lote con la guarda `usageBelow` de E02 con `max` 3, sin que cuente para el tope de 400 comandos de juego.
- **E06-REQ-42 – Un rechazo no gasta:** IF una Interacción se rechaza, THEN el Sistema deberá dejar sin cambios el Límite diario y la Mochila.
- **E06-REQ-43 – Orden de las negativas:** WHEN una Interacción tiene varios motivos para rechazarse, el Sistema deberá responder el primero en este orden: contenido no válido (`validation_failed`), Regalo sin unidades (`no_item`), motivo de juego (`egg`, `asleep`, `not_needed` o `not_sick`) y Límite agotado (`daily_limit_reached`).
- **E06-REQ-44 – Lote de la Ayuda:** WHEN se acepta una Ayuda, el Sistema deberá guardar en un solo lote, con las guardas `memberActive` del actor y del dueño, `versionIs` del Carogotchi y `usageBelow`, el estado con `version + 1`, el uso, las transiciones pendientes sin autor, los hechos y el recibo.
- **E06-REQ-45 (OKR-3) – Hecho de la Ayuda:** WHEN se acepta una Ayuda, el Sistema deberá registrar `interaction.help` con `payload` `{ "kind" }`, el autor y su Familia, el dueño y su Familia y el Carogotchi, sin registrar `care.performed`.
- **E06-REQ-46 – Hecho de recuperación:** WHEN las Ayudas sacan a un Carogotchi de `sick`, el Sistema deberá registrar en el mismo lote `carogotchi.recovered` con `payload` `{ "by": "help" }` y quien ayuda como autor.
- **E06-REQ-47 – Reintento y doble entrega:** WHEN llega dos veces la misma Ayuda con el mismo `commandId`, el Sistema deberá devolver la respuesta guardada en el recibo, con un solo uso gastado y un solo efecto.
- **E06-REQ-48 – Dos familiares a la vez:** WHEN dos Ayudas o una Ayuda y un cuidado del dueño concurren sobre el mismo Carogotchi, el Sistema deberá repetir el que pierde `versionIs` sobre el estado nuevo y responderle con éxito o con `state_changed`.
- **E06-REQ-49 – Retirada o descanso a la vez:** IF mientras se confirma la Ayuda se retira al dueño, se retira al que ayuda o el Carogotchi pasa a descansar, THEN el Sistema deberá responder `not_found`, `unauthenticated` o `not_found` respectivamente, sin guardar la Ayuda.
- **E06-REQ-50 (OKR-3) – OKR-3 entre Familias:** El módulo `metrics` deberá calcular con la consulta con nombre `okr3CrossFamily` (`COUNT(*)` agrupado por `actor_member_id`) las `interaction.help` e `interaction.gift` de la semana con `actor_family_id` distinta de `owner_family_id`, sin contar Emotes y sí las de un Miembro retirado a mitad de semana, para entregarlas en `GET /api/admin/metrics` como `okr3: { crossFamilyInteractions, members }`, con `members` como los Miembros activos al final de la semana.
- **E06-REQ-51 – Contramétrica de acaparamiento:** El Sistema deberá entregar en `GET /api/admin/metrics` `counters.okr3TopMember` como `{ topCount, total, alarm }`, con `alarm` verdadero solo si `total` es 5 o más y un solo Miembro genera más del 40 % de las Interacciones de `okr3CrossFamily`.
- **E06-REQ-52 – Botones de Ayuda:** La web deberá ofrecer en la Visita de una cría o adulto los botones «Dar comida», «Limpiar» y «Animar» bajo los cuadritos compartidos de «Ayudas de hoy», sin teclas de dormir, despertar ni curar.
- **E06-REQ-53 – Límite agotado:** WHILE las Ayudas de hoy están agotadas, la web deberá mantener visibles los tres botones con una luna y «Mañana», con nombre accesible como «Ayudar: dar comida, vuelve mañana» y el `toast` «Vuelve mañana» al tocarlos.
- **E06-REQ-54 – Usos para el lector de pantalla:** La web deberá nombrar cada botón de Ayuda disponible con los usos que quedan, por ejemplo «Ayudar: dar comida, quedan 2 hoy».
- **E06-REQ-55 – Resultado de ayudar:** WHEN el servidor confirma una Ayuda, la web deberá animar el efecto y mostrar en un `toast` «{nombre} ha comido», «{nombre} está más limpio», «{nombre} se anima» o, si se ha curado, «¡{nombre} ya está bien!».
- **E06-REQ-56 – Rechazos de la Ayuda:** IF una Ayuda se rechaza o no está disponible, THEN la web deberá mostrar «No tiene hambre», «Ya está limpio», «Ya está contento», «Está dormido» o «Es un huevo» según la acción y el motivo y, ante `conflict`, «Reintentar», que repite la Ayuda con el mismo `commandId`.
- **E06-REQ-57 – Otro llegó antes:** IF una Interacción de cura o de Ayuda se rechaza porque el Carogotchi que la pantalla mostraba enfermo ya está curado, THEN la web deberá volver a leerlo y mostrar «¡Ya está curado!».
- **E06-REQ-58 – Ejemplos de las reglas:** Las pruebas de `rules` deberán cubrir que un enfermo en 0/0/0/0 recibe «dar comida», «limpiar» y «animar» y queda `well` en 2880/4320/2880/2880 y que un medidor lleno solo se acepta estando `sick`.
- **E06-REQ-59 – Carreras y límite exacto:** Las pruebas de API deberán comprobar con D1 que 10 Ayudas simultáneas del mismo Miembro sobre 10 Carogotchis distintos dan exactamente 3 aceptadas y 7 `daily_limit_reached`, que sobre un mismo enfermo se aceptan 3 y cada `conflict` repetido da `daily_limit_reached` o el motivo de juego y cubrir reintento, dos familiares a la vez, la tercera Ayuda desde dos personas, el cuidado del dueño a la vez y las retiradas a la vez.
- **E06-REQ-60 – Pruebas `@ci` de la Ayuda:** La integración continua deberá ejecutar en el navegador, con la etiqueta `@ci`, el caso «un familiar de otra Familia ayuda tres veces a un enfermo y lo recupera sin que el dueño esté conectado» y, en las pruebas de API, los casos «con el Límite agotado la API responde `daily_limit_reached` y nada cambia» y «ayudar al Carogotchi propio o al de un retirado se rechaza».
- **E06-REQ-61 – Dos móviles de Familias distintas:** WHEN la historia está desplegada en `preview`, una persona deberá comprobar con dos móviles de Familias distintas que uno ayuda al Carogotchi del otro, que los cuadritos bajan y que el dueño ve el estado nuevo al abrir Casa.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-5` (Sin muerte permanente), `INV-7` (Cada uno cuida lo suyo), `INV-8` (Interacciones con límite), `INV-10` (Estado compartido único)
- Must not change: El cuidado del dueño de E02 y sus Objetos de E04, salvo poner `sickHelpCount` a 0 al curar.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E06-REQ-27, 30, 33, 58 | Enfermo 0/0/0/0 despierto: «dar comida», «limpiar», «animar»; enfermo con Comida 7000 | 2880, 4320 y 2880, curado en 2880/4320/2880/2880 y `well`; Comida se queda en 7000, con contador 1 (D-E06-93) | Pruebas de `rules` |
| E06-REQ-28, 29, 35, 37, 42 | Ayuda a un Huevo, a un dormido, a un triste con Comida 7000 y con `kind` `play` | `egg`, `asleep`, `not_needed` y `validation_failed`, sin gastar Límite (`play` se rechaza antes de la sesión) | Pruebas de API |
| E06-REQ-31, 32, 34 | Ayudas de dos personas en días distintos; curar el dueño y volver a enfermar | El contador suma 1, 2 y cura con 3; tras curar vuelve a 0 | Pruebas de API y de migraciones |
| E06-REQ-36, 38, 39 | Ayuda válida, sin sesión, propia, a un retirado, a uno que descansa y todos los comandos con otro Miembro | 200 con la vista nueva; `unauthenticated`, `forbidden` o `not_found`; ninguna ruta fuera de la lista cerrada cambia el ajeno | Pruebas de API |
| E06-REQ-40, 41, 47, 59, 43 | 10 Ayudas simultáneas sobre 10 Carogotchis y sobre un mismo enfermo, una Ayuda que no encaja y otra válida con el Límite agotado, un `commandId` repetido y 400 comandos de juego ya gastados | Exactamente 3 aceptadas y 7 `daily_limit_reached` (sobre uno, `conflict` que al repetirse da `daily_limit_reached` o `not_needed`), el motivo de juego antes que el Límite, un solo uso por `commandId` y el tope de 400 no bloquea la Ayuda | Pruebas de API con el `Store` que intercala |
| E06-REQ-44, 45, 46, 48, 49 | Dos familiares a la vez, tercera Ayuda desde dos personas y retirada o descanso a la vez | Un solo lote con `interaction.help` y sin `care.performed`, una sola cura `by: help`, repetición o `not_found` y `unauthenticated` | Pruebas de API y consulta a D1 |
| E06-REQ-50, 51 | Semana con Ayudas entre Familias, dentro de la misma, 50 % de un solo Miembro con `total` 4 y con `total` 6 y un Miembro retirado a mitad de semana | Solo cuentan las de Familias distintas, `members` son los activos al final, las del retirado cuentan y `alarm` es falso con 4 y verdadero con 6 | Pruebas de API |
| E06-REQ-52, 53, 54, 55, 56, 57 | Visita con usos, agotada y con otro que cura antes | Botones, «Mañana», nombres accesibles, `toast` de cada resultado y motivo y «¡Ya está curado!» | Playwright (`e2e/specs/visit.spec.ts`) |
| E06-REQ-60, 61 | El caso `@ci` del rescate, los dos casos de la API y dos móviles de Familias distintas en `preview` | Los tres casos pasan en la integración continua y el dueño ve el estado nuevo al abrir Casa | CI y una persona |

Verify: En local, un familiar de otra Familia ayuda tres veces a un enfermo en 0/0/0/0 sin sesión del dueño, el Carogotchi queda `well` en 2880/4320/2880/2880 y la cuarta Ayuda responde `daily_limit_reached`.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/epic-visitar-y-ayudar.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-3 a AD-6, AD-8, AD-9, AD-11, AD-20 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md (AD-90 a AD-99)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/contract.yaml
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (AD-41 y AD-42)

## Notes

- El paso 0 separa el uso del día y el autor de los hechos en `care/command-parts.ts` y `care/transition-facts.ts` (D-E06-19).
- Orden de construcción: segunda historia; bloquea a la 6.3. Espera además a la 2.6 de E02 (`metrics`). E08 puede empezar tras ella si se acepta que Regalos y Emotes lleguen después.
- No va en paralelo con otra historia de E06.
- Choca en `packages/rules/src/care.ts` (`ctx`, `CareState`), `packages/content/src/care.json`, `packages/contracts/src/carogotchi.ts`, `features/care`, `features/metrics`, `policy.ts` y la tabla de rutas.
- Pasos de persona: probar en `preview` con dos móviles de Familias distintas y un Carogotchi enfermo, después de fusionar. Tarda en enfermar unas 40 horas desde que nace, sin ningún push mientras tanto (D-E06-45). En la misma prueba se mira si se echa en falta saber cuántas Ayudas quedan para curarlo (D-E06-36).
- Comprobación adicional (riesgo alto): revisar las carreras 1, 2, 3, 5, 6, 7, 8, 9, 12, 14 y 18 del arch-epic antes de fusionar.
- Decisiones de la construcción: D-E06-53 a D-E06-69, D-E06-93, D-E06-94 y D-E06-96, en la épica.
