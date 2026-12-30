---
id: 3
type: story
title: "Los Miembros se envían Regalos y Emotes"
parent: epic-visitar-y-ayudar
covers: ["E06-REQ-62", "E06-REQ-63", "E06-REQ-64", "E06-REQ-65", "E06-REQ-66", "E06-REQ-67", "E06-REQ-68", "E06-REQ-69", "E06-REQ-70", "E06-REQ-71", "E06-REQ-72", "E06-REQ-73", "E06-REQ-74", "E06-REQ-75", "E06-REQ-76", "E06-REQ-77", "E06-REQ-78", "E06-REQ-79", "E06-REQ-80", "E06-REQ-81", "E06-REQ-82", "E06-REQ-83", "E06-REQ-84", "E06-REQ-85", "E06-REQ-86", "E06-REQ-87", "E06-REQ-88", "E06-REQ-91"]
okrs: [OKR-3]
invariants: [INV-1, INV-4, INV-5, INV-7, INV-8, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar.md", "_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/arch-epic-objetos-y-mochila.md"]
after: [2, "4.2"]
refined: true
hitl: true
risk: high
---

# Los Miembros se envían Regalos y Emotes

## Description

Cada Miembro regala comida, medicinas y juguetes de su Mochila y envía uno de los seis Emotes, con sus Límites diarios y confirmación antes de regalar.

**Riesgo alto:** se gastan Objetos sin vuelta atrás y dos Mochilas cambian en lotes concurrentes.

## Requirements

- **E06-REQ-62 – Ruta de Regalo:** WHEN un Miembro envía `POST /api/carogotchis/{id}/gift` con `commandId`, `memberId` e `itemId`, el Sistema deberá responder 200 con `serverNow`, `carogotchi`, `transitions`, `interactions` y `applied`.
- **E06-REQ-63 – Regalar comida:** WHEN se regala comida a una cría o adulto despierto con Comida por debajo de 5760, el Sistema deberá aplicar al momento el efecto del Objeto, con tope 5760 también para su Alegría, sin bajar lo que ya esté por encima (D-E06-93), respondiendo `applied` verdadero.
- **E06-REQ-64 – Regalar medicina:** WHEN se regala una medicina a un Carogotchi `sick`, dormido o despierto, el Sistema deberá subir hasta su `healFloor` lo que esté por debajo, dejarlo `well` con el contador a 0 y registrar `carogotchi.recovered` con `{ "by": "gift" }` y quien regala como autor.
- **E06-REQ-65 – Regalar un juguete:** WHEN se regala un juguete a una cría o adulto, dormido o despierto, el Sistema deberá sumar 1 a la pila del dueño sin tocar el Carogotchi y responder `applied` falso.
- **E06-REQ-66 – Regalo que no encaja:** IF el Regalo no encaja con el Carogotchi, THEN el Sistema deberá responder `state_changed` con `reason` `egg` para un Huevo (también con un juguete), `asleep` para comida a un dormido, `not_needed` para comida con Comida en 5760 o más (D-E06-93), esté o no `sick`, o `not_sick` para medicina a un sano.
- **E06-REQ-67 – Sin unidades:** IF el Miembro que regala no tiene ninguna unidad del `itemId`, THEN el Sistema deberá responder `state_changed` con `reason` `no_item` sin cambiar nada.
- **E06-REQ-68 – Objeto desconocido:** IF el `itemId` es desconocido o está retirado, THEN el manejador deberá responder `validation_failed`.
- **E06-REQ-69 – Gasto de la pila:** WHEN se acepta un Regalo, el Sistema deberá restar 1 a la pila del que regala con `spend` de `items` bajo la guarda `itemQuantityAtLeast` en el mismo lote que el efecto, sin que el Objeto pueda devolverse.
- **E06-REQ-70 – Límite de Regalo:** IF el Miembro ya ha hecho 1 Regalo en el Día del Clan y el nuevo tiene unidades y encaja con el Carogotchi, THEN el Sistema deberá responder `daily_limit_reached` sin gastar el Objeto ni cambiar nada, con la guarda `usageBelow` de `usage_type` `gift` en el lote.
- **E06-REQ-71 – Lote del Regalo:** WHEN se acepta un Regalo, el Sistema deberá guardar en un solo lote, con `memberActive` de actor y dueño y además `versionIs` del Carogotchi solo si es comida o medicina (un juguete que coincide con «mandar a descansar» se acepta), el gasto, el efecto o la pila del dueño, las transiciones pendientes (un juguete no guarda ninguna, D-E06-71), el uso, los hechos y el recibo.
- **E06-REQ-72 (OKR-3) – Hecho del Regalo:** WHEN se acepta un Regalo, el Sistema deberá registrar `interaction.gift` con `payload` `{ "itemId", "applied" }`, el autor y su Familia, el dueño y su Familia y el Carogotchi, sin fila en `grants` ni hecho `item.used`.
- **E06-REQ-73 – Enviar un Emote:** WHEN un Miembro envía `POST /api/carogotchis/{id}/emote` con `commandId`, `memberId` y `emoteId` sobre un Carogotchi ajeno visible, Huevo, dormido y mandado a descansar a la vez incluidos, el Sistema deberá responder 200 con `serverNow` e `interactions` sin cambiar nada del Carogotchi.
- **E06-REQ-74 – Seis Emotes fijos:** El paquete `content` deberá declarar en `emotes.json` solo los ids `hola`, `corazon`, `animo`, `risa`, `bien` y `te-echo-de-menos` con los nombres «Hola», «Corazón», «¡Ánimo!», «Risa», «¡Bien!» y «Te echo de menos».
- **E06-REQ-75 – Sin texto libre:** IF el cuerpo de un Emote trae un `emoteId` fuera del enumerado o cualquier texto en su lugar (validado con el cuerpo, antes de la sesión) o un Emote retirado (comprobado en el manejador), THEN el Sistema deberá responder `validation_failed` sin guardar nada.
- **E06-REQ-76 – Límite de Emotes:** WHEN se acepta un Emote, el Sistema deberá guardar en un solo lote, con `memberActive` de ambos y `usageBelow` (`emote`, 5), el uso, `interaction.emote` con `{ "emoteId" }` y el recibo, respondiendo `daily_limit_reached` al sexto del Día del Clan.
- **E06-REQ-77 – Quién puede regalar y enviar:** IF un Regalo o un Emote llega sin sesión, con PIN temporal o sobre un Carogotchi propio, de un retirado o ajeno que descansa, THEN el Sistema deberá responder `unauthenticated`, `forbidden`, `forbidden`, `not_found` o `not_found` respectivamente, sin gastar nada. Con un `memberId` distinto del de la sesión deberá responder `forbidden`, también sin gastar nada.
- **E06-REQ-78 – Mismo `commandId`:** WHEN llega dos veces el mismo Regalo o Emote con el mismo `commandId`, el Sistema deberá devolver la respuesta guardada, con un solo uso, un solo gasto y un solo efecto.
- **E06-REQ-79 – Regalo y Emote en la Visita:** La web deberá ofrecer en la Visita los botones «Regalo» y «Emote» con sus cuadritos (en un Huevo solo «Emote») y, agotado su Límite, mantenerlos visibles con una luna, «Mañana» y el `toast` «Vuelve mañana».
- **E06-REQ-80 – Elegir un regalo:** WHEN alguien toca «Regalo» con usos disponibles, la web deberá abrir un `sheet` «Elige un regalo» con la Mochila de quien visita, con los Objetos que no se pueden regalar ahora desactivados y con su motivo («No tiene hambre», «Está dormido» o «Está sano»), decididos con `meters.food`, la etapa, el sueño y `wellbeing`, no con `help.kinds` solo: la comida mira además que `help.kinds.feed` no sea `not_needed`, que es el tope de D-E06-93.
- **E06-REQ-81 – Mochila vacía:** IF quien visita no tiene ningún Objeto, THEN la web deberá mostrar «No tienes nada que regalar» en la hoja.
- **E06-REQ-82 – Confirmar el Regalo:** WHEN alguien elige un Objeto, la web deberá preguntar en un diálogo «¿Regalar {la baya} a {nombre}?», con el nombre con artículo del Objeto, «Regalar» y «No» (este enfocado) para enviar solo tras «Regalar».
- **E06-REQ-83 – Elegir un Emote:** WHEN alguien toca «Emote» con usos disponibles, la web deberá abrir un `sheet` «Envía un emote» con los 6 iconos y su nombre y enviarlo con un solo toque.
- **E06-REQ-84 – Resultado de regalar y enviar:** WHEN el servidor confirma, la web deberá mostrar el `toast` «Regalo enviado» o «Emote enviado», animar el efecto del Regalo aplicado y, si el Regalo cura, mostrar después «¡{nombre} ya está bien!».
- **E06-REQ-85 – Rechazos del Regalo:** IF un Regalo responde `no_item`, THEN la web deberá mostrar «Ya no te queda» y volver a leer la Mochila.
- **E06-REQ-86 – Iconos originales:** La web deberá pintar con iconos de píxel originales de 16×16 los botones de Ayuda, Regalo, Emote, la luna y los 6 Emotes (mano, corazón, brazo, risa, estrella y carta con corazón), con los mapas de DESIGN.md.
- **E06-REQ-87 – Pruebas de Regalos y Emotes:** Las pruebas de API deberán cubrir la última unidad regalada desde dos dispositivos (el segundo, `no_item`), la comida a un enfermo con el medidor lleno (`not_needed`), el segundo Regalo del día con una baya sobre Comida por debajo de 5760 (D-E06-93), 10 Emotes simultáneos con exactamente 5 aceptados, un juguete regalado mientras el dueño gasta el suyo, el límite de `gift` y `emote`, el reintento, la política de las 6 rutas y que `okr3CrossFamily` cuenta solo Familias distintas y ningún Emote.
- **E06-REQ-88 – Prueba `@ci` del Regalo:** La integración continua deberá ejecutar con la etiqueta `@ci` el caso «regalar una medicina cura y gasta el Objeto».
- **E06-REQ-91 – Regalar desde la Mochila:** La web deberá ofrecer en la ficha de un Objeto de la Mochila el botón «Regalar», que no regala desde ahí: solo muestra «Visita a alguien para regalar» y el botón «Ir al Clan».

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-4` (Sin texto libre entre Miembros), `INV-5` (Sin muerte permanente), `INV-7` (Cada uno cuida lo suyo), `INV-8` (Interacciones con límite), `INV-10` (Estado compartido único)
- Must not change: Las Ayudas de la 6.2 y la concesión y el uso propio de Objetos de E04.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E06-REQ-62, 63, 64 | Baya a una cría con Comida 0 y tirita a un enfermo en 0/0/0/0 dormido | Comida 4320 y `applied` verdadero; 4320 en las cuatro, `well`, contador 0 y `recovered` `by: gift` | Pruebas de API |
| E06-REQ-65, 66, 67, 68 | Pelota a un dormido, pelota y comida a un Huevo, comida a un dormido, tirita a un sano, baya a un enfermo con Comida 7000, sin unidades y `itemId` inventado | Pila del dueño +1 y `applied` falso; `egg`, `asleep`, `not_sick`, `not_needed`, `no_item` y `validation_failed` | Pruebas de API |
| E06-REQ-69, 70, 71, 72, 87 | Última unidad desde dos dispositivos, segundo Regalo del día (baya con Comida por debajo de 5760, D-E06-93) y juguete mientras el dueño gasta el suyo | Un solo gasto, `no_item` o `daily_limit_reached`, incrementos relativos e `interaction.gift` con las Familias | Pruebas de API con el `Store` que intercala |
| E06-REQ-73, 74, 75, 76 | Seis Emotes seguidos, 10 simultáneos, uno a un Huevo y un texto en lugar de `emoteId` | Cinco 200 (también con 10 a la vez) y el sexto `daily_limit_reached`, el Carogotchi intacto y `validation_failed` | Pruebas de API y de contenido |
| E06-REQ-77, 78 | Regalo y Emote sin sesión, propio, de un retirado y el mismo `commandId` dos veces | Rechazos de la matriz sin gastar nada y un solo efecto | Pruebas de API |
| E06-REQ-79, 80, 81, 82 | Visita con Mochila llena, vacía, Huevo y Límite agotado | Hoja «Elige un regalo» con motivos, «No tienes nada que regalar», diálogo con «No» enfocado y «Mañana» | Playwright (`e2e/specs/gifts-emotes.spec.ts`) |
| E06-REQ-83, 84, 85, 86 | Enviar un Emote y regalar cuando otro dispositivo gastó la última | Un toque, «Emote enviado», «Regalo enviado» o «Ya no te queda» y los iconos originales | Playwright y revisión |
| E06-REQ-88 | Subconjunto `@ci` | La medicina regalada cura y la cantidad baja en 1 | Playwright y CI |
| E06-REQ-91 | Tocar «Regalar» en la ficha de un Objeto de la Mochila | «Visita a alguien para regalar» con «Ir al Clan», sin petición ni gasto | Playwright |

Verify: En local, regalar una tirita a un enfermo lo deja `well` y la cantidad baja en 1, un segundo Regalo el mismo día, una baya con Comida por debajo de 5760, responde `daily_limit_reached` y un sexto Emote también.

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
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-objetos-y-mochila/arch-epic-objetos-y-mochila/arch-epic-objetos-y-mochila.md (AD-60 a AD-65)

## Notes

- Orden de construcción: tercera historia; espera a la 6.2 y a la 4.2. E07 y E08 esperan a que esté `built`.
- No va en paralelo con otra historia de E06.
- Choca en `packages/rules/src/care.ts` (`ctx.item`), `features/items`, `features/care`, `features/backpack`, `apps/web/src/features/visit`, `entry.tsx` y `e2e/support/labels.ts`.
- Los mapas de los iconos nuevos viven en DESIGN.md con la leyenda de E03.
- Pasos de persona: aprobar los doce iconos en la hoja de contacto (`pnpm art:sheet`) antes del primer push (D-E06-44).
- Comprobación adicional (riesgo alto): revisar las carreras 3, 4, 6, 7, 11 y 17 del arch-epic antes de fusionar.
- Decisiones de la construcción: D-E06-70 a D-E06-96, en la épica. Los tests de navegador van en `gifts-emotes.spec.ts`, no en `visit.spec.ts`.
