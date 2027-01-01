---
id: 3
type: story
title: "El código, el PIN y la sesión resisten a quien insiste"
parent: epic-revision-de-seguridad
covers: ["E11-REQ-14", "E11-REQ-15", "E11-REQ-16", "E11-REQ-17", "E11-REQ-18", "E11-REQ-19", "E11-REQ-20"]
okrs: []
invariants: [INV-1, INV-2, INV-6]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md"]
after: [1, "1.9"]
refined: false
hitl: false
risk: high
---

# El código, el PIN y la sesión resisten a quien insiste

## Description

Se mide cuánto cuesta entrar sin permiso por cada vía y qué puede hacerle a un niño quien abusa del bloqueo, y se prueba el ciclo completo de sesión.

Un PIN de 4 dígitos solo se sostiene por el pase, el bloqueo progresivo y el pepper (AD-12 a AD-14). Esta historia prueba las vías de entrada juntas: código, enlace o código QR de invitación (E12), perfil, PIN, PIN temporal, reactivación y rescate.

**Riesgo alto:** es la puerta de todos los datos del clan.

**Sin refinar (`refined: false`):** se confirma al empezar, con el modelo de amenazas de la 11.1 y lo que E12 haya construido.

## Método y entrega

| Qué | Detalle |
| --- | --- |
| Estándares | Top 10 2021: A07. API 2023: API2 y API6. ASVS 5.0: V6 y V7 |
| Se lee | `apps/api/src/features/clan/` (entrada, códigos, bloqueo, duración de sesión), `apps/api/src/http/` (cookies, PIN reciente, límite), `apps/api/src/platform/cloudflare/client-key.ts`, `packages/contracts/src/pin.ts` y `apps/web/src/features/entry/`. |
| Se ejecuta | Guiones de intentos en paralelo contra la API local con reloj controlado; medida de tiempos de respuesta; recorrido de dos perfiles en un mismo navegador. |
| Herramientas | Vitest, Playwright y un guion propio de medida. |
| Se entrega | La tabla de coste por vía y la de sucesos de sesión; las pruebas que falten. |
| Nivel de agente | Opus para la revisión y los arreglos de riesgo; Haiku para lanzar las medidas. |
| Solo una persona | Nada. Si un hallazgo pide cambiar umbrales, lo decide el responsable de producto. |

## Requirements

- **E11-REQ-14 – Coste de adivinar:** WHEN termina la historia, la revisión deberá tener calculado y medido en local cuántos intentos por hora y por día admite cada vía contra un código y contra un PIN, también repartidos entre direcciones, dispositivos y sesiones.
- **E11-REQ-15 – Sin enumerar:** IF un código, un perfil o un PIN no es válido, THEN el Sistema deberá responder sin dar por el cuerpo, el estado o el tiempo más información que la que aceptan AD-12 y AD-13.
- **E11-REQ-16 – Bloqueo como arma:** WHEN alguien bloquea a propósito el perfil de otro, el Sistema deberá permitir recuperarlo por una vía probada, y la revisión deberá anotar cuánto cuesta el bloqueo, cuánto dura y quién lo deshace.
- **E11-REQ-17 – Fin de la sesión:** WHEN ocurre cualquiera de los sucesos que cierran sesiones según AD-14, el Sistema deberá rechazar desde ese momento la cookie anterior, y nunca deberá aceptar un token que no haya creado él.
- **E11-REQ-18 – Cookies:** El Sistema deberá enviar las cookies de sesión y de pase con los atributos y la duración de AD-12 y AD-14, también al borrarlas.
- **E11-REQ-19 – Dispositivo compartido y recuperación:** WHEN se recorren de principio a fin la tableta compartida, el PIN temporal, la reactivación y el rescate del operador, el Sistema deberá dejar entrar solo al dueño del perfil y con la duración de sesión que le toca.
- **E11-REQ-20 – Invitaciones que resisten:** IF un enlace o un código QR de E12 está adivinado a ciegas, caducado, anulado o ya usado según su diseño, THEN el Sistema deberá no abrir nada ni decir si existió, con un coste de adivinar no menor que el de un Código de Familia.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-2` (Sin registro público), `INV-6` (Datos personales mínimos)
- Must not change: las reglas del juego, los contratos de la API y las pantallas, salvo lo que exija un arreglo; si un arreglo cambia una decisión de producto o de arquitectura, se escala. Ningún detalle de un hallazgo abierto entra en el repositorio, en una pull request ni en los registros de CI.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E11-REQ-14 | Intentos en serie y en paralelo contra un código y un PIN por cada vía | El máximo por hora y por día coincide con lo calculado | Guion con reloj controlado |
| E11-REQ-15 | Código, perfil y PIN válidos e inválidos, 1 000 veces cada uno | Mismo cuerpo y estado donde AD-12 y AD-13 lo piden; tiempos sin diferencia aprovechable | Guion y estadística |
| E11-REQ-16, 19 | Bloquear un perfil y recuperarlo; tableta compartida, PIN temporal, reactivación y rescate | Cada recorrido acaba con el dueño dentro y nadie más | API y Playwright |
| E11-REQ-17, 18 | Guardar la cookie, provocar cada suceso de AD-14 y reenviarla | `unauthenticated` siempre; atributos exactos en `Set-Cookie` | Pruebas de API |
| E11-REQ-20 | Enlaces de E12 al azar, caducados, anulados y repetidos | La misma respuesta en todos; coste de adivinar calculado | Guion con reloj controlado |

Verify: Cada vía de entrada tiene su coste calculado y medido, y cada suceso que cierra sesiones deja inservible la cookie anterior.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-revision-de-seguridad/epic-revision-de-seguridad.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-12, AD-13, AD-14, AD-15 y AD-20)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md (AD-23 a AD-27), section Amenazas
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows

## Notes

- Espera a la 1.9 porque esa historia cambia el recuento de intentos de PIN y la renovación de la sesión: se revisa el código que va a abrir.
- Comprobación adicional (riesgo alto): repetir las medidas de intentos en `preview` dentro de la 11.13, con el limitador real.
