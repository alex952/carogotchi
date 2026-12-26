---
id: 4
type: story
title: "El PIN y la sesión resisten a quien no es su dueño"
parent: epic-entrar-en-el-clan
covers: ["E01-REQ-25", "E01-REQ-28", "E01-REQ-29", "E01-REQ-30", "E01-REQ-31", "E01-REQ-32", "E01-REQ-33", "E01-REQ-34", "E01-REQ-36", "E01-REQ-54", "E01-REQ-55", "E01-REQ-62", "E01-REQ-75", "E01-REQ-84", "E01-REQ-85", "E01-REQ-86", "E01-REQ-87", "E01-REQ-92", "E01-REQ-97", "E01-REQ-100", "E01-REQ-129", "E01-REQ-130"]
okrs: []
invariants: [INV-1, INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml"]
after: [5]
refined: true
hitl: false
risk: high
---

# El PIN y la sesión resisten a quien no es su dueño

## Description

Quien no sabe un PIN se encuentra esperas y bloqueos, los PIN fáciles se rechazan, las sesiones caducan según el dispositivo y las acciones de administración piden el PIN reciente.

**Riesgo alto:** es acceso, sesión y permisos sobre datos de menores del clan.

## Requirements

- **E01-REQ-25 – PIN débil:** IF un PIN elegido es una repetición, una secuencia, un año de 1900 a 2099 o un PIN de la lista de comunes, THEN el Sistema deberá responder `pin_too_weak` sin contar un fallo.
- **E01-REQ-28 – Espera progresiva:** IF un perfil acumula 5 fallos seguidos, THEN el Sistema deberá imponer 15 minutos de espera.
- **E01-REQ-29 – Bloqueo de perfil:** IF un perfil que no es del Administrador del Clan acumula 10 fallos seguidos, THEN el Sistema deberá bloquearlo hasta que un administrador restablezca su PIN.
- **E01-REQ-30 – Espera del Administrador del Clan:** IF el Administrador del Clan acumula 10 fallos seguidos o más, THEN el Sistema deberá imponerle 24 horas de espera tras cada uno, sin bloqueo definitivo.
- **E01-REQ-31 – Intento durante la espera:** IF llega un intento con espera o bloqueo activo, THEN el Sistema deberá responder `pin_locked` sin evaluar el PIN ni sumar un fallo.
- **E01-REQ-32 – Intentos simultáneos:** El Sistema deberá contar cada intento de PIN de forma atómica antes de comprobarlo.
- **E01-REQ-33 – Límite por IP:** IF una IP supera 60 peticiones por minuto en canje de código o inicio de sesión, THEN el Sistema deberá responder `rate_limited` con `details` `{retryAfterSeconds: 60}` antes de mirar ningún perfil, sin guardar la IP.
- **E01-REQ-34 – Sesión personal:** El Sistema deberá caducar la sesión de un dispositivo personal a los 90 días sin uso.
- **E01-REQ-36 – Sesión caducada:** IF la sesión ha caducado, THEN la web deberá pedir el PIN del mismo perfil y volver después a la pantalla de origen.
- **E01-REQ-54 – Dispositivo compartido:** WHILE 2 o más Miembros han entrado con el mismo pase en los últimos 30 días, el Sistema deberá caducar a los 30 minutos sin uso las sesiones de ese dispositivo, incluidas las ya abiertas.
- **E01-REQ-55 – Refresco automático:** IF una petición lleva `X-Refresh: auto`, THEN el Sistema deberá dejar sin renovar la sesión.
- **E01-REQ-62 – PIN reciente para administrar:** IF una acción de administración llega sin un PIN escrito en los últimos 10 minutos, THEN el Sistema deberá responder `pin_required`.
- **E01-REQ-75 – Registro de seguridad:** WHEN ocurre un bloqueo de PIN o un rescate del operador, el Sistema deberá anotarlo en el registro de seguridad solo con ids, tipo e instante.
- **E01-REQ-84 – Espera larga:** IF un perfil acumula del sexto al noveno fallo seguido, THEN el Sistema deberá imponer 60 minutos de espera tras cada uno.
- **E01-REQ-85 – Sesión máxima:** El Sistema deberá caducar la sesión de un dispositivo personal a los 365 días de crearla.
- **E01-REQ-86 – PIN erróneo sin pistas:** IF el PIN es erróneo sin que empiece una espera ni un bloqueo, THEN el Sistema deberá responder `pin_incorrect` sin `details`.
- **E01-REQ-87 – Detalle del bloqueo:** IF un intento inicia o encuentra una espera o un bloqueo, THEN el Sistema deberá responder `pin_locked` con `details` `{reason: "wait", retryAfterSeconds}` o `{reason: "reset", resetBy}`, con `resetBy` `clan` para un administrador y `family` para los demás.
- **E01-REQ-92 – Entrada de Miembro activo:** WHEN se abre una sesión, el Sistema deberá exigir en el mismo lote que el Miembro esté activo.
- **E01-REQ-97 – Textos del PIN:** WHEN una entrada o una elección de PIN falla, la web deberá mostrar el texto de `EXPERIENCE.md` (State Patterns) que corresponde al `code` y a `details`.
- **E01-REQ-100 – Perfil ajeno o inexistente:** IF el perfil pedido no existe, está retirado o es de otra Familia que la del pase, THEN el Sistema deberá responder `not_found` sin contar un intento.
- **E01-REQ-129 – Sin consulta de bloqueo:** La web deberá mostrar la espera a partir de la respuesta de un intento, sin consultar el estado de bloqueo.
- **E01-REQ-130 – 429 del borde:** IF `/api` responde 403 o 429 sin el envoltorio de error, THEN la web deberá tratarlo como `rate_limited`.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único)
- Must not change: Los contratos de entrada y sesión de la historia 5; las operaciones de administración de las historias 2 y 3 anotan en el mismo registro de seguridad.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-25 | Elegir `1111`, `1234`, `1990` | `pin_too_weak` sin `details` ni fallo contado | Prueba de API y app |
| E01-REQ-28, 29, 30, 31, 32, 84 | Fallos 5, 6 a 10 de un Miembro y del Administrador del Clan sembrados; PIN correcto durante la espera; intentos simultáneos | Esperas de 15 y 60 minutos, bloqueo o 24 horas; sin evaluar ni sumar durante ellas | Pruebas de API con reloj controlado y datos inventados |
| E01-REQ-129, 86, 87, 97 | Fallo 1, fallo 5 y fallo 10; reabrir la pantalla e intentar | `pin_incorrect`; `pin_locked` con `details`; la espera sale de la respuesta con su texto | Pruebas de API y app |
| E01-REQ-100, 92 | Id inexistente, retirado y de otra Familia; marcar no activo entre la comprobación y el lote | Mismo `not_found` sin contar; no abre sesión | Pruebas de API con datos inventados |
| E01-REQ-130, 33 | 61 peticiones en un minuto; respuesta 429 sin envoltorio | `rate_limited` con `retryAfterSeconds` 60; la web muestra «Vas muy deprisa. Espera un minuto.» | Prueba de API y app |
| E01-REQ-34, 36, 54, 55, 85 | 91 días sin uso; 366 días; dos Miembros en un dispositivo y 31 minutos; `X-Refresh: auto` | Pide PIN y vuelve al origen; caduca a los 30 minutos; el refresco no renueva | Pruebas de API con reloj controlado y datos inventados |
| E01-REQ-62 | Ruta de prueba con acción de administración 11 minutos después del PIN | `pin_required` | Prueba de API |
| E01-REQ-75 | Provocar una espera y un rescate del operador | Anotaciones solo con ids, tipo e instante | Consulta a D1 |

Verify: En preview, cinco PIN erróneos del Administrador del Clan imponen 15 minutos de espera, `1234` se rechaza y una sesión de dispositivo compartido caduca a los 30 minutos en las pruebas con reloj controlado.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/epic-entrar-en-el-clan.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-13 – PIN de 4 dígitos con bloqueo progresivo», «AD-14 – Sesiones opacas y dispositivo compartido», «AD-11 – Autorización en un solo sitio y denegada por defecto», Consistency conventions; AD-16, AD-22)

## Notes

- Comprobación adicional (riesgo alto): revisión de seguridad del diff de bloqueo y sesión antes de fusionar.
- Assumption: el limitador por IP está disponible en el plan Free; si el primer despliegue muestra que no, se retira E01-REQ-33 con una Decision (columna de arquitectura, Open questions).
- Assumption: los perfiles de Miembro y el segundo perfil de un dispositivo se siembran como datos de prueba; la historia 2 los repite en pantalla.
- Assumption: la ventana de 10 minutos se prueba con una ruta de prueba; la primera acción de administración real llega en la historia 2.
- Decision: 2026-12-26 – product owner: la espera de bloqueo se muestra desde la respuesta a un intento («State Patterns» de EXPERIENCE.md y AD-13).
