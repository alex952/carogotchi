---
id: 2
type: story
title: "Cada Miembro usa sus Objetos con sus Carogotchis"
parent: epic-objetos-y-mochila
covers: ["E04-REQ-30", "E04-REQ-31", "E04-REQ-32", "E04-REQ-33", "E04-REQ-34", "E04-REQ-35", "E04-REQ-36", "E04-REQ-37", "E04-REQ-38", "E04-REQ-39", "E04-REQ-40", "E04-REQ-41", "E04-REQ-42", "E04-REQ-43", "E04-REQ-44", "E04-REQ-45", "E04-REQ-46", "E04-REQ-47", "E04-REQ-48", "E04-REQ-49", "E04-REQ-50", "E04-REQ-51", "E04-REQ-52", "E04-REQ-53", "E04-REQ-54", "E04-REQ-55", "E04-REQ-56", "E04-REQ-57", "E04-REQ-61"]
okrs: [OKR-3]
invariants: [INV-1, INV-3, INV-7, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/casa.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/arch-epic-objetos-y-mochila.md", "_bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md"]
after: [1]
refined: true
hitl: true
risk: high
---

# Cada Miembro usa sus Objetos con sus Carogotchis

## Description

El dueño usa un Objeto desde las teclas de Casa o desde la Mochila: hace el mismo cuidado con más efecto y se gasta una vez. Una persona lo prueba en un móvil sobre `preview`.

## Requirements

- **E04-REQ-30 – Petición con Objeto:** El Sistema deberá aceptar en `POST /api/carogotchis/{id}/care` solo `commandId`, `action` y un `itemId` opcional, respondiendo `validation_failed` a cualquier campo extra, también a una cantidad.
- **E04-REQ-31 – Objeto que no vale:** IF el `itemId` no existe, está retirado o su `kind` no corresponde a la acción (`food` con `feed`, `toy` con `play`, `medicine` con `heal`), THEN el Sistema deberá responder `validation_failed` con `details.fields: ["itemId"]`.
- **E04-REQ-32 – Misma disponibilidad:** WHEN llega un cuidado con Objeto, el Sistema deberá exigir exactamente lo mismo que el cuidado básico de su acción, sea cual sea el Objeto (medidor no lleno, despierto, no enfermo para jugar, `energy − 720 > 1440` para jugar y enfermo para curar), de modo que una `galleta` con Comida llena dé `not_needed` aunque Alegría no lo esté.
- **E04-REQ-33 – Efecto de la comida:** WHEN se acepta `feed` con un Objeto, `applyCare` deberá aplicar su `effect` en `ctx.item` en lugar del básico, sumando `food` y `happiness` con tope 7200 (con Comida 1000 y Alegría 6000, la `galleta` deja 3880 y 7200).
- **E04-REQ-34 – Efecto de los juguetes:** WHEN se acepta `play` con un Objeto, `applyCare` deberá sumar su `happiness` con tope 7200 y restar su `energyCost` en lugar del coste básico (con Alegría 3000 y Energía 2161, la `peonza` deja 5880 y 2161).
- **E04-REQ-35 – Juguete con cansancio:** IF `energy − 720` es 1440 o menos al jugar con cualquier juguete, también con `energyCost` 0, THEN el Sistema deberá responder `state_changed` con `reason` `too_tired` sin gastar el Objeto (con Energía 1500, ni la `pelota` ni la `peonza`).
- **E04-REQ-36 – Efecto de las medicinas:** WHEN se acepta `heal` con un Objeto, `applyCare` deberá usar su `healFloor` en lugar del suelo 2880 y dejar al Carogotchi `well` (un enfermo en 0/0/0/0 con `jarabe` queda en 5760/5760/5760/5760).
- **E04-REQ-37 – Un rechazo no gasta:** IF un cuidado con Objeto se rechaza, THEN el Sistema deberá conservar la cantidad de la pila sin conceder nada.
- **E04-REQ-38 – Solo el dueño usa:** IF un Miembro envía `care` con `itemId` sobre un Carogotchi ajeno, THEN el Sistema deberá responder `forbidden` sin gastar ningún Objeto (INV-7).
- **E04-REQ-39 – Guarda de existencias:** WHEN se confirma un cuidado con Objeto, el Sistema deberá exigir la guarda `itemQuantityAtLeast { memberId, itemId, min }` en el mismo lote que resta 1 a `quantity` y suma 1 a `version` de la pila.
- **E04-REQ-40 (OKR-3) – Gasto disponible para regalar:** El módulo `items` deberá entregar a otros módulos con `spend(memberId, itemId)` la guarda y la sentencia de gasto `{ guard, statement }`, que `care` incluye en su lote y que E06 incluirá al regalar.
- **E04-REQ-41 – Hechos del uso:** WHEN se confirma un cuidado con Objeto, el Sistema deberá registrar en el mismo lote `item.used` con `payload` `{ "itemId", "action" }` y `care.performed` con `payload` `{ "action", "itemId" }`.
- **E04-REQ-42 – Sin unidades:** IF el Miembro no tiene ninguna unidad del `itemId`, también porque otro dispositivo gastó la última a la vez, THEN el Sistema deberá responder 409 `state_changed` con `details.reason` `no_item` sin cambiar nada, después de rechazar un Objeto no válido y antes que cualquier motivo de juego (también `resting` cuando exista E05) y que el tope del día.
- **E04-REQ-43 – Repetición sin doble gasto:** WHEN llega dos veces el mismo `commandId` de un cuidado con Objeto, el Sistema deberá gastar una sola unidad y devolver la respuesta guardada.
- **E04-REQ-44 – Hoja en Casa:** WHEN alguien toca Comer, Jugar o Curar con la acción básica disponible y algún Objeto de ese tipo, la web deberá abrir un `sheet` con el título «¿Qué le das?», «¿Con qué jugáis?» o «¿Con qué lo curas?» respectivamente.
- **E04-REQ-45 – La opción gratis primero:** WHILE la hoja de cuidado está abierta, la web deberá mostrar siempre como primera opción «Comida de casa», «Jugar sin nada» o «Cuidados de casa» según la tecla y debajo cada Objeto del tipo con su cantidad.
- **E04-REQ-46 – Elegir es confirmar:** WHEN alguien toca una opción de la hoja de cuidado, la web deberá enviar la acción (con su `itemId` si es un Objeto) y cerrar la hoja sin otra pregunta.
- **E04-REQ-47 – Tecla sin Objetos:** WHILE el Miembro no tiene ningún Objeto del tipo de la tecla, la web deberá enviar la acción básica al tocarla, sin abrir la hoja, como en E02.
- **E04-REQ-48 – «Usar» en la ficha:** WHILE la ficha de un Objeto está abierta, la web deberá mostrar el botón «Usar».
- **E04-REQ-49 – Confirmar al usar desde la Mochila:** WHEN alguien toca «Usar» con la acción disponible, la web deberá preguntar en un diálogo con el artículo definido (por ejemplo «¿Usar la baya con {nombre}?»), con «Usar» y «No», este enfocado, y aplicar el Objeto solo tras «Usar» al Carogotchi mostrado en Casa.
- **E04-REQ-50 – Acción no disponible desde la Mochila:** IF la acción del Objeto no está disponible para el Carogotchi mostrado, THEN la web deberá mostrar el `toast` del motivo de E02 sin enviar nada. (Construido: el motivo se lee dentro de la ficha y no en un `toast`: D-E04-36.)
- **E04-REQ-51 – Sin quien lo use:** IF el Miembro no tiene Carogotchi o el mostrado es un Huevo, THEN la web deberá mostrar «Todavía no puede usarlo» sin enviar nada.
- **E04-REQ-52 – Ya no queda:** IF un cuidado responde `state_changed` con `no_item`, THEN la web deberá mostrar «Ya no te queda» y volver a leer `GET /api/items`.
- **E04-REQ-53 – Pruebas del efecto:** WHEN se ejecuta `pnpm test`, las pruebas de `rules` deberán cubrir los efectos de comida, juguete y medicina con las cifras de la galleta, el jarabe, la pelota y la peonza, el `too_tired` de la `peonza` con Energía 1500 y el rechazo de un Objeto del tipo equivocado.
- **E04-REQ-54 – Pruebas de carreras del uso:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir la última unidad gastada desde dos dispositivos, un uso a la vez que una concesión del mismo Objeto, el mismo `commandId` dos veces, un uso a la vez que otro cuidado llena el medidor (`not_needed` sin gasto), el campo extra y el hecho `item.used`.
- **E04-REQ-55 – Recorrido `@ci` de Objetos:** La integración continua deberá ejecutar en `e2e/specs/backpack.spec.ts`, etiquetado `@ci` y partiendo de un Miembro sin fila en `grants` para ese día, «gana un Objeto, lo usa y ve su efecto».
- **E04-REQ-56 – Regresión `@ci` de acceso:** La integración continua deberá ejecutar con la etiqueta `@ci` «el cuidado con un Objeto de otro Miembro o sin unidades se rechaza por la API».
- **E04-REQ-57 – Comprobación en un móvil:** WHEN la historia está desplegada en `preview`, una persona deberá comprobar en un móvil que se gana un Objeto, se usa y se ve su efecto.
- **E04-REQ-61 – Teclas sin la lista:** WHILE la web no tiene leída la lista de pilas, porque la lectura está en curso o ha fallado, la web deberá enviar la acción básica al tocar Comer, Jugar o Curar, sin abrir la hoja.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-3` (Sin dinero real), `INV-7` (Cada uno cuida lo suyo), `INV-10` (Estado compartido único)
- Must not change: Las concesiones y la lista de la 4.1 y las acciones básicas de E02, que siguen gratis.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-30, 31 | `care` con `quantity` extra, `itemId` inexistente, retirado y `pelota` con `feed` | `validation_failed`; `details.fields: ["itemId"]` en los tres últimos | Pruebas de API |
| E04-REQ-32, 33, 34, 35, 36, 53 | Comida 1000 y Alegría 6000 con `galleta`; Alegría 3000 y Energía 2161 con `peonza`; Energía 1500 con `pelota` y con `peonza`; enfermo 0/0/0/0 con `jarabe` | 3880 y 7200; 5880 y 2161; `too_tired` con las dos sin gasto; 5760 en las cuatro y `well`; `not_needed` con Comida llena | Pruebas de `rules` y de API |
| E04-REQ-37, 38 | Cuidado rechazado y cuidado con Objeto sobre un Carogotchi ajeno | Cantidad intacta; `forbidden` | Pruebas de API |
| E04-REQ-39, 40, 41 | Usar una `baya` con 2 unidades | `quantity` 1, `version` +1, `item.used` y `care.performed` con `itemId`; `spend` devuelve guarda y sentencia | Pruebas de API y consulta a D1 |
| E04-REQ-42, 43, 54 | Sin unidades y con el medidor lleno; última unidad desde dos dispositivos, concesión a la vez, `commandId` repetido y medidor llenado a la vez | `no_item` antes que `not_needed`; un éxito y un `state_changed` `no_item`; ninguna unidad perdida; un solo gasto; `not_needed` sin gasto | Pruebas de API con `Store` que intercala |
| E04-REQ-44, 45, 46, 47, 61 | Tocar Comer, Jugar y Curar con y sin Objetos y con la lista sin leer o fallida | Hoja con su título y la opción gratis primero; un toque actúa y cierra; sin Objetos o sin lista actúa directo | Playwright |
| E04-REQ-48, 49, 50, 51, 52 | Usar desde la Mochila: disponible, no disponible, con Huevo y sin unidades | Ficha con «Usar»; diálogo «¿Usar la baya con {nombre}?» con «No» enfocado; `toast` del motivo; «Todavía no puede usarlo»; «Ya no te queda» y lista releída | Playwright |
| E04-REQ-55, 56 | Ejecutar el subconjunto `@ci` | El camino feliz y el rechazo por la API pasan | Playwright y CI |
| E04-REQ-57 | Móvil sobre `preview` | Se gana, se usa y se ve subir el medidor | Persona |

Verify: En `preview`, desde un móvil, se gana un Objeto, se usa sobre el propio Carogotchi, el medidor sube según su efecto y la cantidad baja en 1.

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

- Orden de construcción: segunda historia, tras la 4.1; E06 la necesita para los Regalos.
- Puede ir en paralelo con historias de E03 y E05; no con la 4.1.
- Choca en `packages/contracts/src/carogotchi.ts`, el manejador de `carogotchi.care` (también E05 y E06), `packages/rules/src/care.ts`, `apps/web/src/features/home/`, `policy.ts` y `e2e/support/labels.ts`.
- Adapta las pruebas de navegador de E02 que pulsan Jugar, Comer o Curar cuando ya hay Objetos: ahora se abre la hoja.
- Va en la misma pull request que la 4.1 (D-E04-13).
- Paso de persona: probar en un móvil sobre `preview` que se gana, se usa y se ve el efecto.
