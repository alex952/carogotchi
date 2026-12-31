---
id: 2
type: story
title: "La Amistad entre familias distintas concede huevos de amistad"
parent: epic-amistad-entre-carogotchis
covers: ["E07-REQ-35", "E07-REQ-36", "E07-REQ-37", "E07-REQ-38", "E07-REQ-39", "E07-REQ-40", "E07-REQ-41", "E07-REQ-42", "E07-REQ-43", "E07-REQ-44", "E07-REQ-45", "E07-REQ-46", "E07-REQ-47", "E07-REQ-48", "E07-REQ-49", "E07-REQ-50", "E07-REQ-51", "E07-REQ-52", "E07-REQ-53", "E07-REQ-54", "E07-REQ-55", "E07-REQ-56"]
okrs: [OKR-4]
invariants: [INV-1, INV-3, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md", "_bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md"]
after: [1, "5.3"]
refined: true
hitl: true
risk: high
---

# La Amistad entre familias distintas concede huevos de amistad

## Description

Cuando la Amistad de una pareja de Familias distintas llega a 20 puntos, y después cada 30, cada dueño recibe un huevo de amistad de una Especie que todavía no tiene, que trae a casa cuando quiere. Una persona, el responsable de producto, revisa el ritmo con datos reales en las semanas 2 y 4 (R-E07-01).

**Riesgo alto:** una concesión doble o perdida no se puede deshacer y el ritmo de los huevos es la apuesta menos segura del producto (R-E07-01).

## Requirements

- **E07-REQ-35 – Cuándo hay huevos:** WHEN una Cita deja `milestonesReached` de los puntos nuevos por encima de `milestones_granted` en una pareja con `cross_family` 1, el Sistema deberá conceder en el mismo lote de la Cita los huevos del hito `milestones_granted + 1`, uno solo por Cita, de modo que los hitos atrasados se recuperan de uno en uno.
- **E07-REQ-36 – Dos concesiones pendientes:** WHEN se concede un hito, el Sistema deberá insertar en `grants` dos concesiones `egg` `pending` con las claves `friendship:{friendshipId}:{milestone}:{memberId}`, una por dueño, y sumar 1 a `milestones_granted`.
- **E07-REQ-37 – Misma Familia sin huevo:** WHILE una Amistad tiene `cross_family` 0, el Sistema deberá subir puntos y nivel sin conceder ningún huevo.
- **E07-REQ-38 – Puntos y huevos no se pierden:** El Sistema deberá conservar los puntos y los huevos ya concedidos de cada pareja, sin plazos y sin retirarlos aunque cambien los números de `friendship.json`.
- **E07-REQ-39 – Especie que no se tiene:** WHEN se concede un huevo de amistad, el Sistema deberá sortear su Especie para cada dueño entre las Especies de amistad no retiradas que ese dueño no tiene en ninguna forma (ni un Carogotchi nacido, ni un Huevo sin nacer, ni una concesión `pending`) y, si las tiene todas, entre todas.
- **E07-REQ-40 – Orden de las semillas:** WHEN una Cita sortea los dos huevos, el Sistema deberá usar dos semillas sucesivas de la petición, la primera para el huevo del actor y la segunda para el del otro dueño, avanzando la semilla con cada sorteo de la petición en el orden fijo Objeto del día de cuidado, Objeto del día de juego, Objeto de hito y huevo.
- **E07-REQ-41 – Casa llena no bloquea:** IF uno de los dos dueños ya tiene 3 Carogotchis en casa, THEN el Sistema deberá aceptar la Cita y dejar su huevo `pending`, sin comprobar el tope de casa.
- **E07-REQ-42 – Traer el huevo a casa:** WHEN un dueño llama a `POST /api/eggs/{id}/claim` con el `grantId` de su huevo de amistad, el Sistema deberá entregarlo como los de E05, listado hasta entonces en sus Huevos pendientes sin caducar y con `reason` `friendship`, que en «Huevos esperando» se lee «Por una amistad» (D-E07-21).
- **E07-REQ-43 – Huevo en la respuesta:** WHEN una Cita concede huevos, el Sistema deberá devolver en `granted` solo el del actor como `{ kind: "egg", grantId, speciesId, reason: "friendship" }`.
- **E07-REQ-44 (OKR-4) – Hecho del huevo de amistad:** WHEN se concede un huevo de amistad, el Sistema deberá registrar por cada dueño `egg.granted` con `origin` `friendship`, dueño quien lo recibe, autor el otro dueño, las dos Familias y `payload` `{ "speciesId", "reason": "friendship", "friendshipId", "milestone", "ownCarogotchiId", "otherCarogotchiId" }`, con `ownCarogotchiId` el Carogotchi de quien lo recibe y `otherCarogotchiId` el de su amigo.
- **E07-REQ-45 (OKR-4) – Eclosión de amistad medida:** WHEN nace un Carogotchi de un huevo de amistad, el Sistema deberá registrar `carogotchi.hatched` con `origin` `friendship`, que `okr4FriendshipEggs` cuenta en `okr4.friendshipEggsHatched`.
- **E07-REQ-46 – Contramétrica de parejas:** WHEN se llama a `GET /api/admin/metrics`, el Sistema deberá entregar `counters.okr4TopFamilyPair` como `{ topCount, total, alarm }` sobre los `egg.granted` de `origin` `friendship` agrupados por el par no ordenado `actor_family_id` y `owner_family_id`, con `alarm` verdadero solo si `total` es 6 o más y una pareja de Familias supera la mitad.
- **E07-REQ-47 – Hito cruzado a la vez:** IF los dos dueños quedan a la vez y cruzan el mismo hito, THEN el Sistema deberá repetir la Cita que pierde `versionIs` de la Amistad, que ve `milestones_granted` ya subido y no concede otra vez, con la clave única de `grants` como última defensa.
- **E07-REQ-48 – Huevo en la Visita:** WHILE los dos dueños son de Familias distintas, la web deberá terminar los corazones de la tarjeta «Amistad» con el icono de 16×16 `friendship-egg` y mostrar debajo «Faltan N citas para el huevo», o «Falta 1 cita para el huevo», con las Citas que faltan si cada una da los puntos de dos Carogotchis que están bien (D-E07-27 y D-E07-29), solo en esa tarjeta (D-E07-23).
- **E07-REQ-49 – Aviso en la misma Familia:** WHILE los dos dueños son de la misma Familia, la web deberá mostrar la tarjeta «Amistad» sin huevo y con «Los huevos de amistad nacen entre familias distintas».
- **E07-REQ-50 – Pantalla del huevo:** WHEN la respuesta de la Cita trae en `granted` un huevo y el actor tiene menos de 3 Carogotchis en casa, la web deberá mostrar la pantalla de premio de E05 con el título «¡Huevo de amistad!», «Ver huevo», que lo trae a casa y lo enseña en Casa, y «Luego», que la cierra y deja el huevo esperando; se abre al cerrar la escena, también si el visitado ya no está (D-E07-22), y sus botones esperan el primer segundo (D-E07-30).
- **E07-REQ-51 – Huevo con la casa llena:** IF hay huevo de amistad y el actor tiene 3 Carogotchis en casa, THEN la web deberá mostrar en esa pantalla, con «Mis Carogotchis» en lugar de «Ver huevo», «No caben más en casa. Manda uno a descansar.» solo si se puede mandar a alguno a descansar (hay un adulto en casa y al menos dos Carogotchis en casa que no son Huevo) o, si no, «No caben más en casa. Espera a que crezcan.».
- **E07-REQ-52 – Ficha del Carodex:** WHEN nace un Carogotchi de una Especie de amistad, la web deberá mostrar su ficha del Carodex como descubierta en lugar de «Nace de una amistad».
- **E07-REQ-53 – Pruebas del ejemplo completo:** Las pruebas de `rules` deberán cubrir que una pareja entre Familias con 18 puntos y `milestones_granted` 0 pasa a 19 (nivel 4, sin huevo) con el visitado triste y, desde ahí, a 21 (nivel 5, hito 1) con el visitado bien, que de 48 con el hito 1 pasa a 50 (hito 2) y que con el contenido actual una Cita nunca cruza dos hitos.
- **E07-REQ-54 – Pruebas de API de los huevos:** Las pruebas de API deberán cubrir el hito cruzado a la vez con el `Store` que intercala, la misma Familia sin huevo, la Especie que el dueño no tiene primero, los huevos `pending` con la casa llena, la contramétrica de parejas y el atraso (con `firstEggAt` y `eggEvery` en 10, desde 48 puntos con el hito 1 concedido, seis Citas con el visitado bien conceden los hitos 2 a 6, como mucho uno por Cita).
- **E07-REQ-55 – Recorrido `@ci` del huevo:** La integración continua deberá ejecutar con la etiqueta `@ci`, con la Amistad sembrada a un punto del hito, «dos Miembros de Familias distintas llegan al hito y cada uno recibe y hace nacer un huevo de amistad que aparece en su Carodex».
- **E07-REQ-56 – Revisión del ritmo:** Una persona, el responsable de producto, deberá revisar con datos reales los puntos por pareja en la semana 2 tras abrir y los huevos de amistad nacidos en la semana 4 y decidir si los números de `friendship.json` o de `limits.json` cambian (R-E07-01).

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-3` (Sin dinero real), `INV-10` (Estado compartido único)
- Must not change: La entrega de Huevos (`egg.claim`), el tope de casa y el Carodex de E05; la ruta y el límite de la Cita de la historia 7.1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-35, 36, 37, 53 | 18 puntos con el visitado triste, al día siguiente bien; 48 con el hito 1; 19 puntos en la misma Familia | 19 sin huevo; 21 con dos concesiones `friendship:{id}:1:{memberId}`; 50 con hito 2; sin huevo | Pruebas de `rules` y de API |
| E07-REQ-39, 40 | Dueño sin Especie de amistad, con una (nacida, sin nacer o `pending`) y con las dos; semilla fijada | Sale una que no tiene; con las dos, cualquiera; el actor usa la primera semilla y el otro dueño la segunda | Pruebas de API con semilla fija |
| E07-REQ-38, 41, 42, 43 | Hito con las dos casas llenas y entrega días después; cambio de `firstEggAt` | Cita aceptada, huevos `pending` con `reason` `friendship`, entregados por `egg.claim`; `granted` solo el del actor; nada se retira | Pruebas de API |
| E07-REQ-44, 45, 46 | Conceder, hacer nacer los dos huevos y leer las métricas con un hito y con tres hitos de una sola pareja de Familias | Dos `egg.granted` por hito con `ownCarogotchiId` y `otherCarogotchiId`; `okr4.friendshipEggsHatched` 2; `okr4TopFamilyPair` `{ 2, 2, false }` y `{ 6, 6, true }` | Pruebas de API |
| E07-REQ-47, 54 | Los dos dueños cruzan el hito a la vez; umbrales 10 y 10 desde 48 puntos con el hito 1 | Dos concesiones, no cuatro, y `milestones_granted` 1; hitos 2 a 6 en seis Citas, como mucho uno por Cita | Pruebas de API con el `Store` que intercala |
| E07-REQ-48 a 52 | Visita entre Familias y en la misma Familia, pantalla del huevo con sitio, con la casa llena con y sin descanso posible, Carodex | Textos exactos de cada requisito, «Ver huevo» trae a casa y la ficha queda descubierta | Playwright y revisión en móvil |
| E07-REQ-55 | Recorrido `@ci` con la Amistad sembrada a un punto del hito | Cada dueño recibe, hace nacer y ve su Especie en el Carodex | CI |
| E07-REQ-56 | Datos reales de las semanas 2 y 4 tras abrir | Puntos por pareja, huevos nacidos y decisión anotada sobre `friendship.json` y `limits.json` | Persona |

Verify: Con una Amistad entre Familias sembrada con 19 puntos, una Cita muestra «¡Huevo de amistad!», cada dueño trae su huevo, lo hace nacer y ve la Especie en su Carodex.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/epic-amistad-entre-carogotchis.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-5 – Lote atómico con guardas de versión», «AD-7 – Concesiones y Amistad con clave única», «AD-8 – Actividad como registro que solo crece»; AD-6, AD-18, AD-20, AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md (AD-100 a AD-106)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/contract.yaml
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (AD-40 a AD-49)

## Notes

- Contratos de las tres pistas: `apps/api/test/CONTRACTS-7.2.md` (R203 a R259), con D-E07-21 a D-E07-26 y D-E07-29 a D-E07-32 pendientes de revisión del responsable de producto.
- Sin migración, sin ruta nueva, sin reglas nuevas y sin contenido nuevo: `milestones_granted`, `milestonesReached`, `nextEggAt`, `pick` y las dos Especies ya existen.
- Orden de construcción: tras la 7.1 y la 5.3 (Carodex).
- Puede ir a la vez que E08, que mostrará los hechos de E07 cuando existan.
- Choca en `features/social`, `features/visit`, `packages/contracts/src/interactions.ts`, `features/metrics`, `features/grants`, el orden de las semillas y `e2e/support/labels.ts`.
- Paso de persona: el responsable de producto revisa con datos reales los puntos por pareja en la semana 2 tras abrir y los huevos en la semana 4 (R-E07-01).
- Los huevos de Especies de amistad esperan 240 minutos entre toques de «Calor» (E05): el recorrido `@ci` siembra el `warmth`.
