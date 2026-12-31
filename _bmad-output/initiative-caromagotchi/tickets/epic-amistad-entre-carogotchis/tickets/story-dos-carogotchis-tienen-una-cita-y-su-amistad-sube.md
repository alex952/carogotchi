---
id: 1
type: story
title: "Dos Carogotchis tienen una Cita y su Amistad sube"
parent: epic-amistad-entre-carogotchis
covers: ["E07-REQ-01", "E07-REQ-02", "E07-REQ-03", "E07-REQ-04", "E07-REQ-05", "E07-REQ-06", "E07-REQ-07", "E07-REQ-08", "E07-REQ-09", "E07-REQ-10", "E07-REQ-11", "E07-REQ-12", "E07-REQ-13", "E07-REQ-14", "E07-REQ-15", "E07-REQ-16", "E07-REQ-17", "E07-REQ-18", "E07-REQ-19", "E07-REQ-20", "E07-REQ-21", "E07-REQ-22", "E07-REQ-23", "E07-REQ-24", "E07-REQ-25", "E07-REQ-26", "E07-REQ-27", "E07-REQ-28", "E07-REQ-29", "E07-REQ-30", "E07-REQ-31", "E07-REQ-32", "E07-REQ-33", "E07-REQ-34", "E07-REQ-57"]
okrs: [OKR-3]
invariants: [INV-1, INV-4, INV-7, INV-8, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md", "_bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md"]
after: ["6.3", "5.1"]
refined: true
hitl: true
risk: high
---

# Dos Carogotchis tienen una Cita y su Amistad sube

## Description

Un Miembro que visita un Carogotchi ajeno elige uno suyo, tienen una Cita al día, los dos ganan Alegría y la Amistad de la pareja sube en corazones, también contada en OKR-3. Una persona lo comprueba en `preview` con dos móviles de Familias distintas.

**Riesgo alto:** es un lote sobre dos Carogotchis de dos Miembros y la Amistad, con carreras entre los dos dueños.

## Requirements

- **E07-REQ-01 – Contenido de la Amistad:** El paquete `content` deberá declarar en `friendship.json` `{ "pointsWell": 2, "pointsUnwell": 1, "pointsPerLevel": 4, "maxLevel": 5, "firstEggAt": 20, "eggEvery": 30, "dateHappiness": 1440 }` y en `limits.json` el límite diario `"date": 1`, validados contra sus esquemas.
- **E07-REQ-02 – Puntos de la Cita:** WHEN el paquete `rules` recibe en `datePoints` el bienestar del visitado, el Sistema deberá devolver 2 si es `well` y 1 si es `sad` o `sick`.
- **E07-REQ-03 – Nivel de Amistad:** El paquete `rules` deberá calcular `levelOf(points)` como `min(5, floor(points / 4))`, de modo que 0, 3, 4, 19, 20 y 57 den 0, 0, 1, 4, 5 y 5.
- **E07-REQ-04 – Hitos alcanzados:** El paquete `rules` deberá calcular `milestonesReached(points)` como 0 si `points` es menor que 20 y como `1 + floor((points − 20) / 30)` en otro caso, de modo que 19, 20, 21, 49, 50, 79 y 80 den 0, 1, 1, 1, 2, 2 y 3.
- **E07-REQ-05 – Siguiente huevo:** El paquete `rules` deberá calcular `nextEggAt(points)` como 20 si `points` es menor que 20 y como `20 + 30 × milestonesReached(points)` en otro caso, de modo que 0, 20 y 50 den 20, 50 y 80.
- **E07-REQ-06 – Efecto de la Cita:** WHEN se aplica `applyDate` sobre los dos Carogotchis avanzados hasta `now`, el Sistema deberá calcular los puntos con el bienestar del visitado en ese momento y, después, sumar 1440 a la Alegría de ambos, con tope 5760 en los dos (D-E07-12: por encima de 5760 no sube ni baja y la Cita se acepta igual), y recalcular su bienestar como en cualquier cuidado (puede sacar de `sad`, nunca de `sick`), sin contarlo como Ayuda a un enfermo.
- **E07-REQ-07 – Pruebas de las reglas de la Cita:** Las pruebas de `rules` deberán cubrir `datePoints`, `levelOf`, `milestonesReached`, `nextEggAt` y `applyDate` con los ejemplos de estos requisitos.
- **E07-REQ-08 – Tabla de Amistades:** La integración continua deberá crear con la migración `0013_friendships.sql` la tabla `STRICT` `friendships` con `carogotchi_a_id`, `carogotchi_b_id`, `cross_family`, `points`, `level`, `milestones_granted`, `created_at`, `last_date_at` y `version`, con `CHECK (carogotchi_a_id < carogotchi_b_id)`, clave única de la pareja y el índice `friendships_b`.
- **E07-REQ-09 – Una fila por pareja:** WHEN dos Carogotchis tienen su primera Cita, el Sistema deberá crear una sola fila de Amistad con los dos ids en orden ascendente y `cross_family` fijado según las Familias de los dos dueños en ese momento.
- **E07-REQ-10 – Ruta de la Cita:** WHEN un Miembro envía `POST /api/carogotchis/{id}/date` con `commandId`, `memberId` (el perfil que enseña la pantalla, D-E06-12) y `withCarogotchiId`, el Sistema deberá resolverla al momento contra el estado actual de los dos y responder 200 `{ serverNow, carogotchi, own, friendship: { level, points, crossFamily, nextEggAt, leveledUp }, granted, interactions }`, con `own` con sus `actions` y `nextEggAt` a `null` en la misma Familia.
- **E07-REQ-11 – Quién puede tener una Cita:** IF la petición de Cita llega sin sesión, con PIN temporal, sobre un Carogotchi propio, con un `memberId` que no es el de la sesión o con un `withCarogotchiId` visible de otro Miembro, THEN el Sistema deberá responder `unauthenticated`, `forbidden`, `forbidden`, `forbidden` o `forbidden` respectivamente sin cambiar nada, con cualquier rol.
- **E07-REQ-12 – Visitado que no se ve:** IF el Carogotchi visitado no existe, es de un Miembro retirado o descansa, THEN el Sistema deberá responder `not_found`, también a los administradores.
- **E07-REQ-13 – Carogotchi elegido no válido:** IF `withCarogotchiId` falta, no es un id válido, no corresponde a ningún Carogotchi o es de otro Miembro retirado o que descansa, THEN el Sistema deberá responder `validation_failed` con `details.fields: ["withCarogotchiId"]`.
- **E07-REQ-14 – Carogotchi propio no disponible:** IF el Carogotchi elegido descansa, es un Huevo, está dormido o está enfermo, THEN el Sistema deberá responder `state_changed` con `reason` `own_unavailable` sin cambiar nada.
- **E07-REQ-15 – Visitado no disponible:** IF el Carogotchi visitado es un Huevo o está dormido, THEN el Sistema deberá responder `state_changed` con `reason` `egg` o `asleep` respectivamente sin cambiar nada.
- **E07-REQ-16 – Límite de Citas:** IF una Cita sin otro motivo de rechazo llega cuando el Miembro ya ha tenido 1 Cita en el Día del Clan, THEN el Sistema deberá responder `daily_limit_reached` sin guardar nada, como última comprobación (después del contenido no válido, `forbidden`, `own_unavailable`, `egg` y `asleep`), contando las Citas en `daily_usage` con `usage_type` `date`, fuera del tope de 400 comandos de juego.
- **E07-REQ-17 – Lote de la Cita:** WHEN se acepta una Cita, el Sistema deberá guardar en un solo lote, con las guardas `memberActive` de los dos dueños, `versionIs` de los dos Carogotchis, `usageBelow` (`date`, 1) y `versionIs` de la Amistad si ya existe, los dos estados con `version + 1`, la Amistad con sus puntos, nivel y `last_date_at`, el uso, las transiciones pendientes de ambos, los hechos y el recibo.
- **E07-REQ-18 (OKR-3) – Hecho de la Cita:** WHEN se acepta una Cita, el Sistema deberá registrar `interaction.date`, y ningún `visit.made`, con el autor y su Familia, `carogotchi_id` del visitado, `other_carogotchi_id` del propio, el dueño del visitado y su Familia y `payload` `{ "points", "level" }`.
- **E07-REQ-19 – Hecho de subida de corazón:** WHEN una Cita sube el nivel de la Amistad, el Sistema deberá registrar en el mismo lote `friendship.level_up` con las mismas columnas que `interaction.date` y `payload` `{ "level" }`.
- **E07-REQ-20 (OKR-3) – La Cita cuenta en OKR-3:** WHEN se calcula `okr3CrossFamily`, el módulo `metrics` deberá sumar cada `interaction.date` con `actor_family_id` distinta de `owner_family_id`.
- **E07-REQ-21 – Reintento de la Cita:** WHEN llega dos veces la misma Cita con el mismo `commandId`, el Sistema deberá devolver la respuesta guardada en el recibo, con un solo uso gastado y un solo efecto.
- **E07-REQ-22 – Cambios a la vez:** IF mientras se confirma una Cita cambia uno de los dos Carogotchis o se retira a uno de los dueños, THEN el Sistema deberá repetirla sobre el estado nuevo y responder según ese estado (`own_unavailable` si el propio descansa o se duerme, `not_found` si retiran al dueño del visitado y `unauthenticated` si retiran al actor).
- **E07-REQ-23 – Primera Cita desde los dos lados:** IF los dos dueños envían a la vez la primera Cita de la pareja, THEN el Sistema deberá repetir la que choca con la clave única de la pareja y actualizar la fila ya creada.
- **E07-REQ-24 – Amistad en la Visita:** WHEN un Miembro pide `GET /api/carogotchis/{id}` de otro, el Sistema deberá añadir a la respuesta `interactions.date: { used, max }`, `crossFamily` y `friendships: [{ myCarogotchiId, level, points, nextEggAt }]` con una entrada por cada Carogotchi propio en casa que no sea Huevo (lista vacía y sin consultar Amistades si no hay ninguno), con nivel 0 si aún no hay fila y sin guardar nada.
- **E07-REQ-25 – Tarjeta de Amistad:** La web deberá mostrar en la Visita, debajo de la fila de «Regalo», «Cita» y «Emote» (D-E07-13), la tarjeta «Amistad» con 5 corazones `blush` (los llenos con relleno y los vacíos solo con contorno) con la mejor Amistad entre el visitado y mis Carogotchis.
- **E07-REQ-26 – Botón Cita:** La web deberá mostrar en la Visita el botón «Cita» con su cuadrito de límite y, con el límite agotado, mantenerlo visible con una luna y «Mañana», dentro de «una Interacción cada vez» y con un solo «Reintentar» para los seis botones, que repite el `commandId` (D-E07-15).
- **E07-REQ-27 – Quién va a la cita:** WHEN el Miembro toca «Cita», la web deberá abrir el `sheet` «¿Quién va a la cita?» con sus Carogotchis de casa, los corazones de cada uno con el visitado y desactivados con su motivo («Es un huevo», «Está dormido» o «Está malito») los no disponibles.
- **E07-REQ-28 – Confirmar la Cita:** WHEN el Miembro elige un Carogotchi en el `sheet`, la web deberá preguntar «¿{mío} queda con {visitado}?» con los botones «¡A la cita!» y «No».
- **E07-REQ-29 – Escena de Cita:** WHEN el servidor confirma la Cita, la web deberá mostrar a pantalla completa la escena «¡Cita!» con los dos Carogotchis `happy`, los corazones subiendo uno a uno (con movimiento reducido, imagen fija y el número de corazones), el texto «{mío} y {visitado} son más amigos», «¡Ya tienen {n} corazones!» («¡Ya tienen 1 corazón!» con uno) si `leveledUp` es verdadero y el botón «¡Vale!», que no admite toques ni teclas durante los primeros 400 ms (D-E07-14), sin decir nada de la Alegría (D-E07-16).
- **E07-REQ-30 – Rechazos de la Cita:** IF la Cita se rechaza con `asleep`, `egg`, `daily_limit_reached` u `own_unavailable`, THEN la web deberá mostrar «Está dormido», «Es un huevo», «Vuelve mañana» o «Elige otro» respectivamente; «Elige otro» también si la rechaza con `validation_failed` porque el propio ya no existe o descansa, y, en los dos casos, sin ningún otro Carogotchi propio que pueda ir, solo el motivo (D-E07-32).
- **E07-REQ-31 – Lector de pantalla:** La web deberá exponer al lector de pantalla la tarjeta como «Amistad, 2 de 5» y el botón como «Cita, queda 1 hoy» con las cifras de cada momento, usando los iconos de 16×16 `heart-full`, `heart-empty` y `date` como adorno.
- **E07-REQ-32 – Pruebas de API de la Cita:** Las pruebas de API deberán cubrir en `apps/api/test/friendship/` la política (propio, retirado, que descansa y `withCarogotchiId` ajeno), el límite exacto, la primera Cita simultánea con el `Store` que intercala y, en `apps/api/test/metrics/`, la suma en `okr3` de la Cita entre Familias, y añadir la ruta a la prueba que recorre todas las rutas y a la lista blanca de INV-7 de E06.
- **E07-REQ-33 – Pruebas `@ci` de la Cita:** La integración continua deberá ejecutar en `e2e/specs/friendship.spec.ts` con la etiqueta `@ci` «la segunda Cita del día responde `daily_limit_reached`» y «una Cita con el Carogotchi de otro como propio se rechaza».
- **E07-REQ-34 – Cita en dos móviles:** Una persona deberá comprobar en `preview`, con dos móviles de Familias distintas, que una Cita sube los corazones y que el otro dueño la ve en su Visita.
- **E07-REQ-57 – La Cita en «Mientras no estabas»:** WHEN la historia 8.2 de E08 ya está construida, la web deberá reproducir en «Mientras no estabas» la escena de Cita de E07 en lugar de la imagen fija y usar el icono de Cita en las entradas del Muro.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-4` (Sin texto libre entre Miembros), `INV-7` (Cada uno cuida lo suyo), `INV-8` (Interacciones con límite), `INV-10` (Estado compartido único)
- Must not change: La Ayuda, el Regalo, el Emote y sus límites de E06; las reglas de cuidado de E02 salvo `applyDate`. No concede huevos (historia 7.2).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-01 a 05 | Contenido; `datePoints` con `well`, `sad` y `sick`; puntos 0, 3, 4, 19, 20, 49, 50 y 80 | 2, 1 y 1; niveles 0, 0, 1, 4 y 5; hitos 0, 1, 1, 2 y 3; `nextEggAt` 20, 50 y 80; límite `date` 1 | Pruebas de `rules` y de contenido |
| E07-REQ-06, 07 | Cita con el visitado `sad` por Alegría baja, otro `sick`, otro con Alegría 5000 y otro con 6500; el propio con 6500 | Sale de `sad`; el enfermo sigue `sick`; visitados en 5760 y en 6500; el propio, en 6500 | Pruebas de `rules` |
| E07-REQ-08, 09, 10, 17 | Primera Cita de una pareja con el visitado bien | Una fila con `a < b`, 2 puntos, nivel 0, `version + 1` en los dos Carogotchis, uso 1 y recibo; 200 con `own.actions` y `granted` vacío | Pruebas de API y consulta a D1 |
| E07-REQ-11 a 15 | Sin sesión, PIN temporal, propio como visitado, `withCarogotchiId` ajeno visible, inventado u oculto, visitado que descansa, propio enfermo y visitado dormido | `unauthenticated`, `forbidden`, `forbidden`, `forbidden`, `validation_failed`, `not_found`, `own_unavailable` y `asleep`, sin cambios | Pruebas de API |
| E07-REQ-16, 21 | Segunda Cita del día, la misma con el propio enfermo y la misma Cita dos veces con su `commandId` | `daily_limit_reached`; `own_unavailable`; respuesta guardada con un solo uso | Pruebas de API con `TestClock` |
| E07-REQ-18, 19, 20 | Cita entre Familias que pasa de 3 a 5 puntos con el visitado bien | `interaction.date` con `{ "points": 2, "level": 1 }`, `friendship.level_up` con `{ "level": 1 }` y `okr3` + 1 | Pruebas de API |
| E07-REQ-22, 23, 24, 32 | Primera Cita desde los dos lados a la vez, retirada o descanso simultáneos, lectura de la Visita, recorrido de rutas e INV-7 | Una sola fila actualizada dos veces; `not_found`, `unauthenticated` u `own_unavailable`; `friendships` con nivel 0 sin fila; la Cita en la lista blanca | Pruebas de API con el `Store` que intercala |
| E07-REQ-25 a 31 | Visita, `sheet`, diálogo, escena con y sin movimiento reducido, rechazos y lector de pantalla | Textos exactos de cada requisito; «Amistad, 2 de 5» y «Cita, queda 1 hoy» | Playwright y revisión en móvil |
| E07-REQ-33, 34 | Subconjunto `@ci` y dos móviles en `preview` | `daily_limit_reached` y rechazo en verde; los corazones se ven en los dos móviles | CI y persona |
| E07-REQ-57 | Con la 8.2 ya construida, una Cita recibida por un dueño ausente | «Mientras no estabas» reproduce la escena de Cita y la entrada del Muro lleva el icono de Cita | Playwright y revisión en móvil |

Verify: En `preview`, con dos móviles de Familias distintas, un Miembro toca «Cita», elige su Carogotchi, ve la escena «¡Cita!», la tarjeta «Amistad» refleja los puntos en los dos móviles y una segunda Cita ese día responde `daily_limit_reached`.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/epic-amistad-entre-carogotchis.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-4 – Un solo camino para cambiar el estado», «AD-5 – Lote atómico con guardas de versión», «AD-6 – Comandos idempotentes y límites dentro del lote», «AD-7 – Concesiones y Amistad con clave única», «AD-8 – Actividad como registro que solo crece»; AD-18, AD-20, AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md (AD-100 a AD-106)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/contract.yaml
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (AD-40 a AD-49)

## Notes

- Orden de construcción: primera historia de E07, tras la 6.3 (Interacciones completas) y la 5.1 (varios Carogotchis).
- Puede ir a la vez que E08. El paso 0 añade la carpeta `friendship` a `apps/api/vitest.config.ts` y fija `friendship.ts`, la migración, `interactions.ts`, `clan-view.ts`, `activity.ts`, la ruta con su `action` y `versionIs` de `friendships`.
- Choca en `features/social`, `features/visit`, `packages/contracts/src/interactions.ts`, `features/metrics`, `limits.json`, `policy.ts`, la tabla de rutas y `store`. La migración se construyó como `0013_friendships.sql`.
- E07 y E08 van en cualquier orden. Si la 8.2 ya está construida, esta historia sustituye su imagen fija por la escena de Cita (E07-REQ-57; `apps/web/src/features/wall/` y la pantalla de resumen de E08); si no, la conexión la hace quien se construya segundo.
- El paso 0 está en `apps/api/test/CONTRACTS-7.1.md`, con las reglas R133 a R194 y las cinco decisiones D-E07-12 a D-E07-16; al unir las pistas se añadieron R195 a R202 (D-E07-17 a D-E07-20).
- Paso de persona: probar la Cita con dos móviles de Familias distintas en `preview`.
