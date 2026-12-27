---
id: 4
type: story
title: "Dos Miembros comparten una Cita en directo"
parent: epic-juntos-en-directo
covers: ["E10-REQ-39", "E10-REQ-40", "E10-REQ-41", "E10-REQ-42", "E10-REQ-43", "E10-REQ-44", "E10-REQ-45", "E10-REQ-46", "E10-REQ-47", "E10-REQ-48", "E10-REQ-49", "E10-REQ-50", "E10-REQ-51", "E10-REQ-52", "E10-REQ-71", "E10-REQ-72", "E10-REQ-73"]
okrs: [OKR-3]
invariants: [INV-1, INV-4, INV-8, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/arch-epic-juntos-en-directo.md", "_bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis.md"]
after: [3]
refined: false
hitl: true
risk: high
---

# Dos Miembros comparten una Cita en directo

## Description

Si los dos dueños están conectados y visibles, quien visita puede invitar a una cita en directo. La otra persona acepta o no en 60 s y, si acepta, la Cita se resuelve con el comando y el Límite de E07 y los dos ven la misma escena con el retraso del aviso. Cualquier resultado negativo se lee «Ahora no puede».

**Riesgo alto:** tiempo real entre dos dispositivos de menores sobre un comando que gasta un Límite.

El detalle de las pantallas queda aplazado hasta que E07 y E08 estén construidas, porque dependen de la escena de Cita y de la Visita tal como queden.

**Sin confirmar (`refined: false`):** la historia está escrita completa, pero no se construye hasta que el resultado del spike 10.1 y lo construido en E07 y E08 la confirmen.

## Requirements

- **E10-REQ-39 – Botón «Cita en directo»:** WHILE los dos dueños figuran como conectados, la web deberá mostrar en la Visita el botón «Cita en directo» junto a «Cita».
- **E10-REQ-40 – Enviar la invitación:** WHEN quien visita envía `invite { toMemberId, carogotchiId, withCarogotchiId }`, el Sistema deberá devolverle siempre un acuse `invite` con un `inviteId` y entregar a la persona invitada, solo si puede recibirla, `invite { inviteId, fromMemberId, carogotchiId, withCarogotchiId, expiresAt }` con una caducidad de 60 s, guardada solo en la memoria de la sala (en el adjunto de la conexión si 10.1 no confirma que la memoria sobrevive).
- **E10-REQ-41 – Esperar respuesta:** WHEN quien invita ha enviado la invitación, la web deberá mostrar «Esperando a {nombre}…» con «Cancelar», que envía `inviteCancel { inviteId }` y vuelve a la Visita sin enviar el comando de Cita.
- **E10-REQ-42 – Banda de invitación:** WHEN llega una invitación, la web deberá mostrar la banda «{nombre} te invita a una cita» con «¡Vamos!» y «Ahora no», como región viva y utilizable con teclado.
- **E10-REQ-43 – Rechazo uniforme:** IF la invitación no puede entregarse (la otra persona no está conectada, está oculta, su Familia no muestra la presencia, hay una pendiente o se supera el límite), se rechaza, caduca o se cancela, THEN el Sistema deberá enviar a quien invitó solo `inviteResult { inviteId, accepted: false }`, sin motivo y al cumplirse los 60 s.
- **E10-REQ-44 – Un solo texto de rechazo:** IF quien invitó recibe `inviteResult { accepted: false }`, THEN la web deberá mostrar «Ahora no puede» y dejar disponible la Cita normal.
- **E10-REQ-45 – Invitaciones acotadas:** IF una persona con una invitación pendiente, una pareja con una pendiente o quien ya ha invitado en el último minuto envía otra, THEN el Sistema deberá descartarla sin entregarla, guardarla ni mostrarla en el Muro.
- **E10-REQ-46 – Aceptar resuelve la Cita normal:** WHEN quien invitó recibe `inviteResult { accepted: true }`, la web deberá enviar `POST /api/carogotchis/{id}/date` de E07 con el campo opcional `inviteId`, con las mismas reglas, el mismo Límite diario de quien invita y sin puntos de Amistad de más.
- **E10-REQ-47 (OKR-3) – La Cita en directo cuenta como Cita:** WHEN se acepta el comando de Cita con `inviteId`, el Sistema deberá registrar `interaction.date` igual que en la Cita asíncrona, de modo que sume en `okr3CrossFamily`.
- **E10-REQ-48 – La misma escena:** WHEN se publica el `notice` de esa Cita con su `inviteId`, la web deberá reproducir en los dos móviles la escena de Cita de E07 con los datos leídos por HTTP, con el retraso del aviso (objetivo que mide el spike: percentil 95 de 2 s) y respetando «Menos movimiento».
- **E10-REQ-49 – Cita en directo rechazada:** IF la Cita aceptada se rechaza (Límite agotado o Carogotchi dormido, entre otros motivos de E07), THEN la web de quien invitó deberá mostrar el motivo de E07 y enviar `inviteCancel { inviteId }`.
- **E10-REQ-50 – Pruebas de la invitación:** Las pruebas de API deberán cubrir en workerd la entrega de la invitación, la aceptación, el mismo resultado negativo a los 60 s en cada caso de rechazo, la segunda invitación de la pareja, la de antes de un minuto y una respuesta o cancelación de quien no corresponde.
- **E10-REQ-51 – Prueba `@ci` de la Cita en directo:** La integración continua deberá ejecutar en `e2e/specs/live-date.spec.ts`, con la etiqueta `@ci`, «dos Miembros ven la misma Cita en directo» con dos contextos de navegador.
- **E10-REQ-52 – Dos casas, dos móviles:** Una persona deberá comprobar en `preview`, con dos móviles en casas distintas, que los dos Miembros ven la misma Cita con el retraso del aviso.
- **E10-REQ-71 – Cada respuesta, de quien corresponde:** IF llega un `inviteAnswer` de alguien que no es la persona invitada o un `inviteCancel` de alguien que no invitó, THEN el Sistema deberá ignorarlo.
- **E10-REQ-72 – Invitación desconocida:** IF llega un mensaje con un `inviteId` que la web no conoce, THEN la web deberá ignorarlo.
- **E10-REQ-73 – Cancelar o retirar la invitación:** WHEN quien invitó envía `inviteCancel` de una invitación entregada, el Sistema deberá enviar a la persona invitada `inviteResult { inviteId, accepted: false }`, que su web muestra como «Ahora no puede».

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-4` (Sin texto libre entre Miembros), `INV-8` (Interacciones con límite), `INV-10` (Estado compartido único)
- Must not change: Las reglas, los puntos y el Límite de la Cita de E07; `inviteId` no cambia el resultado.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E10-REQ-39 | Dueño conectado y visible, desconectado u oculto | «Cita en directo» solo en el primer caso; «Cita» siempre como en E07 | Playwright |
| E10-REQ-40, 41, 42 | Invitar, cancelar y aceptar con teclado | Invitación con caducidad de 60 s; «Esperando a {nombre}…»; tras «Cancelar» sale `inviteCancel` y no hay comando; banda con «¡Vamos!» y «Ahora no» | Playwright y pruebas en workerd |
| E10-REQ-43, 44, 45 | No conectada, oculta, Familia sin presencia, con invitación pendiente, segunda antes de 60 s, «Ahora no», silencio y cancelación | En todos, `inviteResult` falso a los 60 s sin motivo y «Ahora no puede»; nada guardado ni en el Muro | Pruebas en workerd y Playwright |
| E10-REQ-46, 47 | Aceptar entre «Olivo Uno» y «Olivo Dos» | Un `interaction.date` con un uso del Límite de quien invita, los mismos puntos y suma en `okr3CrossFamily` | Pruebas de API |
| E10-REQ-48 | Aceptar y observar los dos móviles, con y sin «Menos movimiento» | La misma escena en los dos, con el retraso del aviso | Playwright y revisión en móvil |
| E10-REQ-49, 73 | Aceptar con el Límite agotado o el Carogotchi dormido | Motivo de E07 para quien invitó, `inviteCancel` y «Ahora no puede» para la otra persona | Playwright |
| E10-REQ-71, 72 | Respuesta o cancelación de un tercero y un `inviteId` desconocido | Sin efecto | Pruebas en workerd y Playwright |
| E10-REQ-50, 51, 52 | Suite en workerd, `@ci` y dos móviles en casas distintas | Todo en verde y la misma Cita vista en los dos | CI y persona |

**Verify:** En `preview`, con dos móviles en casas distintas, una invitación aceptada muestra la misma escena de Cita en los dos y la Cita gasta el Límite diario de quien invitó.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/epic-juntos-en-directo.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#accessibility-floor
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/visita.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-8, AD-18 y AD-20)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/arch-epic-juntos-en-directo.md (AD-123 y AD-127)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-juntos-en-directo/arch-epic-juntos-en-directo/contract.yaml

## Notes

- Orden de construcción: cuarta y última entrada, tras la 10.3.
- Choca en la Visita y la escena de Cita, los avatares, `contracts/src/interactions.ts`, `features/friendship`, la tabla de rutas y `e2e/support/labels.ts`.
- Pasos de persona: dos móviles en casas distintas.
- Assumption: «conectados y visibles» es figurar en `online`, así que las dos Familias deben tener la presencia encendida.
- La sala no lee D1: el mensaje `invite` nombra a la persona invitada con `toMemberId` y el comando de Cita valida todo en el servidor. Una invitación con datos falsos solo produce una banda que no lleva a nada.
- Aplazado al nuevo refinamiento, con E07 y E08 construidas: que quien vio la Cita en directo no la vuelva a ver en «Mientras no estabas», cuánto espera la persona invitada tras aceptar (valor de trabajo: 20 s) y cuánto tiempo se puede cancelar una invitación aceptada.
- Aplazado al spike 10.1: que las invitaciones puedan vivir en la memoria de la sala; si no, pasan al adjunto de la conexión.
