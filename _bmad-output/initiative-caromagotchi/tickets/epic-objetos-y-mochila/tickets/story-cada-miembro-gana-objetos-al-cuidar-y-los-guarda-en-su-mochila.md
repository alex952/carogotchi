---
id: 1
type: story
title: "Cada Miembro gana Objetos al cuidar y los guarda en su Mochila"
parent: epic-objetos-y-mochila
covers: ["E04-REQ-01", "E04-REQ-02", "E04-REQ-03", "E04-REQ-04", "E04-REQ-05", "E04-REQ-06", "E04-REQ-07", "E04-REQ-08", "E04-REQ-09", "E04-REQ-10", "E04-REQ-11", "E04-REQ-12", "E04-REQ-13", "E04-REQ-14", "E04-REQ-15", "E04-REQ-16", "E04-REQ-17", "E04-REQ-18", "E04-REQ-19", "E04-REQ-20", "E04-REQ-21", "E04-REQ-22", "E04-REQ-23", "E04-REQ-24", "E04-REQ-25", "E04-REQ-26", "E04-REQ-27", "E04-REQ-28", "E04-REQ-29", "E04-REQ-58", "E04-REQ-59", "E04-REQ-60"]
okrs: [OKR-2]
invariants: [INV-1, INV-3, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/arch-epic-objetos-y-mochila.md", "_bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md"]
after: ["2.4"]
refined: true
hitl: true
risk: high
---

# Cada Miembro gana Objetos al cuidar y los guarda en su Mochila

## Description

Al cuidar a su Carogotchi, cada Miembro gana comida, juguetes y medicinas y los ve en la pestaña Mochila, que estrena la barra de pestañas. Todavía no se pueden usar.

## Requirements

- **E04-REQ-01 – Catálogo de Objetos:** El paquete `content` deberá declarar en `items.json` nueve Objetos con id estable, `name`, `nameWithArticle`, `kind` y `effect`: comida (`food`) `baya` («Baya», «una baya», `{ "food": 4320 }`), `galleta` («Galleta», «una galleta», `{ "food": 2880, "happiness": 1440 }`) y `sopa` («Sopa», «una sopa», `{ "food": 7200 }`); juguetes (`toy`) `pelota` («Pelota», «una pelota», `{ "happiness": 4320, "energyCost": 720 }`), `peonza` («Peonza», «una peonza», `{ "happiness": 2880, "energyCost": 0 }`) y `cometa` («Cometa», «una cometa», `{ "happiness": 7200, "energyCost": 720 }`); medicinas (`medicine`) `tirita` («Tirita», «una tirita», `{ "healFloor": 4320 }`), `jarabe` («Jarabe», «un jarabe», `{ "healFloor": 5760 }`) e `infusion` («Infusión», «una infusión», `{ "healFloor": 7200 }`).
- **E04-REQ-02 – Tablas de sorteo:** El paquete `content` deberá declarar en `drops.json` las tablas con pesos `careDay` (`baya` 40, `galleta` 25, `tirita` 20, `peonza` 15), `playDay` (`pelota` 50, `peonza` 30, `cometa` 20), `hatch` (`tirita` 1) y `evolve` (`sopa` 60, `jarabe` 25, `infusion` 15).
- **E04-REQ-03 – Contenido de Objetos validado:** IF `items.json` o `drops.json` no cumplen `items-schema.ts`, un peso no es un entero positivo o un `itemId` de `drops.json` no existe o está retirado (`retired`), THEN la integración continua deberá fallar.
- **E04-REQ-04 – Sin ids de Objeto en el código:** El Sistema deberá decidir qué hace un Objeto solo por su `kind` y su `effect`, sin comparar con un id concreto de Objeto.
- **E04-REQ-05 – Sorteo reproducible:** WHEN se llama a `pick<T>(entries: readonly { value: T; weight: number }[], seed: number): T` de `packages/rules/src/pick.ts`, el paquete `rules` deberá devolver, sin E/S ni azar propio, el `value` de la primera entrada cuyo peso acumulado supere `seed` módulo la suma de pesos (con `careDay`: 0 y 39 dan `baya`, 40 y 64 `galleta`, 65 y 84 `tirita`, 85 y 199 `peonza`).
- **E04-REQ-06 – Semilla de cada sorteo:** WHEN una petición hace un sorteo, el Sistema deberá usar la semilla actual y avanzarla con `nextSeed(seed) = (seed × 1664525 + 1013904223) mod 2^32` (`packages/rules/src/pick.ts`, aritmética entera sin signo de 32 bits), en el orden fijo Objeto de `careDay`, Objeto de `playDay`, Objeto de hito (`hatch` o `evolve`) y Huevo (E05 y E07), sin avanzarla por un sorteo que no ocurre y partiendo del puerto `Seed { next(): number }`, leído una vez por petición y reutilizado en los reintentos.
- **E04-REQ-07 – Tabla de pilas:** La integración continua deberá crear con la migración `0009_item_stacks.sql` la tabla `STRICT` `item_stacks` con `member_id`, `item_id`, `quantity` (`CHECK (quantity >= 0)`), `version` y clave primaria `(member_id, item_id)`.
- **E04-REQ-08 – Un solo dueño de las pilas:** El módulo `items` deberá ser el único que escribe `item_stacks`, entregando con `grantStatements(memberId, itemId)` un aumento relativo de 1 en `quantity` y en `version`, sin tope de cantidad.
- **E04-REQ-09 (OKR-2) – Objeto por el primer cuidado del día:** WHEN se acepta el primer `warm`, `feed`, `clean`, `play`, `sleep` o `heal` del dueño en el Día del Clan calculado con el `now` de la petición, el Sistema deberá conceder un Objeto de `careDay` con `grant_key` `care-day:{memberId}:{clanDay}` y motivo `care_day`, sin contar `wake`.
- **E04-REQ-10 – Juguete por el primer juego del día:** WHEN se acepta el primer `play` del dueño en el Día del Clan, el Sistema deberá conceder un Objeto de `playDay` con `grant_key` `play-day:{memberId}:{clanDay}` y motivo `play_day`.
- **E04-REQ-11 – Dos Objetos en un juego:** WHEN un mismo `play` es el primer cuidado y el primer juego del día, el Sistema deberá conceder dos Objetos, el de `careDay` con `seed` y el de `playDay` con `nextSeed(seed)`.
- **E04-REQ-12 – Objetos por los hitos:** WHEN se confirma una eclosión o una evolución, el Sistema deberá conceder en su mismo lote un Objeto de `hatch` (`hatch-item:{carogotchiId}`, motivo `hatch`) o de `evolve` (`evolve-item:{carogotchiId}`, motivo `evolve`) respectivamente, sin conceder los hitos anteriores a E04.
- **E04-REQ-13 – Concesión en un solo lote:** WHEN se concede un Objeto, el Sistema deberá confirmar en el lote del comando la fila de `grants` (`kind` `item`, `status` `delivered`), el aumento de la pila y el hecho `item.granted` con `payload` `{ "itemId", "reason" }`, el Miembro como autor y dueño y el Carogotchi cuidado.
- **E04-REQ-14 – Una sola vez por clave:** IF la `grant_key` de una concesión ya existe, también porque otro comando la insertó a la vez, THEN el Sistema deberá resolver el comando sin conceder ese Objeto.
- **E04-REQ-15 – Un rechazo no concede:** IF un cuidado, una eclosión o una evolución se rechaza, THEN el Sistema deberá dejar sin cambios `grants`, `item_stacks` y los hechos de Objetos.
- **E04-REQ-16 – Lo ganado en la respuesta:** WHEN el Sistema acepta `carogotchi.care`, `carogotchi.hatch` o `carogotchi.evolve`, el Sistema deberá incluir en la respuesta `granted`, una lista de `{ "kind": "item", "itemId" }` vacía si no se gana nada y ordenada como Objeto de `careDay`, Objeto de `playDay`, Objeto de hito y, después, huevos.
- **E04-REQ-17 – Repetición sin doble concesión:** WHEN llega de nuevo el `commandId` de un comando que concedió, el Sistema deberá devolver la respuesta del recibo con su `granted` sin conceder otra vez.
- **E04-REQ-18 – Mi Mochila:** WHEN un Miembro llama a `GET /api/items`, el Sistema deberá responder 200 `{ serverNow, memberId, items: [{ itemId, quantity }] }`, con el `memberId` del Miembro de la sesión (D-E04-26), solo con sus pilas de `quantity` mayor que 0, en el orden del contenido.
- **E04-REQ-19 – Mochila con sesión:** IF `GET /api/items` llega sin sesión o con PIN temporal, THEN el Sistema deberá responder `unauthenticated` o `forbidden` respectivamente (INV-1).
- **E04-REQ-20 – Solo por jugar:** El Sistema deberá conceder Objetos solo por las concesiones de juego, sin ninguna ruta, pantalla ni dato que les ponga precio, que permita a alguien (también al operador) crearlos, borrarlos o cambiar su cantidad ni que muestre la Mochila de otro Miembro (INV-3).
- **E04-REQ-21 – Barra de pestañas:** La web deberá pintar en `shell.tsx` la `tab-bar` con las pestañas Casa y Mochila, en ese orden y con los iconos de pestaña de E03 (`TabIcon`).
- **E04-REQ-22 – Rejilla de la Mochila:** WHEN se abre la Mochila con Objetos, la web deberá mostrar una rejilla con el icono 16×16 de cada Objeto a ×3, su nombre y su cantidad en Atkinson Hyperlegible negrita.
- **E04-REQ-23 – Mochila vacía:** WHILE el Miembro no tiene ningún Objeto, la web deberá mostrar en la Mochila «¡Juega y gana cosas!» con el botón «Ir a Casa».
- **E04-REQ-24 – Aviso de lo ganado:** WHEN una respuesta trae Objetos en `granted`, la web deberá mostrar un `toast` «¡Has ganado {Objeto con artículo}!» (el `nameWithArticle`; por ejemplo «¡Has ganado una pelota!») por cada uno, uno detrás de otro.
- **E04-REQ-25 – Punto de novedad:** WHILE se ha ganado un Objeto y la Mochila no se ha abierto desde entonces, la web deberá mostrar en la pestaña Mochila un punto con forma de regalo, guardado solo en la memoria del dispositivo.
- **E04-REQ-26 – Mochila accesible:** La web deberá exponer cada Objeto como un botón con nombre y cantidad («Baya, tienes 3») y anunciar la pestaña con novedad como «Mochila, hay cosas nuevas».
- **E04-REQ-27 – Iconos de los Objetos:** La web deberá pintar los nueve Objetos con los mapas de píxeles 16×16 de DESIGN.md, con contorno `K` y como mucho 4 colores cada uno.
- **E04-REQ-28 – Pruebas del sorteo:** WHEN se ejecuta `pnpm test`, las pruebas de `rules` deberán comprobar `pick` con las semillas 0, 39, 40, 64, 65, 84, 85 y 199 y el cálculo de `nextSeed`.
- **E04-REQ-29 – Pruebas de concesión:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir en `apps/api/test/items/`, con un doble del puerto `Seed` de valor fijo, la política de `items.listMine`, cada disparador una sola vez, el segundo cuidado del día sin concesión, el día siguiente con concesión (`TestClock` y cambio de Día del Clan), dos primeros cuidados a la vez con una sola concesión, el hecho `item.granted` y un recorrido de rutas sin ninguna que cree Objetos.
- **E04-REQ-58 – Contenido acotado:** IF el `energyCost` de un juguete no está entre 0 y 720, el `healFloor` de una medicina no está entre 2880 y 7200 o el `food` de una comida o el `happiness` de un juguete es menor que 2880, THEN la integración continua deberá fallar.
- **E04-REQ-59 – `granted` tolerante:** WHEN la web recibe la respuesta de un cuidado, una eclosión o una evolución, la web deberá aceptar `granted` ausente o con cualquier número de entradas y mostrar solo las de un `kind` que conoce (una prueba de la web de 4.1 recibe tres entradas, una de `kind` desconocido, y muestra solo las dos que conoce).
- **E04-REQ-60 – Ficha de un Objeto:** WHEN alguien toca un Objeto en la Mochila, la web deberá abrir un `sheet` titulado con su nombre, con «Cerrar», su dibujo, «Tienes 3» (su cantidad) y para qué sirve, un segmento por cada 1440 (baya «Comida +3», galleta «Comida +2» y «Alegría +1», sopa «Comida +5», pelota «Alegría +3», peonza «Alegría +2», cometa «Alegría +5» y tirita, jarabe e infusión «Cura»), sin botón «Usar», que añade la 4.2.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-3` (Sin dinero real), `INV-10` (Estado compartido único)
- Must not change: Las acciones, disponibilidad y efectos del cuidado de E02; el cuidado básico sigue gratis y `Me` no cambia.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-01, 02, 03, 04, 58 | Validar el contenido y un JSON con peso 0, un `itemId` inexistente o retirado, un `energyCost` 721, un `healFloor` 2879 o un `food` 2879 | Nueve Objetos y cuatro tablas válidos; la CI falla con el JSON roto y el código no compara ids | CI, pruebas de `content` y revisión |
| E04-REQ-05, 06, 28 | `pick` sobre `careDay` con 0, 39, 40, 64, 65, 84, 85 y 199; `nextSeed(0)`; un `play` con `Seed` fijo en 0, con y sin concesión de `careDay` previa | `baya`, `baya`, `galleta`, `galleta`, `tirita`, `tirita`, `peonza`, `peonza`; 1013904223; `baya` y `pelota`; solo `pelota`, con la semilla sin avanzar | Pruebas de `rules` y de API |
| E04-REQ-07, 08 | Aplicar migraciones y conceder dos veces el mismo Objeto | Tabla `STRICT`; una fila con `quantity` 2 y `version` 2 | Pruebas de API con D1 local |
| E04-REQ-09, 10, 11, 12 | Primer `feed`, `wake`, primer `play`, nacer y evolucionar | Un Objeto de la tabla de cada disparador; `wake` ninguno; un `play` como primer cuidado da dos | Pruebas de API con semilla fija |
| E04-REQ-13, 14, 15, 16, 17, 29 | Segundo cuidado, día siguiente, dos primeros cuidados a la vez, rechazo y `commandId` repetido | Fila `delivered`, pila y `item.granted`; `granted` vacío cuando no toca; una sola concesión por clave y por recibo | Pruebas de API con `TestClock` y `Store` que intercala |
| E04-REQ-18, 19, 20 | `GET /api/items` con sesión, sin ella y con PIN temporal; recorrido de rutas | 200 solo con cantidades mayores que 0 en orden de contenido; `unauthenticated`; `forbidden`; ninguna ruta escribe cantidades | Pruebas de API |
| E04-REQ-21, 22, 23, 27 | Abrir la Mochila sin Objetos y con 3 bayas | Dos pestañas; «¡Juega y gana cosas!» e «Ir a Casa»; rejilla a ×3 con «3»; iconos propios | Playwright y revisión |
| E04-REQ-59 | Respuesta de un cuidado interceptada con tres entradas, una de `kind` desconocido, y otra sin `granted` | Solo dos `toast`; sin `granted`, ninguno y sin error | Playwright |
| E04-REQ-60 | Tocar una galleta en la Mochila | `sheet` «Galleta» con «Cerrar», «Tienes 3», «Comida +2» y «Alegría +1», sin «Usar» | Playwright |
| E04-REQ-24, 25, 26 | Ganar dos Objetos y abrir la Mochila con lector de pantalla | Dos `toast` seguidos, punto de regalo que se apaga al abrir, «Baya, tienes 3» y «Mochila, hay cosas nuevas» | Playwright |

Verify: En local, tras el primer «Comer» del día sale «¡Has ganado …!», `GET /api/items` devuelve ese Objeto con cantidad 1 y un segundo cuidado no concede otro.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/epic-objetos-y-mochila.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-4 a AD-7, AD-10, AD-20 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/arch-epic-objetos-y-mochila.md (AD-60 a AD-65)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/contract.yaml

## Notes

- Orden de construcción: primera historia de E04; empieza cuando la 2.4 de E02 esté `built`.
- Puede ir en paralelo con historias de E03 y E05; no con la 4.2.
- El paso 0 añade la carpeta `items` a `apps/api/vitest.config.ts`, fija contratos, contenido y migración y añade `item_stacks` a las limpiezas de las pruebas. Lo que fija está en `apps/api/test/CONTRACTS-4.1.md`.
- Reescribe la prueba de navegador de E02 que dice que no hay barra de pestañas: ahora la hay con dos, en un `<nav>`.
- `pick` es una sola, en `packages/rules/src/pick.ts`, compartida con E05: la crea quien se construya antes.
- Choca en `features/care`, `packages/contracts/src/carogotchi.ts` (`granted`), `apps/web/src/features/home`, `shell.tsx`, `policy.ts`, la tabla de rutas, `e2e/support/database.ts` y `e2e/support/labels.ts`.
- La migración es `0009_item_stacks.sql` (D-E04-11): si otra épica fusiona antes una `0009`, se renumera.
- Va en la misma pull request que la 4.2 (D-E04-13).
- Paso de persona: aprobar en `docs/art/hoja-de-contacto.png` que los iconos de los Objetos son originales (D-E04-19).
