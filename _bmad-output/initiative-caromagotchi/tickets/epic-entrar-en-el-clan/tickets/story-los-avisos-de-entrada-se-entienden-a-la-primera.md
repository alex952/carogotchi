---
id: 7
type: story
title: "Los avisos de entrada se entienden a la primera"
parent: epic-entrar-en-el-clan
covers: ["E01-REQ-152", "E01-REQ-153", "E01-REQ-154", "E01-REQ-155", "E01-REQ-156", "E01-REQ-157", "E01-REQ-158", "E01-REQ-159", "E01-REQ-160", "E01-REQ-161"]
okrs: []
invariants: [INV-1, INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#voice-and-tone"]
after: [4]
refined: true
hitl: true
risk: high
---

# Los avisos de entrada se entienden a la primera

## Description

La entrada avisa de los intentos que quedan antes de una espera, explica la sesión caducada, rechaza un PIN fácil a la primera y muestra la falta de conexión con un icono. Modifica lo construido en las historias 1.5 y 1.4. No añade rutas ni migraciones.

**Riesgo alto:** cambia las respuestas de entrada y de sesión, que protegen el acceso a datos de menores del clan, y mueve la regla de PIN débil que usa el servidor.

## Requirements

- **E01-REQ-152 – Aviso antes de la espera:** WHEN un Miembro falla al entrar un PIN ya contado y faltan 2 intentos o 1 para la espera, el Sistema deberá responder `pin_incorrect` con `details` `{attemptsLeft}` igual a ese número, tomado de la reserva atómica del intento (INV-1, INV-10).
- **E01-REQ-153 – Sin aviso en otro caso:** IF una respuesta no es la de un PIN erróneo ya contado al entrar con 2 intentos o 1 antes de la espera, THEN el Sistema deberá responder sin `attemptsLeft` (INV-1, INV-6).
- **E01-REQ-154 – Texto del aviso:** WHEN `/api` responde `pin_incorrect` con `attemptsLeft`, la web deberá mostrar «Prueba otra vez. Te quedan 2 intentos» o, si vale 1, «Prueba otra vez. Te queda 1 intento», y desplazar la pantalla sin transición hasta el mensaje.
- **E01-REQ-155 – Sesión caducada explicada:** WHEN la web devuelve a una persona a la pantalla de PIN tras un `unauthenticated` con `details` `{reason: "expired"}`, la web deberá mostrar encima del teclado «Ha pasado mucho tiempo. Escribe tu PIN otra vez» (INV-1).
- **E01-REQ-156 – Pista de PIN fácil:** WHILE la web pide elegir un PIN nuevo, también en «Cambiar PIN» de «Yo», la web deberá mostrar «No vale 1234, 1111 ni un año».
- **E01-REQ-157 – PIN débil a la primera:** WHEN una persona escribe por primera vez un PIN nuevo débil, la web deberá mostrar «Muy fácil. Elige otro.» sin pedir repetirlo ni enviarlo al Sistema (INV-6).
- **E01-REQ-158 – Una sola regla de PIN débil:** El Sistema deberá decidir si un PIN es débil con una única función pura de `packages/contracts`, usada por la web y por el servidor, con la autoridad en el servidor (INV-1, INV-10).
- **E01-REQ-159 – Banda sin conexión con icono:** IF no hay conexión, THEN la web deberá mostrar la banda «No hay conexión» con un icono de señal tachada que se entienda sin leer (INV-10).
- **E01-REQ-160 – Sin conexión sin atenuar:** WHILE no hay conexión, la web deberá mostrar las acciones desactivadas con el estilo desactivado de `DESIGN.md`, sin atenuar la pantalla (INV-10).
- **E01-REQ-161 – Sesión caducada distinguida:** IF una acción que exige sesión recibe una sesión que existe pero ha superado uno de sus límites de vida, THEN el Sistema deberá responder `unauthenticated` con `details` `{reason: "expired"}`, y sin `details` en cualquier otro `unauthenticated` (INV-1, INV-6).

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único)
- Must not change: La escalera de esperas, los límites de vida de la sesión ni la lista de PIN débiles de la historia 4. Las respuestas solo suman los `details` de E01-REQ-152 y E01-REQ-161.
- Fuera de alcance: «Soy nuevo», «Yo» y «Cambiar PIN», que construye la historia 2. E01-REQ-156 y E01-REQ-157 quedan enteros aquí: la pantalla y el componente de elegir PIN que hace esta historia son los que reutilizan «Soy nuevo» y «Cambiar PIN», y allí se comprueban.
- El aviso de intentos es solo de la entrada: el PIN escrito dentro de una sesión no lo lleva.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-152, 153 | Fallar el PIN al entrar de 1 a 5 veces; 9 entradas erróneas a la vez; perfil inexistente, retirado o de otra Familia; intento en espera; PIN cambiado mientras se abre la sesión | `attemptsLeft` 2 y 1 solo en los fallos tercero y cuarto; `pin_locked` en el quinto; ninguna otra respuesta lo lleva | Pruebas de API con reloj controlado y datos inventados |
| E01-REQ-154 | Fallar el PIN tres y cuatro veces, también a 320 px con el texto al 200 % | «Prueba otra vez. Te quedan 2 intentos» y «Prueba otra vez. Te queda 1 intento», a la vista | App |
| E01-REQ-161 | Sesión sin uso 91 días; 366 días; dispositivo compartido y 31 minutos; frente a sin cookie, token desconocido, cambio de rol, sesiones cerradas, PIN restablecido, salida y entrada posterior sembrados | `details` `{reason: "expired"}` solo en las tres primeras; sin `details` en el resto | Pruebas de API con reloj controlado y datos inventados |
| E01-REQ-155 | Caducar la sesión con la aplicación abierta, al volver a ella y al enviar una acción; cerrarla borrando la fila | Con caducidad, «Ha pasado mucho tiempo. Escribe tu PIN otra vez» encima del teclado; cerrada, sin la línea | App |
| E01-REQ-156, 157, 158 | Elegir `1234` con un PIN temporal; enviar `1234` directamente a la API | Pista visible; «Muy fácil. Elige otro.» a la primera, sin petición ni «Otra vez»; la API responde `pin_too_weak`; una sola lista, en `packages/contracts` | App, pruebas de API y revisión del código |
| E01-REQ-159, 160 | Cortar la conexión en la entrada | Banda con el icono de señal tachada; acciones desactivadas con el estilo de `DESIGN.md`; nada atenuado y el teclado no se mueve | App y revisión visual |

Verify: En preview, en un móvil, el tercer PIN erróneo dice cuántos intentos quedan, `1234` se rechaza al escribirlo la primera vez y sin conexión se ve la banda con icono sin atenuar la pantalla; la sesión caducada se comprueba con las pruebas en navegador.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/epic-entrar-en-el-clan.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#voice-and-tone
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-13 – PIN de 4 dígitos con bloqueo progresivo», «AD-14 – Sesiones opacas y dispositivo compartido», Consistency conventions; AD-16, AD-22)

## Notes

- Comprobación adicional (riesgo alto): revisión de seguridad del diff de las respuestas de entrada y sesión antes de fusionar.
- Solo una persona: prueba en un móvil sobre `preview`.
- El comando de siembra ejecuta el módulo criptográfico en Node sin compilar: la importación de la regla compartida tiene que resolverse también allí (AD-27).
- El icono de sin conexión es arte provisional (`DESIGN.md`).
- Decision: 2026-12-26 – product owner: aprueba esta historia para construirla antes de la 1.2.
- La pista de tests escribe en `apps/api/test/entry-notices/**` y `e2e/specs/entry-notices.spec.ts` y actualiza estas pruebas de historias anteriores:
  - `pin_incorrect` sin `details` en los fallos tercero y cuarto: `expectIncorrect` en `apps/api/test/support/pin-session.ts`, sus usos en `apps/api/test/pin-session/ladder.test.ts` (escalera y vuelta a empezar tras una espera) y la fila «Wrong PIN, failures 1 to 4» de `apps/api/test/CONTRACTS-1.4.md`.
  - Sesión caducada sin `details`: `expectExpired` en `apps/api/test/pin-session/session-lifetime.test.ts`, que usan sus pruebas de caducidad (entre ellas «answers as one that does not exist»), y la línea «An expired session answers 401» de `apps/api/test/CONTRACTS-1.4.md`.
  - PIN débil rechazado tras la segunda escritura: la prueba «says so and starts the choice again» de `e2e/specs/pin-session.spec.ts` usa `chooseTwice(page, '1234')`, que espera «Otra vez»; también el comentario de `weakPin` en `e2e/support/labels.ts`.
  - Pantalla de sesión caducada: las pruebas de E01-REQ-36 en `e2e/specs/pin-session.spec.ts` (`expectPinOfTheSameProfile`) no miran la línea nueva; hay que añadirla.
  - Sin conexión: las pruebas de E01-REQ-41 en `e2e/specs/entry.spec.ts` y `e2e/specs/pin-session.spec.ts` solo miran el texto de la banda y el teclado; hay que añadir el icono y que nada se atenúa.
  - `isWeakPin` cambia de sitio: `apps/api/test/support/seams.ts`. La prueba unitaria `apps/api/src/features/clan/crypto.unit.test.ts` es de la pista de implementación.
