---
id: 9
type: story
title: "Las peticiones repetidas no cuentan dos veces"
parent: epic-entrar-en-el-clan
covers: ["E01-REQ-169", "E01-REQ-170", "E01-REQ-171", "E01-REQ-172", "E01-REQ-173", "E01-REQ-174", "E01-REQ-175", "E01-REQ-176"]
okrs: [OKR-5]
invariants: [INV-1, INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml"]
after: [3]
refined: false
hitl: false
risk: high
---

# Las peticiones repetidas no cuentan dos veces

## Description

Enviar dos veces la misma petición deja el mismo resultado que enviarla una. Ocurre sin que nadie lo pida: el navegador puede reenviar un `POST` cuando el servidor corta una conexión reutilizada.

**Qué cambia:**

- Un «Cambiar PIN» correcto repetido sigue diciendo que ha salido bien.
- «Soy nuevo» repetido no lleva a crear un segundo perfil.
- Un PIN erróneo repetido cuenta una sola vez.
- Renovar la sesión escribe como mucho una vez por minuto.

**Riesgo alto:** cambia el recuento de intentos de PIN y la renovación de sesión de datos de menores del clan.

## Requirements

- **E01-REQ-169 – Cambio de PIN repetido:** WHEN llega otra vez la petición de «Cambiar PIN» que ya cambió el PIN de la sesión, el Sistema deberá responder como el cambio correcto sin contar un fallo ni escribir otro PIN (INV-10).
- **E01-REQ-170 – Marca del cambio:** IF una petición de «Cambiar PIN» no coincide en sesión, id de intento, PIN actual y PIN nuevo con la marca guardada en el lote del último cambio correcto, THEN el Sistema deberá tratarla como una petición nueva, sin responder éxito solo porque el PIN nuevo coincida con el guardado (INV-1).
- **E01-REQ-171 – «Soy nuevo» repetido:** IF «Soy nuevo» recibe `name_taken` y ese nombre no estaba en la lista de perfiles que la web mostró antes del alta, THEN la web deberá mostrar «Puede que ya estés. Busca tu nombre.» con «Elegir perfil».
- **E01-REQ-172 – Id por PIN escrito:** WHEN la web envía un PIN para entrar, verificarlo o cambiarlo, la web deberá acompañarlo de un id aleatorio nuevo por cada PIN escrito, que repite solo si repite esa misma petición.
- **E01-REQ-173 – PIN erróneo repetido:** IF llega otra vez un PIN erróneo con el mismo id, THEN el Sistema deberá responder sin contar otro fallo, comparando y contando en la misma sentencia `UPDATE ... RETURNING` un HMAC con pepper de un prefijo propio, el Miembro o la sesión, la credencial vigente (su sal), el id y el PIN (INV-1, INV-6).
- **E01-REQ-174 – El id no abre nada:** El Sistema deberá comprobar primero la espera y el bloqueo y no deberá dar por repetido un intento solo por su id (INV-1).
- **E01-REQ-175 – Id opcional:** WHILE puedan quedar abiertas páginas anteriores, el Sistema deberá aceptar peticiones de PIN sin el id y contarlas como hasta ahora.
- **E01-REQ-176 (OKR-5) – Renovación acotada:** El Sistema deberá escribir la renovación de una sesión como mucho una vez por minuto y sesión, para que un Miembro que repite peticiones rechazadas no agote las escrituras diarias del Clan.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único)
- Must not change: Las esperas y los bloqueos (E01-REQ-28 a E01-REQ-31); ningún intento de adivinar de más; los comandos de administración cuyas respuestas llevan un código o un PIN temporal siguen sin recibos (AD-6) y se recuperan restableciendo el PIN o emitiendo otro código; las migraciones solo añaden.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-169, 170 | Repetir un cambio correcto; enviar el PIN nuevo como actual con otro id, otra sesión u otro PIN | Éxito sin fallo contado; respuesta de una petición nueva | Pruebas de API |
| E01-REQ-171 | Alta cuya primera respuesta se pierde y cuya repetición recibe `name_taken`; alta con un nombre que ya estaba en la lista | «Puede que ya estés. Busca tu nombre.»; «Ese nombre ya está» | Prueba de navegador |
| E01-REQ-172 a 174 | Repetir un PIN erróneo con su id, también a la vez; otro PIN con el mismo id; el mismo id tras cambiar la credencial; repetir durante una espera | Un solo fallo; fallo contado; fallo contado; `pin_locked` | Pruebas de API contra D1 local |
| E01-REQ-175 | Petición de PIN sin id | Como hasta ahora | Prueba de API |
| E01-REQ-176 (OKR-5) | Muchas peticiones, rechazadas incluidas, en el mismo minuto; otra pasado un minuto | Una escritura de renovación por minuto; la sesión sigue caducando según AD-14 | Pruebas de API con reloj controlado |

Verify: En local, repetir byte a byte un «Cambiar PIN» correcto y un PIN erróneo responde éxito la primera vez y no suma fallos la segunda.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/epic-entrar-en-el-clan.md, section Requirements
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-6 – Comandos idempotentes y límites dentro del lote», «AD-13 – PIN de 4 dígitos con bloqueo progresivo», «AD-14 – Sesiones opacas y dispositivo compartido»)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md (AD-23, AD-25, «Amenazas»), contract.yaml

## Notes

- Decision: 2026-12-27 – decidido por el orquestador; pendiente de revisión del responsable de producto: historia, requisitos y orden (tras la 1.3, antes de la 1.6).
- Diseño antes de construir: la arquitectura de E01 fija dónde se guardan la marca del cambio y el HMAC del intento (columnas nuevas, AD-19), el campo opcional en `contract.yaml` y la enmienda a AD-23 (la reserva compara además de contar).
- Interacción con AD-25: `sessions` sigue sin `versionIs`, porque una renovación puede cambiar su `version` en cualquier momento, ahora como mucho una vez por minuto. Con la renovación acotada, `last_used_at` puede ir hasta un minuto por detrás y una sesión caducar hasta un minuto antes.
