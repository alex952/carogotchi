---
id: 1
type: story
title: "Quien abre un enlace de invitación entra en su Familia"
parent: epic-invitar-con-qr
covers: ["E12-REQ-01", "E12-REQ-02", "E12-REQ-03", "E12-REQ-04", "E12-REQ-05", "E12-REQ-06", "E12-REQ-07", "E12-REQ-08", "E12-REQ-09", "E12-REQ-10", "E12-REQ-11", "E12-REQ-12", "E12-REQ-13", "E12-REQ-14", "E12-REQ-15", "E12-REQ-16", "E12-REQ-17", "E12-REQ-18", "E12-REQ-19", "E12-REQ-20", "E12-REQ-21", "E12-REQ-22"]
okrs: [OKR-1]
invariants: [INV-1, INV-2, INV-6, INV-10, INV-11]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md"]
after: ["1.3", "9.2"]
refined: false
hitl: true
risk: high
---

# Quien abre un enlace de invitación entra en su Familia

## Description

Un administrador crea un enlace de invitación para su Familia y quien lo abre llega con el código ya puesto: elige nombre, dibujo y PIN. Todavía sin código QR.

Hoy un código se escribe a mano y solo lo saca el Administrador del Clan. El enlace lleva un secreto propio, que cuelga del código vigente sin enseñarlo ni cambiarlo (D-E12-06). Esta historia deja hecha toda la parte delicada: permisos, tabla, canje y llegada. La forma de verlo es provisional, la pantalla de «Solo se ve ahora» que ya existe, con «Copiar»; la 12.2 la cambia por el código QR.

**Riesgo alto:** abre una vía de entrada nueva y da a los Administradores de Familia un permiso que no tenían.

**Sin refinar (`refined: false`):** los requisitos son la propuesta al abrir la épica. Se confirman al empezar, con las respuestas del responsable de producto y el diseño de la épica.

## Pistas y entrega

| Pista | Qué hace |
| --- | --- |
| API | Migración, contratos, política, crear, ver, anular y canjear |
| Web | Lectura del fragmento, pantalla de llegada, «Invitar» provisional y campo del código |
| Arte | Ninguno |
| Pruebas | API: política, carreras, caducidad y registros. Navegador: llegada, sesión abierta, historial, sin conexión y service worker |
| Nivel de agente | Opus en API y en la llegada; Sonnet en el resto de la web; revisión de seguridad independiente con Opus |
| Solo una persona | Aprobar las pantallas y los textos antes del push. Abrir el enlace en `preview` desde un chat en un Android y un iPhone. |

## Requirements

- **E12-REQ-01 – Quién invita a su Familia:** WHEN un Administrador de Familia, en la suya, o el Administrador del Clan, en cualquiera, pide una invitación con el PIN escrito hace 10 minutos o menos, el Sistema deberá crear una invitación para unirse a esa Familia y devolver su secreto una sola vez (INV-11).
- **E12-REQ-02 – Quién no invita:** IF pide crear, ver o anular una invitación un Miembro sin cargo, alguien sin sesión o un Administrador de Familia sobre otra Familia, THEN el Sistema deberá rechazarlo con la respuesta de la tabla de política, sin cambiar nada (INV-11).
- **E12-REQ-03 – Familia sin código:** IF la Familia no tiene un Código de Familia vigente, THEN el Sistema deberá no crear la invitación y la web deberá decir a quién pedirlo.
- **E12-REQ-04 – Una viva por Familia:** WHEN se crea una invitación para unirse y la Familia ya tenía otra viva, el Sistema deberá anular la anterior en el mismo lote, y la web deberá haberlo avisado y pedido confirmación antes.
- **E12-REQ-05 – Caduca y se gasta:** IF una invitación para unirse ha pasado su plazo o ha llegado a su número de dispositivos (PQ-E12-2), THEN el Sistema deberá dejar de aceptarla sin que nadie haga nada.
- **E12-REQ-06 – Cae con el código:** WHEN se sustituye o se anula el Código de Familia del que cuelga, el Sistema deberá dejar de aceptar la invitación desde ese momento.
- **E12-REQ-07 – Cae con quien invitó:** IF quien creó la invitación está retirado o ya no tiene un cargo que permita crearla, THEN el Sistema deberá no aceptarla.
- **E12-REQ-08 – Solo la huella:** El Sistema deberá guardar de una invitación solo el HMAC de su secreto, con un prefijo propio, y nunca el secreto.
- **E12-REQ-09 – Secreto en el fragmento:** El Sistema deberá formar el enlace con el secreto solo detrás de `#`, de modo que no viaje en la petición de la página, en `Referer` ni en un registro (INV-1).
- **E12-REQ-10 – Se lee y se quita:** WHEN la web se abre, o cambia su fragmento, con un enlace de invitación, la web deberá leer el secreto y quitarlo de la barra de direcciones y de la entrada actual del historial antes de pedir nada, y conservarlo solo en memoria hasta usarlo o descartarlo (INV-6).
- **E12-REQ-11 – Abrir no es entrar:** WHEN se abre un enlace de invitación, la web deberá enseñar la pantalla de llegada y no deberá canjear nada hasta que la persona toque el botón de entrar.
- **E12-REQ-12 – Sesión abierta:** WHILE hay una sesión abierta en ese dispositivo, la pantalla de llegada deberá decir de quién es y que entrar la cerrará, y ofrecer seguir jugando sin tocar la sesión ni el pase.
- **E12-REQ-13 – Entrar con la invitación:** WHEN la persona acepta una invitación válida, el Sistema deberá crear un pase de dispositivo de esa Familia con el mismo alcance, la misma duración y la misma herencia de dispositivo compartido que al canjear su código, y la web deberá seguir en la lista de perfiles con «Soy nuevo» (INV-1, INV-2).
- **E12-REQ-14 (OKR-1) – De ahí a jugar:** WHEN quien llega es nuevo, la web deberá pedirle solo nombre, dibujo y PIN, y el Sistema deberá crearlo como Miembro sin cargo.
- **E12-REQ-15 – Una sola negativa:** IF el secreto está mal formado, no existe, ha caducado, está anulado, gastado o sustituido, THEN el Sistema deberá responder siempre con el mismo error y la web con el mismo texto, sin decir el motivo ni nombrar a la Familia o al Clan.
- **E12-REQ-16 – Límite al probar:** El Sistema deberá contar cada intento de usar una invitación en el mismo límite por cliente que el canje de un código y el inicio de sesión.
- **E12-REQ-17 – Límite al crear:** IF un administrador pasa de 20 invitaciones creadas en 24 horas, THEN el Sistema deberá rechazar la siguiente sin crearla.
- **E12-REQ-18 – Última plaza a la vez:** IF varios dispositivos usan a la vez la última entrada de una invitación, THEN el Sistema deberá aceptar solo los que caben, y IF la Familia ya tiene 12 Miembros activos, THEN deberá rechazar el alta con «La familia está completa».
- **E12-REQ-19 – Escribirla a mano:** WHEN alguien escribe el código de la invitación o pega su enlace en «Código de Familia», el Sistema deberá aceptarlo igual que si lo hubiera escaneado, y el Código de Familia deberá seguir funcionando como hoy.
- **E12-REQ-20 – Ver y anular:** WHEN un administrador abre la invitación viva de una Familia, el Sistema deberá enseñar cuándo caduca y cuántas veces se ha usado, sin secreto ni quién la usó, y permitir anularla; anular cierra la puerta sin echar a quien ya entró.
- **E12-REQ-21 – Nada en los registros:** El Sistema deberá anotar que se creó, usó o anuló una invitación solo con los ids que permite AD-16, y no deberá escribir en ningún registro su secreto, su enlace ni un nombre (INV-6).
- **E12-REQ-22 – Sin conexión y con service worker:** WHILE no hay conexión, la pantalla de llegada deberá conservar la invitación en memoria y dejar entrar al volver la red, y el service worker no deberá guardar ni usar como clave una dirección con fragmento (INV-10).

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-2` (Sin registro público), `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único), `INV-11` (Administración acotada)
- Must not change: el canje y la emisión del Código de Familia, el alcance y la duración del pase, los umbrales del PIN, la CSP y las cabeceras; las migraciones solo añaden.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E12-REQ-01 a 04 | Cada papel crea, ve y anula en su Familia, en otra y en una sin código | Lo que dice la política; una sola viva por Familia | API |
| E12-REQ-05 a 08, 15 | Usar una invitación caducada, gastada, anulada, sustituida, de un retirado, mal formada e inventada, con reloj controlado | La misma respuesta en todas; en D1 no aparece el secreto | API |
| E12-REQ-09, 10, 21, 22 | Abrir el enlace, recargar, ir atrás, cambiar el fragmento con la página abierta y cortar la red | El secreto no está en la barra, el historial de la pestaña, peticiones, almacenamiento, cachés ni registros | Playwright, también contra el build |
| E12-REQ-11 a 14, 19 | Abrir el enlace sin sesión y con la de otro Miembro; escribir el código y pegar el enlace | Nada cambia hasta tocar el botón; después, lista de perfiles y alta como Miembro | Playwright |
| E12-REQ-16 a 18, 20 | Ráfagas, creación número 21 y dos dispositivos por la última entrada | `rate_limited`, rechazo y un solo aceptado; la cuenta de usos es exacta | API |

Verify: Con un enlace recién creado, un dispositivo sin pase llega a «Soy nuevo» y crea su perfil; anulada la invitación, el mismo enlace da la misma negativa que uno inventado.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/epic-invitar-con-qr.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-5, AD-11, AD-12, AD-14, AD-16, AD-18, AD-19 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md (AD-25 a AD-28), section Amenazas
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable.md (AD-82 y AD-83)
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components

## Notes

- Assumption: la forma exacta de la tabla, las rutas y los códigos de error la fija el `arch-epic` con su `contract.yaml`.
