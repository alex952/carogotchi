---
id: 1
type: story
title: "Cada Miembro reúne varios Carogotchis y elige cuáles están en casa"
parent: epic-coleccion-y-carodex
covers: ["E05-REQ-01", "E05-REQ-02", "E05-REQ-03", "E05-REQ-04", "E05-REQ-05", "E05-REQ-06", "E05-REQ-07", "E05-REQ-08", "E05-REQ-09", "E05-REQ-10", "E05-REQ-11", "E05-REQ-12", "E05-REQ-13", "E05-REQ-14", "E05-REQ-15", "E05-REQ-16", "E05-REQ-17", "E05-REQ-18", "E05-REQ-19", "E05-REQ-20", "E05-REQ-21", "E05-REQ-22", "E05-REQ-23", "E05-REQ-24", "E05-REQ-77", "E05-REQ-78", "E05-REQ-79"]
okrs: []
invariants: [INV-1, INV-5, INV-7, INV-9, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md", "_bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md"]
after: ["2.4", "2.5"]
refined: true
hitl: false
risk: high
---

# Cada Miembro reúne varios Carogotchis y elige cuáles están en casa

## Description

Cada Miembro puede tener varios Carogotchis, deja en casa como mucho 3 y manda a descansar a los adultos que sobran, que quedan congelados hasta que vuelven.

**Riesgo alto:** congela el tiempo de un Carogotchi y fija un tope que aguanta peticiones simultáneas; un error pierde o regala decaimiento, deja más de 3 en casa o deja la casa sin nadie a quien cuidar.

## Requirements

- **E05-REQ-01 – Columnas de descanso:** La integración continua deberá crear con la migración `0010_carogotchi_rest.sql` las columnas `resting` (`INTEGER NOT NULL DEFAULT 0`, 0 o 1) y `rested_at` de `carogotchis`, con `CHECK ((resting = 1) = (rested_at IS NOT NULL))` y el índice `carogotchis_member_home (member_id, resting, created_at, id)`.
- **E05-REQ-02 – Tres en casa:** El Sistema deberá permitir a cada Miembro tener como mucho `homeMax` (3 en `clan.json`) Carogotchis con `resting = 0`, Huevos incluidos, sin limitar cuántos descansan.
- **E05-REQ-03 – Descansar:** WHEN el dueño de un adulto llama a `POST /api/carogotchis/{id}/rest` con `commandId` y queda en casa otro Carogotchi que no es Huevo, el Sistema deberá confirmar en un solo lote el estado avanzado hasta `now` con sus transiciones, `resting = 1`, `rested_at = now`, la subida de `members.version` y el recibo, sin ningún hecho de Actividad propio del descanso, y responder 200.
- **E05-REQ-04 – Descanso no admitido:** IF llega `rest` sobre un Huevo o una cría, sobre un Carogotchi que ya descansa o sobre el último de casa que no es Huevo, THEN el Sistema deberá responder `state_changed` con el primer `reason` que aplique, en este orden: `not_adult`, `resting` y `last_at_home`.
- **E05-REQ-05 – Congelado mientras descansa:** WHILE un Carogotchi descansa, el Sistema deberá usar `rested_at` como su instante efectivo en toda lectura, métricas incluidas, sin aplicar `advance` más allá.
- **E05-REQ-06 – Sin cuidados ni cambios de etapa:** IF llega un cuidado, `hatch` o `evolve` sobre un Carogotchi que descansa, THEN el Sistema deberá responder `state_changed` con `reason` `resting` sin guardar nada, y en un cuidado con Objeto lo hará después de validar el Objeto y sus unidades y antes del tope diario.
- **E05-REQ-07 – Oculto para los demás:** IF otro Miembro consulta o intenta usar un Carogotchi que descansa, THEN el Sistema deberá tratarlo como inexistente, con `not_found` al pedirlo por su id, igual que uno de un Miembro retirado, y dejarlo fuera de `GET /api/members/{id}/carogotchis`, que trae como mucho 200.
- **E05-REQ-08 – Volver a casa:** WHEN el dueño llama a `POST /api/carogotchis/{id}/come-home` con `commandId` y tiene menos de 3 en casa, el Sistema deberá confirmar en un solo lote `rebase` con `Δ = now − rested_at`, `resting = 0`, `rested_at = NULL`, la subida de `members.version` y el recibo, y responder 200.
- **E05-REQ-09 – Vuelta no admitida:** IF llega `come-home` sobre un Carogotchi que no descansa o con 3 ya en casa, THEN el Sistema deberá responder `state_changed` con `reason` `not_resting` o `home_full` según el caso.
- **E05-REQ-10 – Como si no hubiera pasado:** El Sistema deberá dar a un adulto que descansó con Comida 3800 y vuelve a casa 10 días después una Comida de 3680 una hora más tarde, igual que si los 10 días no existieran.
- **E05-REQ-11 – Retirada y descanso:** WHEN se confirma `member.reactivate`, el Sistema deberá sumar el tiempo retirado también a `rested_at` de cada Carogotchi que descansa, de modo que al volver a casa el desplazamiento total sea el tiempo congelado.
- **E05-REQ-12 – Permisos de descanso:** IF llega `carogotchi.rest` o `carogotchi.comeHome` sin sesión, con PIN temporal, sobre un Carogotchi visible ajeno o sobre uno que descansa o es de un retirado y no es propio, THEN el Sistema deberá responder `unauthenticated`, `forbidden`, `forbidden` o `not_found` respectivamente, también a los administradores (INV-7).
- **E05-REQ-13 – Tope con peticiones simultáneas:** IF llegan 10 peticiones a la vez para volver a casa con una sola plaza libre, THEN el Sistema deberá aceptar exactamente 1 y responder `home_full` a las demás, con la guarda `carogotchisAtHomeBelow` y la subida de `members.version`.
- **E05-REQ-14 – Carreras del descanso:** IF `rest` coincide con un cuidado del mismo Carogotchi o con la retirada de su dueño, THEN el Sistema deberá resolverlo con las guardas `versionIs` y `memberActive`, de modo que un cuidado repetido tras el descanso reciba `resting`.
- **E05-REQ-15 – Vista y orden:** WHEN un Miembro llama a `GET /api/carogotchis`, el Sistema deberá devolver hasta 200 Carogotchis propios, primero los de casa (orden `created_at`, `id`) y después los que descansan, cortando por los más nuevos que descansan, cada uno con `resting`, además de `homeMax`.
- **E05-REQ-16 – Tira de Mis Carogotchis:** WHEN Casa se abre y el Miembro tiene dos o más Carogotchis, en casa o descansando, o un Huevo esperando, la web deberá mostrar la tira «Mis Carogotchis» con los de casa en orden estable (miniatura ×2, insignia de estado y la elegida con borde doble) y el acceso «Todos», con los medidores y las teclas a la vista en 360×740 (D-E05-27).
- **E05-REQ-17 – Elegir el de Casa:** WHEN el Miembro toca una miniatura, la web deberá mostrar ese Carogotchi en Casa y conservar la elección en memoria al cambiar de pestaña, con el primero de casa por defecto y también para «Usar» en la Mochila (D-E05-46).
- **E05-REQ-18 – Sheet Todos:** WHEN el Miembro toca «Todos», la web deberá abrir un `sheet` con el grupo de los de casa (con dos, «En casa (2 de 3)») y el grupo «Descansando», con la insignia de descanso en los que descansan (D-E05-48) y las acciones «A descansar» y «A casa».
- **E05-REQ-19 – Confirmar el descanso:** WHEN el Miembro toca «A descansar», la web deberá pedir confirmación con «¿{nombre} se va a descansar? No habrá que cuidarlo. Nadie podrá visitarlo.» y los botones «A descansar» y «No».
- **E05-REQ-20 – Estados y casa llena:** IF un Carogotchi descansa o una orden de descanso o de vuelta se rechaza, THEN la web deberá mostrar «Está descansando» (con las teclas desactivadas que lo explican), «Solo descansan los adultos» para `not_adult`, «Tiene que quedar uno en casa» para `last_at_home`, «Ya está en casa» para `not_resting` o «No caben más en casa» para `home_full`, dentro del `sheet` «Todos» si está abierto (D-E05-45).
- **E05-REQ-21 – Pruebas de reglas del descanso:** WHEN se ejecutan las pruebas de `rules`, las pruebas de `rules` deberán cubrir `rest` con un adulto y con `not_adult`, `rebase` con `restedAt` y el ejemplo del descanso con y sin una retirada intermedia.
- **E05-REQ-22 – Pruebas de API del descanso:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir la política de `rest` y `come-home`, sus rutas en la lista `CALLS` de `all-routes.test.ts`, los motivos de `rest`, el tope con 10 peticiones simultáneas, el `not_found` para otros Miembros y las carreras del descanso, la de dos descansos a la vez incluida.
- **E05-REQ-23 – Descanso de extremo a extremo:** La integración continua deberá ejecutar con la etiqueta `@ci` la prueba «mandar a descansar y traer a casa».
- **E05-REQ-24 – Ejemplo de la retirada intermedia:** El Sistema deberá dar en el ejemplo del descanso la misma Comida de 3680 cuando el Miembro estuvo retirado 3 días entre el descanso y la vuelta.
- **E05-REQ-77 – Uno se queda en casa:** IF dos `rest` simultáneos dejarían la casa de un Miembro sin ningún Carogotchi que no sea Huevo, THEN el Sistema deberá confirmar solo uno y responder `last_at_home` al otro, con la guarda `nonEggAtHomeAtLeast { memberId, min: 2 }` y la subida de `members.version`.
- **E05-REQ-78 – «A descansar» desactivado:** WHILE el `sheet` «Todos» muestra un Huevo o una cría, la web deberá mostrar «A descansar» desactivado y explicar «Solo descansan los adultos» al tocarlo.
- **E05-REQ-79 – Renombrar a quien descansa:** WHEN el dueño renombra un Carogotchi que descansa, el Sistema deberá guardar el nombre sin avanzar su estado.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-5` (Sin muerte permanente), `INV-7` (Cada uno cuida lo suyo), `INV-9` (Decaimiento determinista), `INV-10` (Estado compartido único)
- Must not change: Las reglas de cuidado, los recibos y los lotes de retirada y reactivación de E02, salvo lo que añaden estos requisitos.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-01, 02, 15 | Migrar y pedir `GET /api/carogotchis` con 4 sembrados (1 descansando) | Columnas, `CHECK` e índice; 3 de casa primero por `created_at` e `id`, después el que descansa con `resting` y `homeMax` 3; como mucho 200 | Pruebas de API y consulta a D1 |
| E05-REQ-03, 04, 05, 06 | Descansar un adulto con 5000 en las cuatro a `L + 600 min`; repetir; descansar un Huevo, una cría y el último no Huevo de casa; cuidar, `hatch` y `evolve` al que descansa | 3800 en las cuatro y `rested_at`; `resting`, `not_adult` y `last_at_home`; los tres comandos `resting` sin cambios | Pruebas de API con `TestClock` |
| E05-REQ-08, 09, 10, 11, 24 | Volver 10 días después, con y sin 3 días de retirada en medio, y 1 hora más tarde | Comida 3680 en los dos casos; `not_resting` y `home_full` | Pruebas de `rules` y de API |
| E05-REQ-07, 12 | Otro Miembro y un administrador piden y mandan a descansar; sin sesión y con PIN temporal | `not_found` al que descansa, `forbidden` al visible ajeno, `unauthenticated` y `forbidden` | Pruebas de API |
| E05-REQ-13, 14, 77 | 10 «volver a casa» a la vez con 1 plaza; `rest` a la vez que un cuidado y que la retirada; dos `rest` a la vez con 2 no Huevos en casa | 1 aceptada y 9 `home_full`; el cuidado repetido recibe `resting`; un descanso y un `last_at_home` | Pruebas de API con el `Store` que intercala |
| E05-REQ-16, 17, 18, 19, 20, 78, 79 | Casa con 2 en casa (uno cría) y 1 descansando; renombrar por la API al que descansa | Tira, borde doble, «Todos», «En casa (2 de 3)», «Descansando», confirmación, «A descansar» desactivado en la cría y textos exactos; el nombre nuevo se guarda sin avanzar el estado | Playwright, pruebas de API y revisión en móvil |
| E05-REQ-21, 22, 23 | `pnpm test` y subconjunto `@ci` | Pruebas de `rules` y de API en verde y «mandar a descansar y traer a casa» en verde | CI |

Verify: Con 3 Carogotchis en casa y 1 descansando, el dueño manda un adulto a descansar, trae al otro a casa y sus medidores siguen como los dejó; con la casa llena, traer a casa responde `home_full`.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/epic-coleccion-y-carodex.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-3, AD-5, AD-20, AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex.md (AD-70 y AD-71)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/contract.yaml

## Notes

- Orden de construcción: tras las historias 2.4 y 2.5 de E02. Es la primera de la cadena 5.1 → 5.2 → 5.3.
- E03 y E04 ya están construidas. El paso 0 saca lo común de `care/commands.ts` a `care/command-parts.ts` (D-E05-16) y añade la carpeta `collection` a `apps/api/vitest.config.ts`.
- El paso 0 añade `rest` y `come-home` a la lista `CALLS` de `apps/api/test/entry/all-routes.test.ts`.
- Hasta la 5.2 nadie consigue un segundo Carogotchi: las pruebas siembran los estados en D1.
- La migración es `0010_carogotchi_rest.sql` (D-E05-12); la `0009` es de E04.
- Lo que comparten las pistas está en `apps/api/test/CONTRACTS-5.1.md`.
- Choca en `packages/rules/src/care.ts` (`CareState`, `rebase`), los manejadores de `care`, `hatch` y `evolve`, `contracts/src/carogotchi.ts`, el lote de reactivación de `features/clan`, las guardas del `store`, `entry.tsx`, la Mochila y `features/home`.
- Comprobación adicional (riesgo alto): revisión del diff de las dos guardas de casa, de `rebase` y de la visibilidad antes de fusionar.
