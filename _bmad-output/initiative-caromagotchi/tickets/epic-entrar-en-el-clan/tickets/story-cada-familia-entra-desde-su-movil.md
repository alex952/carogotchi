---
id: 2
type: story
title: "Cada Familia entra desde su móvil"
parent: epic-entrar-en-el-clan
covers: ["E01-REQ-15", "E01-REQ-37", "E01-REQ-42", "E01-REQ-43", "E01-REQ-44", "E01-REQ-45", "E01-REQ-46", "E01-REQ-47", "E01-REQ-48", "E01-REQ-49", "E01-REQ-50", "E01-REQ-51", "E01-REQ-52", "E01-REQ-53", "E01-REQ-56", "E01-REQ-57", "E01-REQ-58", "E01-REQ-59", "E01-REQ-60", "E01-REQ-61", "E01-REQ-101", "E01-REQ-102", "E01-REQ-103", "E01-REQ-104", "E01-REQ-131", "E01-REQ-132", "E01-REQ-133", "E01-REQ-146", "E01-REQ-149", "E01-REQ-150", "E01-REQ-152", "E01-REQ-153", "E01-REQ-154", "E01-REQ-155", "E01-REQ-156", "E01-REQ-157", "E01-REQ-158", "E01-REQ-159", "E01-REQ-160"]
okrs: [OKR-1]
invariants: [INV-1, INV-2, INV-4, INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns"]
after: [4]
refined: true
hitl: true
risk: high
---

# Cada Familia entra desde su móvil

## Description

El Administrador del Clan crea Familias, reparte sus códigos y designa administradores; cada persona crea su perfil con «Soy nuevo», cuida sus datos en «Yo» y comparte dispositivo sin usar el perfil de otra. Una persona prueba con dos móviles y un dispositivo compartido.

**Riesgo alto:** es acceso, sesión y permisos sobre datos de menores del clan.

## Requirements

- **E01-REQ-15 – Permiso insuficiente:** IF el actor no tiene permiso para una acción, THEN el Sistema deberá responder `forbidden` sin cambiar datos.
- **E01-REQ-37 – Cambio sensible:** WHEN cambia el rol de un Miembro, el Sistema deberá borrar todas sus sesiones en el mismo lote.
- **E01-REQ-42 – Crear Familia:** WHEN el Administrador del Clan crea una Familia, el Sistema deberá emitir su Código de Familia y mostrarlo completo una sola vez con la acción «Copiar».
- **E01-REQ-43 – Código de sustitución:** WHEN el Administrador del Clan emite otro código para una Familia, el Sistema deberá sustituir el vigente, mostrarlo una sola vez y conservar los pases ya concedidos.
- **E01-REQ-44 – Anular código:** WHEN el Administrador del Clan anula un código, el Sistema deberá invalidar el código y marcar como anulados, sin borrarlos, todos los pases de dispositivo de esa Familia.
- **E01-REQ-45 – Códigos solo del Administrador del Clan:** IF alguien que no es el Administrador del Clan intenta emitir, sustituir o anular un Código de Familia, THEN el Sistema deberá responder `forbidden`.
- **E01-REQ-46 – Cerrar sesiones de una Familia:** WHEN el Administrador del Clan cierra las sesiones de una Familia, el Sistema deberá borrar todas las sesiones de sus Miembros.
- **E01-REQ-47 – Perfil nuevo:** WHEN una persona con pase vigente toca «Soy nuevo» e indica nombre, avatar y un PIN válido dos veces, el Sistema deberá crear un Miembro con rol `member` en esa Familia y abrir su sesión.
- **E01-REQ-48 – Sin pase no hay perfil:** IF una petición de perfil llega sin un pase de dispositivo vigente, THEN el Sistema deberá rechazarla.
- **E01-REQ-49 – Nombre no válido:** IF un nombre visible no tiene de 1 a 12 letras, números, espacios, guiones o apóstrofos, THEN el Sistema deberá rechazarlo.
- **E01-REQ-50 – Nombre repetido:** IF el nombre visible ya lo usa un Miembro activo de la Familia, THEN el Sistema deberá responder `name_taken` sin guardar cambios.
- **E01-REQ-51 – Familia llena:** IF la Familia ya tiene 12 Miembros activos, THEN el Sistema deberá responder `family_full` sin crear el alta.
- **E01-REQ-52 (OKR-1) – Alta medible:** WHEN se crea un Miembro, el Sistema deberá guardar su Familia y el instante de alta para calcular las Familias activas.
- **E01-REQ-53 – Designar administradores:** WHEN el Administrador del Clan designa o retira a un Administrador de Familia, el Sistema deberá cambiar su rol.
- **E01-REQ-56 – Un perfil por navegador:** WHEN alguien entra con otro perfil en el mismo navegador, el Sistema deberá cerrar la sesión anterior.
- **E01-REQ-57 – Otra familia:** WHEN una persona toca «Otra familia», el Sistema deberá borrar la sesión de ese navegador.
- **E01-REQ-58 – Mis datos:** WHEN un Miembro cambia en «Yo» su nombre visible o su avatar, el Sistema deberá guardar el cambio y mostrarlo en la lista de perfiles.
- **E01-REQ-59 – Cambiar mi PIN:** WHEN un Miembro cambia su PIN tras escribir el actual, el Sistema deberá conservar solo la sesión en curso.
- **E01-REQ-60 – PIN dentro de la sesión:** IF un Miembro falla 5 veces seguidas el PIN pedido dentro de una sesión, THEN el Sistema deberá cerrar esa sesión.
- **E01-REQ-61 – Menos movimiento:** WHEN un Miembro activa «Menos movimiento», la web deberá guardar la preferencia solo en el dispositivo.
- **E01-REQ-101 – Confirmar anulación:** WHEN el Administrador del Clan pide anular un código, la web deberá mostrar un diálogo con la consecuencia en una frase y el botón seguro enfocado.
- **E01-REQ-102 – Pedir el PIN:** WHEN el servidor responde `pin_required`, la web deberá pedir «Escribe tu PIN para seguir» y continuar la acción al acertar.
- **E01-REQ-103 – Sin permiso en la web:** IF una persona abre una ruta sin permiso, THEN la web deberá mostrar «Aquí no se puede pasar» con un botón a Casa.
- **E01-REQ-104 – Movimiento reducido:** WHILE está activo «Menos movimiento» o `prefers-reduced-motion`, la web deberá mostrar las pantallas sin bucles ni transiciones.
- **E01-REQ-131 – Fila ancla de la Familia:** WHEN un lote ocupa una plaza de una Familia, el Sistema deberá incrementar en ese lote la `version` de la fila de la Familia junto a la guarda de 12 activos.
- **E01-REQ-132 – Historial de dispositivo compartido:** WHEN se canjea un código en un dispositivo con la cookie de un pase anulado o liberado, el Sistema deberá dar al pase nuevo el historial de dispositivo compartido del anterior.
- **E01-REQ-133 – Código visible una vez:** WHILE una Familia tiene un código vigente, la web deberá mostrar al Administrador del Clan «Código activo» sin el código.
- **E01-REQ-146 – Registro de administración de Familias:** WHEN se crea una Familia, se emite o anula un código, se cierran sus sesiones o se designa un administrador, el Sistema deberá anotarlo en el registro de seguridad solo con ids, tipo e instante.
- **E01-REQ-149 – Pase liberado:** WHEN una persona toca «Otra familia», el Sistema deberá marcar como liberado, sin borrarlo, el pase de dispositivo.
- **E01-REQ-150 – Pase liberado sin acceso:** IF una petición presenta un pase liberado, THEN el Sistema deberá tratarla como la de un dispositivo sin pase vigente.
- **E01-REQ-152 – Aviso antes de la espera:** WHEN un Miembro falla al entrar un PIN ya contado y faltan 2 intentos o 1 para la espera, el Sistema deberá responder `pin_incorrect` con `details` `{attemptsLeft}` igual a ese número, tomado de la reserva atómica del intento (INV-1, INV-10).
- **E01-REQ-153 – Sin aviso en otro caso:** IF una respuesta no es la de un PIN erróneo ya contado al entrar con 2 intentos o 1 antes de la espera, THEN el Sistema deberá responder sin `attemptsLeft` (INV-1, INV-6).
- **E01-REQ-154 – Texto del aviso:** WHEN `/api` responde `pin_incorrect` con `attemptsLeft`, la web deberá mostrar «Prueba otra vez. Te quedan 2 intentos» o, si vale 1, «Prueba otra vez. Te queda 1 intento».
- **E01-REQ-155 – Sesión caducada explicada:** WHEN la web devuelve a una persona a la pantalla de PIN porque su sesión ha caducado, la web deberá mostrar encima del teclado «Ha pasado mucho tiempo. Escribe tu PIN otra vez» (INV-1).
- **E01-REQ-156 – Pista de PIN fácil:** WHILE la web pide elegir un PIN nuevo, también en «Cambiar PIN» de «Yo», la web deberá mostrar «No vale 1234, 1111 ni un año».
- **E01-REQ-157 – PIN débil a la primera:** WHEN una persona escribe por primera vez un PIN nuevo débil, la web deberá mostrar «Muy fácil. Elige otro.» sin pedir repetirlo ni enviarlo al Sistema (INV-6).
- **E01-REQ-158 – Una sola regla de PIN débil:** El Sistema deberá decidir si un PIN es débil con una única función pura de `packages/contracts`, usada por la web y por el servidor, con la autoridad en el servidor (INV-1, INV-10).
- **E01-REQ-159 – Banda sin conexión con icono:** IF no hay conexión, THEN la web deberá mostrar la banda «No hay conexión» con un icono que se entienda sin leer (INV-10).
- **E01-REQ-160 – Sin conexión sin atenuar:** WHILE no hay conexión, la web deberá mostrar las acciones desactivadas con el estilo desactivado de `DESIGN.md`, sin atenuar la pantalla (INV-10).

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-2` (Sin registro público), `INV-4` (Sin texto libre entre Miembros), `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único)
- Must not change: Las reglas de sesión y bloqueo de la historia 4. La respuesta de entrada solo suma `attemptsLeft` (E01-REQ-152).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-101, 133, 42, 43, 44, 45 | Crear Familia, emitir otro y anular como Administrador del Clan; intentarlo como Administrador de Familia | Código visto una vez y luego «Código activo»; el pase sigue tras sustituir y queda anulado tras anular, con diálogo; `forbidden` | App y pruebas de API |
| E01-REQ-103, 15, 46 | Cerrar las sesiones de una Familia; abrir como Miembro una ruta de administración | Sus Miembros vuelven al PIN; `forbidden` y «Aquí no se puede pasar» | Pruebas de API y app |
| E01-REQ-131, 47, 48, 49, 50, 51 | «Soy nuevo» correcto; sin pase; nombre de 13; repetido; miembro 13; dos altas por la última plaza | Perfil y sesión; rechazos con `name_taken` y `family_full`; solo entra una y la `version` de la Familia sube en el mismo lote | App y pruebas de API |
| E01-REQ-52 | Crear un Miembro y consultar su fila | Familia e instante de alta guardados | Prueba de API |
| E01-REQ-146 | Crear una Familia, emitir, anular, cerrar sesiones y designar | Cada operación anotada solo con ids, tipo e instante | Consulta a D1 |
| E01-REQ-37, 53 | Designar un Administrador de Familia con sesión abierta | Rol cambiado y sesiones borradas; vuelve a escribir su PIN | Pruebas de API |
| E01-REQ-132, 56, 57, 149, 150 | Cambiar de perfil; «Otra familia» en un dispositivo compartido; pedir la lista de perfiles, un alta y una entrada con el pase liberado; canjear otro código; repetirlo tras anular | Sesión anterior cerrada; sin sesión; el pase sigue en D1 marcado como liberado y no da acceso; el dispositivo sigue siendo compartido | Pruebas de API con reloj controlado y consulta a D1 |
| E01-REQ-104, 58, 59, 60, 61 | Cambiar nombre, avatar y PIN; 5 fallos al escribir el PIN actual; activar «Menos movimiento» | Cambios visibles; queda solo la sesión actual o se cierra; preferencia local y sin transiciones | App y pruebas de API |
| E01-REQ-102 | Acción de administración 11 minutos después del PIN | Teclado «Escribe tu PIN para seguir» y la acción continúa | Prueba de API y app |
| E01-REQ-152, 153 | Fallar el PIN al entrar de 1 a 5 veces; 9 entradas erróneas a la vez; perfil ajeno; intento en espera; PIN erróneo en «Yo»; PIN cambiado mientras se abre la sesión | `attemptsLeft` 2 y 1 solo en los fallos tercero y cuarto al entrar; `pin_locked` en el quinto; ninguna otra respuesta lo lleva | Pruebas de API con reloj controlado |
| E01-REQ-154 | Fallar el PIN tres y cuatro veces en la pantalla | «Prueba otra vez. Te quedan 2 intentos» y «Prueba otra vez. Te queda 1 intento» | App |
| E01-REQ-155 | Caducar la sesión con la aplicación abierta | Pantalla de PIN del mismo perfil con «Ha pasado mucho tiempo. Escribe tu PIN otra vez» encima del teclado | App |
| E01-REQ-156, 157, 158 | Elegir `1234` con PIN temporal, en «Soy nuevo» y en «Cambiar PIN»; enviar `1234` directamente a la API | Pista visible; «Muy fácil. Elige otro.» a la primera, sin petición ni «Otra vez»; la API responde `pin_too_weak`; una sola lista en `packages/contracts` | App, pruebas de API y revisión del código |
| E01-REQ-159, 160 | Cortar la conexión en la entrada y en «Yo» | Banda con icono; acciones desactivadas con el estilo de `DESIGN.md`; nada atenuado | App y revisión visual |

Verify: Con dos Familias creadas, dos personas crean perfil en sus móviles con sus códigos; un dispositivo compartido sigue siéndolo tras anular su código y canjear el nuevo, y también tras «Otra familia»; anular deja fuera los pases.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/epic-entrar-en-el-clan.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#layout--spacing
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#voice-and-tone
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#uj-1--una-familia-entra-en-el-juego
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-11 – Autorización en un solo sitio y denegada por defecto», «AD-12 – Código de Familia y pase de dispositivo», «AD-13 – PIN de 4 dígitos con bloqueo progresivo», «AD-14 – Sesiones opacas y dispositivo compartido», Consistency conventions; AD-6, AD-15, AD-16)

## Notes

- Comprobación adicional (riesgo alto): prueba manual con dos móviles y un dispositivo compartido antes de dar la historia por hecha.
- Decision: 2026-12-26 – product owner: solo el Administrador del Clan emite, sustituye y anula Códigos de Familia.
- Decision: 2026-12-26 – product owner: un pase anulado se marca y no se borra, para que el dispositivo siga contando como compartido (AD-14).
- Decision: 2026-12-26 – product owner: el pase nuevo hereda el historial leyendo la cookie del pase anulado al escribir el código nuevo («AD-12 – Código de Familia y pase de dispositivo»).
- Decision: 2026-12-26 – product owner: un Miembro cambia su PIN desde «Yo» («Information Architecture» de EXPERIENCE.md).
- Decision: 2026-12-26 – product owner: «Otra familia» libera el pase en lugar de borrarlo, para que el dispositivo siga contando como compartido («AD-14 – Sesiones opacas y dispositivo compartido»).
- Los avatares son el conjunto predefinido de la historia 5.
- Decision: 2026-12-26 – product owner: desde el tercer PIN erróneo seguido el mensaje dice cuántos intentos quedan antes de la espera, porque una espera sin aviso sorprende a niños y mayores y quien tiene el dispositivo ya puede contar sus fallos (E01-REQ-152 a E01-REQ-154; ajusta E01-REQ-86; «AD-13»).
- Decision: 2026-12-26 – product owner: la vuelta al PIN por sesión caducada se explica con una línea encima del teclado, porque sin motivo la persona no sabe por qué se le pide otra vez (E01-REQ-155).
- Decision: 2026-12-26 – product owner: al elegir PIN hay una pista y un PIN débil se rechaza al escribirlo la primera vez, para no hacer repetir un PIN que no vale; la regla es una sola función en `packages/contracts` y decide el servidor (E01-REQ-156 a E01-REQ-158; «AD-27»).
- Decision: 2026-12-26 – product owner: sin conexión se ve la banda con icono y las acciones desactivadas, sin atenuar la pantalla, porque se entiende sin leer y `DESIGN.md` no admite transparencias parciales (E01-REQ-159 y E01-REQ-160).
- Open question: el servidor responde `unauthenticated` igual para una sesión caducada que para una cerrada (cambio de rol, cierre de sesiones de la Familia, restablecimiento o quinto fallo dentro de la sesión). ¿Se ve «Ha pasado mucho tiempo» también en esos casos, o el Sistema tiene que distinguirlos? (E01-REQ-155).
- Open question: ¿el PIN escrito dentro de una sesión avisa también antes de que el quinto fallo la cierre? Hoy no: la decisión habla de los intentos antes de una espera (E01-REQ-153).
- E01-REQ-152 a E01-REQ-157 cambian lo construido en las historias 1.5 y 1.4 (respuesta de entrada y pantallas de PIN). La pista de tests actualiza sus pruebas de aceptación:
  - `pin_incorrect` sin `details` en los fallos tercero y cuarto: `expectIncorrect` en `apps/api/test/support/pin-session.ts`, sus usos en `apps/api/test/pin-session/ladder.test.ts` (escalera y vuelta a empezar tras una espera) y la fila «Wrong PIN, failures 1 to 4» de `apps/api/test/CONTRACTS-1.4.md`. La prueba del primer fallo en `apps/api/test/entry/session-login.test.ts` sigue valiendo.
  - PIN débil rechazado tras la segunda escritura: la prueba «says so and starts the choice again» de `e2e/specs/pin-session.spec.ts` usa `chooseTwice(page, '1234')`, que espera «Otra vez»; también el comentario de `weakPin` en `e2e/support/labels.ts`.
  - Sesión caducada: las pruebas de E01-REQ-36 en `e2e/specs/pin-session.spec.ts` (`expectPinOfTheSameProfile`) no miran la línea nueva; hay que añadirla.
  - Sin conexión: las pruebas de E01-REQ-41 en `e2e/specs/entry.spec.ts` y `e2e/specs/pin-session.spec.ts` solo miran el texto de la banda y el teclado; hay que añadir el icono y que nada se atenúa.
  - `isWeakPin` cambia de sitio: `apps/api/test/support/seams.ts` (y la prueba unitaria `apps/api/src/features/clan/crypto.unit.test.ts`, de la pista de implementación).
