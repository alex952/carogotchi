---
id: 3
type: story
title: "El Administrador de Familia gestiona a los suyos"
parent: epic-entrar-en-el-clan
covers: ["E01-REQ-63", "E01-REQ-64", "E01-REQ-65", "E01-REQ-66", "E01-REQ-67", "E01-REQ-68", "E01-REQ-69", "E01-REQ-70", "E01-REQ-71", "E01-REQ-72", "E01-REQ-73", "E01-REQ-74", "E01-REQ-82", "E01-REQ-105", "E01-REQ-106", "E01-REQ-107", "E01-REQ-108", "E01-REQ-109", "E01-REQ-110", "E01-REQ-111", "E01-REQ-112", "E01-REQ-113", "E01-REQ-114", "E01-REQ-134", "E01-REQ-135", "E01-REQ-136", "E01-REQ-137", "E01-REQ-138", "E01-REQ-140", "E01-REQ-141", "E01-REQ-147"]
okrs: [OKR-1]
invariants: [INV-1, INV-4, INV-6, INV-11]
context: ["_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml"]
after: [2]
refined: true
hitl: false
risk: high
---

# El Administrador de Familia gestiona a los suyos

## Description

El Administrador de Familia da de alta, renombra, restablece PIN y retira a los suyos sin ayuda técnica; el Administrador del Clan reactiva a un Miembro retirado.

**Riesgo alto:** es acceso, sesión y permisos sobre datos de menores del clan.

## Requirements

- **E01-REQ-63 – Alta por administrador:** WHEN un Administrador de Familia añade un Miembro a su Familia, el Sistema deberá crearlo con un PIN temporal que se muestra una sola vez.
- **E01-REQ-64 – Renombrar:** WHEN un administrador renombra a un Miembro que puede gestionar, el Sistema deberá guardar el nombre nuevo.
- **E01-REQ-65 – Restablecer PIN:** WHEN un administrador restablece el PIN de un Miembro que puede gestionar, el Sistema deberá mostrar una sola vez un PIN temporal y levantar su bloqueo.
- **E01-REQ-66 – Alcance del administrador:** IF un Administrador de Familia intenta gestionar a un Miembro de otra Familia o con cargo, THEN el Sistema deberá responder `forbidden`.
- **E01-REQ-67 – Alcance del Administrador del Clan:** El Sistema deberá permitir al Administrador del Clan dar de alta, renombrar, restablecer el PIN o retirar a cualquier otro Miembro activo.
- **E01-REQ-68 – Acción destructiva:** WHEN un administrador pide retirar a un Miembro o restablecer un PIN, la web deberá mostrar un diálogo con la consecuencia en una frase y el botón seguro enfocado.
- **E01-REQ-69 – Retirar Miembro:** WHEN un administrador llama a `POST /api/members/{id}/retire`, el Sistema deberá abrir en un único lote un periodo en `member_retirements`, marcarlo como retirado y conservar su fila, su nombre, su avatar, su historial y los pases de dispositivo.
- **E01-REQ-70 – Aviso de código conocido:** WHEN el Administrador del Clan retira a un Miembro, la web deberá preguntar «¿Cambiar también el código?» con «Anular y emitir otro» y «Ahora no».
- **E01-REQ-71 – Reactivar:** WHEN el Administrador del Clan llama a `POST /api/members/{id}/reactivate`, el Sistema deberá cerrar en un único lote su periodo y devolverlo a activo en la misma Familia con el mismo rol.
- **E01-REQ-72 – Reactivación no permitida:** IF alguien que no es el Administrador del Clan intenta listar o reactivar Miembros retirados, THEN el Sistema deberá responder `forbidden`.
- **E01-REQ-73 – Reactivación sin sitio:** IF la Familia ya tiene 12 Miembros activos al reactivar, THEN el Sistema deberá responder `family_full` sin guardar nada.
- **E01-REQ-74 (OKR-1) – Retirada medible:** WHEN se retira o se reactiva a un Miembro, el Sistema deberá guardar el instante en `member_retirements`, un periodo por retirada, para calcular los Miembros activos de cada semana.
- **E01-REQ-82 – Retirado sin acceso:** IF un Miembro retirado intenta entrar, THEN el Sistema deberá rechazarlo sin abrir sesión.
- **E01-REQ-105 – PIN borrado al retirar:** WHEN un administrador retira a un Miembro, el Sistema deberá borrar su PIN en el mismo lote.
- **E01-REQ-106 – PIN temporal al reactivar:** WHEN el Administrador del Clan reactiva a un Miembro, el Sistema deberá mostrar una sola vez un PIN temporal nuevo con el contador a cero.
- **E01-REQ-107 – Un solo periodo abierto:** El Sistema deberá impedir con una clave única que un Miembro tenga dos periodos de retirada abiertos.
- **E01-REQ-108 – Nombre ocupado al reactivar:** IF el nombre del Miembro reactivado ya está en uso, THEN el Sistema deberá responder `name_taken` admitiendo un `displayName` opcional.
- **E01-REQ-109 – Estado ya cambiado:** IF quien puede gestionar a un Miembro retira a uno ya retirado, o se reactiva a uno ya activo, THEN el Sistema deberá responder `state_changed`.
- **E01-REQ-110 – Retirado no encontrado:** IF una acción apunta a un Miembro retirado, salvo la reactivación o una retirada por quien puede gestionarlo, THEN el Sistema deberá responder `not_found`, también a los administradores.
- **E01-REQ-111 – Oculto en las consultas:** WHILE un Miembro está retirado, las consultas públicas del módulo `clan` deberán excluirlo.
- **E01-REQ-112 – Guarda de actor activo:** WHEN un comando se confirma, el Sistema deberá comprobar con una guarda que el Miembro que actúa sigue activo.
- **E01-REQ-113 – Lista de retirados:** WHEN el Administrador del Clan abre la lista de retirados, el Sistema deberá mostrar de cada uno avatar, nombre, Familia, fecha y «Código sin cambiar» cuando `codeAnnulledSince` indica que no se ha anulado.
- **E01-REQ-114 – Aviso del Administrador de Familia:** WHEN un Administrador de Familia retira a un Miembro, la web deberá mostrar «Avisa a quien lleva el clan».
- **E01-REQ-134 – Sesiones al cambiar credencial:** WHEN se restablece el PIN, se retira o se reactiva a un Miembro, el Sistema deberá borrar todas sus sesiones en el mismo lote.
- **E01-REQ-135 – Plaza al reactivar:** WHEN se reactiva a un Miembro, el Sistema deberá comprobar en el mismo lote, anclado en la fila de la Familia, que está retirado, que hay plaza y que el nombre está libre.
- **E01-REQ-136 – Pruebas de carreras:** WHEN se ejecutan las pruebas de API, deberán cubrir una retirada a la vez que una entrada y dos reactivaciones simultáneas con una sola plaza.
- **E01-REQ-137 – Retirado en su dispositivo:** IF el dispositivo de un Miembro retirado hace una petición, THEN la web deberá volver a «Elegir perfil».
- **E01-REQ-138 – Cargo sin acciones:** WHEN un Administrador de Familia abre la ficha de otro administrador, la web deberá mostrar «Lo restablece quien lleva el clan» sin acciones.
- **E01-REQ-140 – Confirmar reactivación:** WHEN el Administrador del Clan toca «Reactivar», la web deberá pedir confirmación antes de enviar el comando.
- **E01-REQ-141 – Textos de membresía:** IF reactivar responde `family_full` o `name_taken`, THEN la web deberá mostrar el texto de `EXPERIENCE.md` (Miembros retirados) para ese código.
- **E01-REQ-147 – Registro de administración de Miembros:** WHEN se da de alta, renombra, restablece, retira o reactiva a un Miembro, el Sistema deberá anotarlo en el registro de seguridad solo con ids, tipo e instante.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-4` (Sin texto libre entre Miembros), `INV-6` (Datos personales mínimos), `INV-11` (Administración acotada)
- Must not change: El acceso por código y PIN ya entregado; ninguna ruta de cuidado (E02).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-63, 64, 65 | Alta de un niño, renombrado y restablecimiento de PIN de un perfil bloqueado sembrado | PIN temporal visto una vez; el bloqueo se levanta; el niño elige PIN y entra | App en móvil |
| E01-REQ-138, 66, 67, 68 | Gestionar otra Familia o un cargo; el Administrador del Clan sobre otro; diálogos | `forbidden`; permitido; botón seguro enfocado y texto de cargo | Pruebas de API y app |
| E01-REQ-105, 107, 110, 111, 112, 134, 137, 69, 74, 82 | Retirar con sesión abierta; intentar entrar y actuar sobre él; abrir un segundo periodo; confirmar un comando suyo en vuelo | Periodo abierto, sin sesiones ni PIN, pases intactos, oculto, `not_found`, segundo periodo rechazado, comando sin efecto y vuelta a «Elegir perfil» | Pruebas de API, app y consulta a D1 |
| E01-REQ-113, 114, 70 | Retirar como cada tipo de administrador y abrir la lista antes y después de anular | Pregunta de código o aviso; «Código sin cambiar» solo antes de anular | App y pruebas de API |
| E01-REQ-106, 108, 109, 135, 140, 141, 71, 72, 73 | Reactivar como Administrador de Familia y del Clan, con 12 activos, con el nombre ocupado (con y sin `displayName`) y dos veces | `forbidden`, restaurado con PIN temporal, `family_full`, `name_taken`, `state_changed` | Pruebas de API y app |
| E01-REQ-147 | Dar de alta, renombrar, restablecer, retirar y reactivar | Cada operación anotada solo con ids, tipo e instante | Consulta a D1 |
| E01-REQ-136 | Retirada a la vez que una entrada; dos reactivaciones con una plaza | Ninguna sesión viva; solo una reactivación entra | Prueba de API contra D1 local |

Verify: En preview, un Administrador de Familia da de alta a un niño, le restablece el PIN y el niño entra; retirarlo lo oculta y el Administrador del Clan lo reactiva.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/epic-entrar-en-el-clan.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#ux-4--un-pin-olvidado
- mockup – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-11 – Autorización en un solo sitio y denegada por defecto», «AD-12 – Código de Familia y pase de dispositivo», «AD-13 – PIN de 4 dígitos con bloqueo progresivo», «AD-14 – Sesiones opacas y dispositivo compartido», «AD-20 – Retirada reversible y congelación»; AD-8, AD-16)

## Notes

- Comprobación adicional (riesgo alto): revisión de seguridad del diff de retirada y reactivación antes de fusionar.
- Decision: 2026-12-26 – lectura de OQ-3 en E01: la reactivación restaura mascotas, Amistades y rol, y emite un PIN temporal (AD-20).
