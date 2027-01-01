---
id: 3
type: story
title: "Una invitación crea una Familia nueva con su administrador"
parent: epic-invitar-con-qr
covers: ["E12-REQ-35", "E12-REQ-36", "E12-REQ-37", "E12-REQ-38", "E12-REQ-39", "E12-REQ-40", "E12-REQ-41", "E12-REQ-42", "E12-REQ-43", "E12-REQ-44", "E12-REQ-45", "E12-REQ-46", "E12-REQ-47", "E12-REQ-48", "E12-REQ-49", "E12-REQ-50", "E12-REQ-51", "E12-REQ-52", "E12-REQ-53", "E12-REQ-54"]
okrs: []
invariants: [INV-1, INV-2, INV-6, INV-11]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md"]
after: [2]
refined: false
hitl: true
risk: high
---

# Una invitación crea una Familia nueva con su administrador

## Description

El Administrador del Clan enseña un código QR de un solo uso y quien lo escanea crea su Familia y queda como su Administrador. Las invitaciones pendientes se ven y se anulan.

Hoy crear una Familia pide tres pasos a tres ratos distintos: el Administrador del Clan la crea, alguien entra con el código y el Administrador del Clan le da el cargo. Esta historia los junta en uno, hecho por quien llega. Usa la tabla y la llegada de la 12.1 y la pantalla de la 12.2.

**Riesgo alto:** la invitación concede un cargo a quien la tenga en la mano.

**Sin refinar (`refined: false`):** los requisitos son la propuesta al abrir la épica. Se confirman al empezar, con las respuestas del responsable de producto y el diseño de la épica.

## Pistas y entrega

| Pista | Qué hace |
| --- | --- |
| API | Migración si hace falta, contratos, política, comprobar, crear Familia, lista, anular y cambiar nombre |
| Web | Recorrido de crear Familia y pantalla de invitaciones del Clan |
| Arte | El de la 12.2; un dibujo de llegada solo si se pide |
| Pruebas | API: lote único, carreras, tope y política. Navegador: recorrido entero, corrección de nombre y respuesta perdida |
| Nivel de agente | Opus en API; Sonnet en la web; revisión de seguridad independiente con Opus |
| Solo una persona | Aprobar las pantallas y los textos antes del push. Hacer el recorrido entero en `preview` con dos móviles y ensayar cómo se deshace. |

## Requirements

- **E12-REQ-35 – Quién invita a crear:** WHEN el Administrador del Clan, con el PIN escrito hace 10 minutos o menos, pide invitar a una Familia nueva, el Sistema deberá crear una invitación de un solo uso con el plazo de PQ-E12-3 y devolver su secreto una sola vez.
- **E12-REQ-36 – Nadie más:** IF pide crear, ver o anular una invitación para crear una Familia alguien que no es el Administrador del Clan, THEN el Sistema deberá rechazarlo con la respuesta de la tabla de política (INV-11).
- **E12-REQ-37 – Secreto más largo:** El Sistema deberá dar a la invitación para crear una Familia un secreto de 128 bits o más, distinto en forma del de unirse, que solo viaja en el enlace y no se ofrece para escribirlo.
- **E12-REQ-38 – Comprobar sin gastar:** WHEN la persona toca el botón de empezar, el Sistema deberá decir si la invitación vale sin gastarla, antes de pedirle ningún dato, con el límite y la negativa única de las demás invitaciones.
- **E12-REQ-39 – Crear la Familia:** WHEN quien llega envía el nombre de la Familia, su nombre, su dibujo y su PIN, el Sistema deberá crear en un solo lote la Familia, su código, su pase, su perfil como Administrador de Familia y su sesión, y gastar la invitación (INV-2).
- **E12-REQ-40 – Todo o nada:** IF falla cualquier parte de ese lote, THEN el Sistema deberá no crear nada y dejar la invitación sin gastar.
- **E12-REQ-41 – Un solo uso:** IF dos dispositivos usan a la vez la misma invitación para crear una Familia, THEN el Sistema deberá crear una sola Familia y dar al otro la negativa única.
- **E12-REQ-42 – Nombres:** IF el nombre de la Familia no cumple la regla de nombres o ya existe en el Clan, THEN el Sistema deberá rechazarlo sin gastar la invitación y la web deberá permitir corregirlo sin volver a escribir lo demás.
- **E12-REQ-43 – PIN propio:** El Sistema deberá exigir a quien crea la Familia un PIN no débil elegido por él, y nunca deberá darle un PIN temporal.
- **E12-REQ-44 – Solo su Familia:** WHEN se crea la Familia, el Sistema deberá dar a su Administrador los permisos de cualquier Administrador de Familia y ninguno sobre otra Familia ni sobre el Clan (INV-11).
- **E12-REQ-45 – Sin nombrar al Clan:** WHILE quien llega no ha creado su Familia, el Sistema no deberá enseñarle el nombre del Clan ni de ninguna Familia o Miembro, salvo lo que revele que un nombre de Familia ya existe (INV-1).
- **E12-REQ-46 – Respuesta perdida:** IF se pierde la respuesta de la creación, THEN la web deberá decir que la Familia puede estar ya creada y a quién pedir un código para entrar en ella, sin reenviar la petición por su cuenta.
- **E12-REQ-47 – Tope de Familias:** IF el Clan tiene el número máximo de Familias (PQ-E12-6), THEN el Sistema deberá rechazar crear otra, también si las últimas plazas se piden a la vez.
- **E12-REQ-48 – Pocas vivas:** IF ya hay 5 invitaciones para crear una Familia sin usar ni caducar, THEN el Sistema deberá pedir que se anule una antes de crear otra.
- **E12-REQ-49 – Qué ve quien lleva el clan:** WHEN el Administrador del Clan abre las invitaciones, el Sistema deberá enseñar las pendientes con su plazo y las usadas, caducadas y anuladas de los últimos 30 días, y de una usada, la Familia que creó, sin ningún secreto.
- **E12-REQ-50 – Anular:** WHEN el Administrador del Clan anula una invitación pendiente, el Sistema deberá dejar de aceptarla desde ese momento, y IF ya se había usado, THEN deberá decirlo.
- **E12-REQ-51 – Cambiar el nombre de una Familia:** WHEN el Administrador del Clan cambia el nombre de una Familia con el PIN reciente, el Sistema deberá guardarlo con la misma regla que al crearla (PQ-E12-5).
- **E12-REQ-52 – Deshacer una invitación filtrada:** WHEN una Familia la ha creado quien no debía, el Administrador del Clan deberá poder dejarla sin acceso con lo que ya existe: anular su código, que anula también sus pases, cerrar sus sesiones y retirar a sus Miembros, en ese orden y con los pasos escritos.
- **E12-REQ-53 – Nadie lo cuenta:** WHEN alguien entra o crea una Familia con una invitación, el Sistema no deberá añadir nada al Muro ni a «Mientras no estabas» (PQ-E12-7).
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
| E12-REQ-47 a 51 | Tope de Familias, sexta viva, lista a los 30 días, anular una usada y cambiar nombre | Lo que fija cada requisito | API y Playwright |
| E12-REQ-52 | Seguir los pasos escritos sobre una Familia creada por error | Nadie de esa Familia puede leer el Clan | API y persona |

Verify: Dos dispositivos usan a la vez la misma invitación: se crea una sola Familia con un Administrador de Familia, y el otro recibe la negativa única.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-invitar-con-qr/epic-invitar-con-qr.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-5, AD-11 a AD-14, AD-16, AD-19 y AD-22)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md (AD-25 a AD-31), section Amenazas
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#component-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#key-flows
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components

## Notes

- La 1.9 no cubre esta creación repetida: lo que se ve entonces es E12-REQ-46.
- Es la última historia de E12: la 11.1 espera a esta.
