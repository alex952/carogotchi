---
id: 2
type: story
title: "Las rachas y los hitos conceden Huevos nuevos"
parent: epic-coleccion-y-carodex
covers: ["E05-REQ-25", "E05-REQ-26", "E05-REQ-27", "E05-REQ-28", "E05-REQ-29", "E05-REQ-30", "E05-REQ-31", "E05-REQ-32", "E05-REQ-33", "E05-REQ-34", "E05-REQ-35", "E05-REQ-36", "E05-REQ-37", "E05-REQ-38", "E05-REQ-39", "E05-REQ-40", "E05-REQ-41", "E05-REQ-42", "E05-REQ-43", "E05-REQ-44", "E05-REQ-45", "E05-REQ-46", "E05-REQ-47", "E05-REQ-48", "E05-REQ-49", "E05-REQ-50", "E05-REQ-51", "E05-REQ-52", "E05-REQ-53", "E05-REQ-54", "E05-REQ-80", "E05-REQ-81"]
okrs: [OKR-2]
invariants: [INV-1, INV-3, INV-5, INV-7, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md", "_bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md"]
after: [1]
refined: true
hitl: true
risk: high
---

# Las rachas y los hitos conceden Huevos nuevos

## Description

Cuidar tres días seguidos por primera vez, llegar a 7, 14 o 21 días de racha o ver crecer a un Carogotchi concede un Huevo de una de las Especies del catálogo, que espera hasta que haya sitio en casa. Una persona comprueba en `preview` durante tres días seguidos que llega el Huevo.

## Requirements

- **E05-REQ-25 – Catálogo de ocho Especies:** El paquete `content` deberá definir `musguin`, `nubelo` y `rocalin` (comunes), `chispin` y `caracola` (raras), `lunilla` (muy rara) y `trenzo` y `farolete` (de amistad), con los nombres Musguín, Nubelo, Rocalín, Chispín, Caracola, Lunilla, Trenzo y Farolete y las mismas `hatch` y `stages` que Musguín.
- **E05-REQ-26 – Rareza y peso:** La integración continua deberá rechazar con `species-schema.ts` una Especie de origen `normal` sin `rarity` (`common`, `rare` o `very_rare`) o sin `drawWeight` entero, o una de origen `friendship` que los lleve.
- **E05-REQ-27 – Pesos del sorteo:** La integración continua deberá comprobar que las 8 Especies son válidas y que los pesos suman 100: 24 cada común, 11 cada rara y 6 la muy rara.
- **E05-REQ-28 – Función de sorteo:** El paquete `rules` deberá exponer en `pick.ts` una sola `pick` genérica, con `r = seed mod suma` y la primera entrada cuyo peso acumulado supera `r` en el orden dado (las semillas 0, 23, 24, 71, 72, 82, 83, 93, 94 y 99 dan `musguin`, `musguin`, `nubelo`, `rocalin`, `chispin`, `chispin`, `caracola`, `caracola`, `lunilla` y `lunilla`), junto a `nextSeed(seed) = (seed × 1664525 + 1013904223) mod 2^32`.
- **E05-REQ-29 – Sorteo del Huevo:** WHEN el Sistema concede un Huevo por racha o por hito, el Sistema deberá elegir su Especie con `pick` y la semilla que le toque en la petición entre las Especies de origen `normal` no retiradas, admitiendo repetidas.
- **E05-REQ-30 – Primer Huevo entre comunes:** WHEN un Miembro adopta su primer Huevo, el Sistema deberá elegir su Especie de `adoptionSpeciesIds` (`musguin`, `nubelo` y `rocalin`) con `seed mod 3`.
- **E05-REQ-31 – Espera de los Huevos:** IF el dueño da «Calor» antes de que pasen `warmIntervalMinutes` desde el anterior (0 en las comunes, 240 en las raras y de amistad y 480 en la muy rara), THEN el Sistema deberá responder `state_changed` con `reason` `cooling`, con 5 toques para nacer en todas.
- **E05-REQ-32 – La rareza no cambia el cuidado:** El Sistema deberá aplicar las mismas tasas de decaimiento y los mismos umbrales a las 8 Especies.
- **E05-REQ-33 – Tabla de racha:** La integración continua deberá crear con la migración `0011_streaks.sql` la tabla `STRICT` `streaks`.
- **E05-REQ-34 (OKR-2) – Racha de cuidados:** WHEN un comando registra `care.performed` en un Día del Clan posterior a `streaks.last_day` o sin fila todavía, el Sistema deberá guardar en el mismo lote `current + 1` si `last_day` es el día anterior o 1 en otro caso, `last_day` con el día de la petición y `best = max(best, current)`.
- **E05-REQ-35 – Mismo día o anterior:** IF un comando registra `care.performed` con un Día del Clan igual o anterior a `streaks.last_day`, THEN el Sistema deberá dejar la racha sin cambios.
- **E05-REQ-36 – Día anterior en código:** El paquete `rules` deberá calcular el día anterior a partir de la cadena `YYYY-MM-DD` sin zona horaria, también en cambios de mes, de año y en `2027-03-28` y `2027-10-31`.
- **E05-REQ-37 (OKR-2) – Huevo por racha:** WHEN la racha nueva llega a 3 con `best` menor que 3 antes de ese cuidado, o llega a 7, 14, 21 o el siguiente múltiplo de 7, el Sistema deberá insertar en el lote del cuidado la concesión `streak:{memberId}:{clanDay}`.
- **E05-REQ-38 – Huevo por hito:** WHEN un Carogotchi evoluciona a adulto, el Sistema deberá insertar en el lote de `evolve` la concesión `evolve-egg:{carogotchiId}`.
- **E05-REQ-39 – Huevo pendiente:** WHEN el Sistema concede un Huevo posterior a la adopción, el Sistema deberá guardarlo con `kind` `egg`, `status` `pending`, la Especie sorteada en `content_id` y el hecho `egg.granted` (`{ speciesId, reason: "streak" | "evolve" }`, `origin` `normal`), sin que el tope de casa lo rechace ni caduque.
- **E05-REQ-40 – Huevo en la respuesta:** WHEN un comando concede un Huevo, el Sistema deberá responder con `granted`, una lista sin tope donde la web ignora un `kind` que no conoce y toma la ausencia como vacía, con `{ kind: "egg", grantId, speciesId, reason }` después de los Objetos si los hay.
- **E05-REQ-41 – Huevos esperando:** WHEN un Miembro llama a `GET /api/carogotchis`, el Sistema deberá devolver `pendingEggs` con `{ grantId, speciesId, reason }` de cada concesión suya pendiente, con `reason` como texto abierto en el esquema.
- **E05-REQ-42 – Traer a casa:** WHEN el dueño de una concesión pendiente llama a `POST /api/eggs/{id}/claim` con `commandId` y tiene sitio, el Sistema deberá confirmar en un solo lote el Huevo en etapa `egg`, la concesión `delivered` con `carogotchi_id` y `delivered_at`, `members.version + 1`, `carogotchi.adopted` y el recibo, y responder 201.
- **E05-REQ-43 – Entrega no admitida:** IF llega `claim` sobre una concesión ya entregada o con 3 en casa, THEN el Sistema deberá responder `state_changed` con `reason` `already_claimed` o `home_full` según el caso.
- **E05-REQ-44 – Permisos de la entrega:** IF llega `egg.claim` sin sesión, con PIN temporal o sobre una concesión ajena, inexistente, que no es de Huevo o de un dueño retirado, THEN el Sistema deberá responder `unauthenticated`, `forbidden` o `not_found` respectivamente, también a los administradores.
- **E05-REQ-45 – Carreras de concesión y entrega:** IF dos peticiones compiten por la última plaza, por el mismo Huevo, por el primer cuidado del día (también el que crea la primera fila de `streaks`) o por la misma evolución, THEN el Sistema deberá confirmar un solo resultado mediante `carogotchisAtHomeBelow`, `statusIs` sobre `grants`, `versionIs` o la clave primaria de `streaks`, `versionIs` del Carogotchi y la clave única de la concesión.
- **E05-REQ-46 – Racha al reactivar:** WHEN se confirma `member.reactivate`, el Sistema deberá desplazar `streaks.last_day` en el mismo lote los Días del Clan que duró la retirada, con `versionIs` de `streaks`, sin romper ni hacer crecer la racha.
- **E05-REQ-47 – Pantalla de premio:** WHEN un comando enviado desde Casa o desde la Mochila concede un Huevo, la web deberá mostrar a pantalla completa «¡Huevo nuevo!» con el huevo, debajo «Por tu racha» o «Por crecer» según el `reason` de esa entrada de `granted` sea `streak` o `evolve` (ninguna línea si no lo conoce), «Ver huevo», que lo trae a casa y lo enseña en Casa, y «Luego», que la cierra y deja el Huevo esperando.
- **E05-REQ-48 – Premio con la casa llena:** IF hay 3 en casa al mostrar el premio, THEN la web deberá mostrar, con el botón «Mis Carogotchis» en lugar de «Ver huevo», «No caben más en casa. Manda uno a descansar.» solo si se puede mandar a alguno a descansar (hay un adulto en casa y al menos dos Carogotchis en casa que no son Huevo) o, si no, «No caben más en casa. Espera a que crezcan.».
- **E05-REQ-49 – Huevos en el sheet:** WHILE hay Huevos pendientes, la web deberá listarlos en el `sheet` «Todos» bajo «Huevos esperando» con «Traer a casa», mostrando «Ya lo has traído» para `already_claimed` y el aviso de casa llena de E05-REQ-48 para `home_full`, y poner el punto de regalo en «Todos» (D-E05-29).
- **E05-REQ-50 – Pruebas de reglas y contenido:** WHEN se ejecutan las pruebas de `rules`, las pruebas de `rules` deberán cubrir los ejemplos de `pick` y `nextSeed`, los hitos de racha y el día anterior en cambios de mes, de año y de hora.
- **E05-REQ-51 – Pruebas de API de rachas:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir con `TestClock` la racha y sus Huevos en los días 3, 7 y 14, un corte sin segundo Huevo de 3 días, la reactivación, las carreras de concesión y entrega y la ruta `claim` en `all-routes.test.ts`, calculando la Especie esperada con `pick` y `nextSeed`.
- **E05-REQ-52 – Acceso al Huevo de otro:** La integración continua deberá ejecutar con la etiqueta `@ci` la prueba «traer a casa el Huevo de otro Miembro por la API responde `not_found`».
- **E05-REQ-53 – Racha sin castigo:** IF pasa un Día del Clan sin cuidados propios, THEN el Sistema deberá reiniciar la racha en el siguiente cuidado sin aviso, hecho de Actividad ni señal en rojo.
- **E05-REQ-54 – Comprobación de tres días:** WHEN la épica está fusionada y desplegada en `preview`, sin ningún push en esos días (D-E05-43), una persona deberá comprobar que tras cuidar tres días seguidos llega un Huevo.
- **E05-REQ-80 – Orden de los sorteos:** WHEN una petición hace varios sorteos, el Sistema deberá usar la semilla y avanzarla con `nextSeed` en el orden Objeto de `careDay`, Objeto de `playDay`, Objeto de hito (`hatch` o `evolve`) y Huevo, sin avanzarla por un sorteo que no ocurre.
- **E05-REQ-81 – Sin retroactividad:** El Sistema deberá empezar las rachas en 0 al desplegar la historia, sin conceder Huevo por los adultos ni por los días de cuidado anteriores.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-3` (Sin dinero real), `INV-5` (Sin muerte permanente), `INV-7` (Cada uno cuida lo suyo), `INV-10` (Estado compartido único)
- Must not change: La concesión de adopción y su clave, el camino de cuidado de E02 salvo la racha y el Huevo, y las tasas de decaimiento.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-25, 26, 27, 32 | Validar `packages/content` y una Especie sin `rarity` | 8 Especies, pesos 24, 24, 24, 11, 11 y 6 (suma 100), mismas tasas; la inválida falla | Pruebas de `content` |
| E05-REQ-28, 29, 30, 31, 80 | Semillas 0, 23, 24, 71, 72, 82, 83, 93, 94 y 99; `nextSeed`; adoptar; dar «Calor» antes de 240 y de 480 minutos | Las Especies del ejemplo, orden de sorteos, adopción con `seed mod 3` y `cooling` | Pruebas de `rules` y de API con `TestClock` |
| E05-REQ-33, 34, 35, 36, 53, 81 | Cuidar los días 1, 2 y 3, faltar el 4 y cuidar el 5; dos cuidados en un día y uno de un día anterior; 2027-03-28 y 2027-10-31; adultos anteriores al despliegue | `current` 1, 2, 3 y 1; `best` 3; sin cambio, sin avisos y sin Huevos retroactivos | Pruebas de API con `TestClock` |
| E05-REQ-37, 38, 39, 40, 41 | Racha 3, 7 y 14; cortar y volver a 3; evolucionar; con la casa llena | Concesiones `pending` con sus claves, ninguna en el segundo 3, `egg.granted`, `granted` en la respuesta y `pendingEggs` | Pruebas de API y consulta a D1 |
| E05-REQ-42, 43, 44 | Traer a casa, repetir, con 3 en casa, concesión ajena y sin sesión | Huevo en `egg` y `delivered`; `already_claimed`, `home_full`, `not_found` y `unauthenticated` | Pruebas de API |
| E05-REQ-45, 46 | Carreras 1 a 3 y 8; reactivar tras 5 Días del Clan | Un solo resultado en cada carrera; `last_day` avanza 5 días y la racha no cambia | Pruebas de API con el `Store` que intercala |
| E05-REQ-47, 48, 49 | Cuidado que concede el Huevo con 2 y con 3 en casa (un adulto y una cría; un adulto y dos Huevos; ningún adulto); `reason` `streak`, `evolve` y uno desconocido; Huevos pendientes | «¡Huevo nuevo!», «Ver huevo», «Luego», «Por tu racha», «Por crecer» y ninguna línea con el desconocido; «No caben más en casa. Manda uno a descansar.» solo con un adulto y una cría, «No caben más en casa. Espera a que crezcan.» en los otros dos casos y «Huevos esperando» | Playwright y revisión en móvil |
| E05-REQ-50, 51, 52 | `pnpm test` y subconjunto `@ci` | Pruebas en verde y el `not_found` del Huevo ajeno en verde | CI |
| E05-REQ-54 | Cuidar en `preview` tres días seguidos | El tercer día llega un Huevo | Comprobación de una persona |

Verify: Con una racha de 2 sembrada, el primer cuidado del día siguiente muestra «¡Huevo nuevo!», «Ver huevo» lo deja en Casa y repetir la entrega responde `already_claimed`.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/epic-coleccion-y-carodex.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-2, AD-5, AD-7, AD-9, AD-10, AD-20, AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md (AD-72 a AD-74)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/contract.yaml

## Notes

- Orden de construcción: tras la 5.1, que aporta el tope y el `sheet` «Todos».
- `pick.ts`, con `pick` y `nextSeed`, ya existe: lo creó E04. `dueItemGrants` devuelve la semilla que le toca al Huevo.
- Riesgo alto desde el 2026-12-29 (D-E05-39): lleva migración, estado compartido y carreras.
- La migración es `0011_streaks.sql` (D-E05-12).
- El primer Huevo se sortea entre las tres comunes: `adopt` ya sortea entre `adoptionSpeciesIds`, así que solo cambian el contenido y las pruebas que suponen una sola Especie.
- Hacer crecer a uno concede siempre un Huevo: los Carogotchis que siembran las pruebas llegan con él ya concedido (D-E05-41) y con el cuidado del día ya contado (D-E05-55).
- Lo fijado para las tres pistas está en `apps/api/test/CONTRACTS-5.2.md`. El texto al 200 % no es un requisito (D-E05-47).
- El paso 0 añade `claim` a la lista `CALLS` de `apps/api/test/entry/all-routes.test.ts`.
- Las pruebas de API calculan la Especie esperada con `pick` y `nextSeed`, no con valores fijos: los sorteos de Objetos de la misma petición van antes.
- Choca en los manejadores de `care` y `evolve`, `contracts/src/carogotchi.ts`, el lote de reactivación, las guardas del `store`, `features/home`, `clan.json` y `species/`.
- Paso de persona: cuidar tres días seguidos en `preview` y ver llegar el Huevo, tras la fusión y sin ningún push en esos días (D-E05-43). **Revisada el 2026-12-30:** se siembran dos días pasados y se comprueba al verificar la pull request de E06 (`docs/process/pasos-humanos.md`, «Épica E05», paso 2).
