---
id: 3
type: story
title: "Una invitación crea una Familia nueva con su administrador"
parent: epic-invitar-con-qr
covers: ["E12-REQ-35", "E12-REQ-36", "E12-REQ-37", "E12-REQ-38", "E12-REQ-39", "E12-REQ-40", "E12-REQ-41", "E12-REQ-42", "E12-REQ-43", "E12-REQ-44", "E12-REQ-45", "E12-REQ-46", "E12-REQ-47", "E12-REQ-48", "E12-REQ-49", "E12-REQ-50", "E12-REQ-51", "E12-REQ-52", "E12-REQ-53", "E12-REQ-54"]
okrs: []
invariants: [INV-1, INV-2, INV-6, INV-11]
context: ["_bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md", "_bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/arch-epic-invitar-con-qr/contract.yaml", "_bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/ux-epic-invitar-con-qr/ux-epic-invitar-con-qr.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md"]
after: [2]
refined: true
hitl: true
risk: high
---

# Una invitación crea una Familia nueva con su administrador

## Description

El Administrador del Clan enseña un código QR de un solo uso y quien lo escanea crea su Familia y queda como su Administrador. Las invitaciones pendientes se ven y se anulan.

Hoy crear una Familia pide tres pasos a tres ratos distintos: el Administrador del Clan la crea, alguien entra con el código y el Administrador del Clan le da el cargo. Esta historia los junta en uno, hecho por quien llega. Usa la tabla y la llegada de la 12.1 y la pantalla de la 12.2.

**Riesgo alto:** la invitación concede un cargo a quien la tenga en la mano.

**Refinada el 2027-01-01** con las respuestas del responsable de producto a PQ-E12-1 a PQ-E12-8. Las rutas, la tabla, los lotes y las carreras están en el [diseño técnico](../arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md); los textos y los estados, en el [diseño de pantallas](../ux-epic-invitar-con-qr/ux-epic-invitar-con-qr.md). Se construye sobre la historia 9.2 ya fusionada.

## Pistas y entrega

| Pista | Qué hace |
| --- | --- |
| API | `founding.ts`, comprobar, lista, crear la invitación, tope de Familias en los dos caminos y cambiar nombre. Sin migración: la de la 12.1 ya lleva lo suyo |
| Web | Recorrido de crear Familia y pantalla de invitaciones del Clan |
| Arte | Ninguno nuevo |
| Pruebas | API: lote único, carreras, tope, permisos y cómo se deshace. Navegador: recorrido entero, corrección de nombre y respuesta perdida. Una prueba `@ci` |
| Commit de contratos | Esquemas, cinco rutas, guardas y textos, con `CONTRACTS-12.3.md`. Espera la respuesta a PQ-E12-9 |
| Nivel de agente | Opus en API; Sonnet en la web; revisión de seguridad independiente con Opus |
| Solo una persona | Aprobar las pantallas y los textos antes del push. Hacer el recorrido entero en `preview` con dos móviles y ensayar cómo se deshace. |

## Requirements

- **E12-REQ-35 – Quién invita a crear:** WHEN el Administrador del Clan, con el PIN escrito hace 10 minutos o menos, pide invitar a una Familia nueva, el Sistema deberá crear una invitación de un solo uso que vale 3 días y devolver su secreto una sola vez.
- **E12-REQ-36 – Nadie más:** IF pide crear, ver o anular una invitación para crear una Familia alguien que no es el Administrador del Clan, THEN el Sistema deberá rechazarlo con la respuesta de la matriz de permisos del diseño (INV-11).
- **E12-REQ-37 – Secreto más largo:** El Sistema deberá dar a la invitación para crear una Familia un secreto de 128 bits o más, distinto en forma del de unirse, que solo viaja en el enlace y no se ofrece para escribirlo.
- **E12-REQ-38 – Comprobar sin gastar:** WHEN la persona toca el botón de empezar, el Sistema deberá decir si la invitación vale sin gastarla, antes de pedirle ningún dato, con el límite y la negativa única de las demás invitaciones.
- **E12-REQ-39 – Crear la Familia:** WHEN quien llega envía el nombre de la Familia, su nombre, su dibujo y su PIN, el Sistema deberá crear en un solo lote la Familia, su código, su pase, su perfil como Administrador de Familia y su sesión, y gastar la invitación (INV-2).
- **E12-REQ-40 – Todo o nada:** IF falla cualquier parte de ese lote, THEN el Sistema deberá no crear nada y dejar la invitación sin gastar.
- **E12-REQ-41 – Un solo uso:** IF dos dispositivos usan a la vez la misma invitación para crear una Familia, THEN el Sistema deberá crear una sola Familia y dar al otro la negativa única.
- **E12-REQ-42 – Nombres:** IF el nombre de la Familia no cumple la regla de nombres o ya existe en el Clan, THEN el Sistema deberá rechazarlo sin gastar la invitación y la web deberá permitir corregirlo conservando el nombre y el dibujo de la persona; el PIN se escribe otra vez (D-E12-30).
- **E12-REQ-43 – PIN propio:** El Sistema deberá exigir a quien crea la Familia un PIN no débil elegido por él, y nunca deberá darle un PIN temporal.
- **E12-REQ-44 – Solo su Familia:** WHEN se crea la Familia, el Sistema deberá dar a su Administrador los permisos de cualquier Administrador de Familia y ninguno sobre otra Familia ni sobre el Clan (INV-11).
- **E12-REQ-45 – Sin nombrar al Clan:** WHILE quien llega no ha creado su Familia, el Sistema no deberá enseñarle el nombre del Clan ni de ninguna Familia o Miembro, salvo lo que revele que un nombre de Familia ya existe (INV-1).
- **E12-REQ-46 – Respuesta perdida:** IF se pierde la respuesta de la creación, o llega una negativa después de haberla enviado, THEN la web deberá decir que la Familia puede estar ya creada y a quién pedir ayuda, y ofrecer mirarlo sin reenviar la petición ni tomar por buena la sesión de quien ya jugaba en ese dispositivo.
- **E12-REQ-47 – Tope de Familias:** IF el Clan tiene 20 Familias, THEN el Sistema deberá rechazar crear otra, por invitación o desde la administración, también si las últimas plazas se piden a la vez, sin gastar la invitación.
- **E12-REQ-48 – Pocas vivas:** IF ya hay 5 invitaciones para crear una Familia sin usar ni caducar, THEN el Sistema deberá pedir que se anule una antes de crear otra.
- **E12-REQ-49 – Qué ve quien lleva el clan:** WHEN el Administrador del Clan abre las invitaciones, el Sistema deberá enseñar las pendientes con su plazo y las usadas, caducadas y anuladas de los últimos 30 días, y de una usada, la Familia que creó, sin ningún secreto.
- **E12-REQ-50 – Anular:** WHEN el Administrador del Clan anula una invitación pendiente, el Sistema deberá dejar de aceptarla desde ese momento, y IF ya se había usado, THEN deberá decirlo.
- **E12-REQ-51 – Cambiar el nombre de una Familia:** WHEN el Administrador del Clan cambia el nombre de una Familia con el PIN reciente, el Sistema deberá guardarlo con la misma regla que al crearla, y nadie más deberá poder cambiarlo.
- **E12-REQ-52 – Deshacer una invitación filtrada:** WHEN una Familia la ha creado quien no debía, el Administrador del Clan deberá poder dejarla sin acceso con lo que ya existe: anular su código, que anula también sus pases, cerrar sus sesiones, retirar a sus Miembros y cambiarle el nombre, en ese orden. Tras los dos primeros pasos nadie de esa Familia deberá poder leer el Clan ni volver a entrar, y nada de lo que haga mientras tanto deberá poder impedirlos.
- **E12-REQ-53 – Nadie lo cuenta:** WHEN alguien entra o crea una Familia con una invitación, el Sistema no deberá añadir nada a Actividad, al Muro ni a «Mientras no estabas».
- **E12-REQ-54 – QR de Familia nueva:** El Sistema deberá enseñar la invitación para crear una Familia con la pantalla del código QR de la 12.2, con un texto que diga que es para un adulto, que da un cargo y que vale una sola vez.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-2` (Sin registro público), `INV-6` (Datos personales mínimos), `INV-11` (Administración acotada)
- Must not change: crear una Familia desde la administración del Clan, que sigue como hoy; un único Administrador del Clan; las migraciones solo añaden.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E12-REQ-35 a 38 | Cada papel; secreto inventado, caducado y anulado; comprobar sin enviar | Política exacta, negativa única e invitación sin gastar | API |
| E12-REQ-39 a 44 | Crear con datos válidos, con un fallo a mitad, a la vez desde dos dispositivos, con nombre repetido y PIN débil | Una Familia o ninguna; el cargo solo vale en la suya | API |
| E12-REQ-45, 46, 53, 54 | Recorrido entero, respuesta cortada, Muro de otro Miembro | Ningún nombre antes de crear; aviso de que puede estar creada; Muro igual | Playwright |
| E12-REQ-47 a 51 | Tope de Familias por los dos caminos, sexta viva, lista a los 30 días, anular una usada y cambiar nombre | Lo que fija cada requisito | API y Playwright |
| E12-REQ-52 | Seguir los pasos escritos sobre una Familia creada por error, también mientras su Administrador añade y retira sin parar | Tras los dos primeros, ni su sesión, ni su pase, ni su código ni su invitación dan acceso | API y persona |

Verify: Dos dispositivos usan a la vez la misma invitación: se crea una sola Familia con un Administrador de Familia, y el otro recibe la negativa única.

## References

- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/arch-epic-invitar-con-qr/contract.yaml
- ux – _bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/ux-epic-invitar-con-qr/ux-epic-invitar-con-qr.md
- parent – _bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/epic-invitar-con-qr.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-5, AD-11 a AD-14, AD-16, AD-19 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md (AD-25 a AD-31), section Amenazas
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components

## Notes

- Decision: 2027-01-01 – el plazo de 3 días y un uso, quién pone el nombre, el tope de 20 Familias, el silencio en el Muro y que una Familia no se borre son del responsable de producto (PQ-E12-3 y PQ-E12-5 a PQ-E12-8).
- PQ-E12-9 (qué ve quien acaba de crear su Familia) está abierta y bloquea el commit de contratos de esta historia.
- La 1.9 no cubre esta creación repetida: lo que se ve entonces es E12-REQ-46.
- Es la última historia de E12: la 11.1 espera a esta.
