---
id: 2
type: story
title: "Cada Familia entra desde su móvil"
parent: epic-entrar-en-el-clan
covers: ["E01-REQ-15", "E01-REQ-37", "E01-REQ-42", "E01-REQ-43", "E01-REQ-44", "E01-REQ-45", "E01-REQ-46", "E01-REQ-47", "E01-REQ-48", "E01-REQ-49", "E01-REQ-50", "E01-REQ-51", "E01-REQ-52", "E01-REQ-53", "E01-REQ-56", "E01-REQ-57", "E01-REQ-58", "E01-REQ-59", "E01-REQ-60", "E01-REQ-61", "E01-REQ-101", "E01-REQ-102", "E01-REQ-103", "E01-REQ-104", "E01-REQ-131", "E01-REQ-132", "E01-REQ-133", "E01-REQ-146", "E01-REQ-149", "E01-REQ-150", "E01-REQ-162", "E01-REQ-163", "E01-REQ-164", "E01-REQ-165"]
okrs: [OKR-1]
invariants: [INV-1, INV-2, INV-4, INV-6, INV-10]
context: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/mockups/entrada-pin.html", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml"]
after: [7]
refined: true
hitl: true
risk: high
---

# Cada Familia entra desde su móvil

## Description

El Administrador del Clan crea Familias, reparte sus códigos y designa administradores; cada persona crea su perfil con «Soy nuevo», cuida sus datos en «Yo» y comparte dispositivo sin usar el perfil de otra. Una persona prueba con dos móviles y un dispositivo compartido. El operador da el nombre del Clan al arrancarlo y ese es el que muestra el juego.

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
- **E01-REQ-162 – Nombre del Clan al arrancar:** WHEN el operador arranca el Clan con un `clanName` válido, el Sistema deberá guardarlo como nombre del Clan, normalizado como los demás nombres visibles.
- **E01-REQ-163 – Arranque sin nombre de Clan:** IF el arranque llega sin `clanName` o con uno que no cumple la regla de los nombres visibles, THEN el Sistema deberá responder `validation_failed` sin crear datos.
- **E01-REQ-164 – Nombre del Clan en la web:** WHEN la web nombra al Clan, la web deberá mostrar el nombre guardado, recibido en `clanName` de `Me`, y nunca uno propio de la aplicación (INV-10).
- **E01-REQ-165 – Sin nombres fijos:** El repositorio deberá carecer de nombres de Clan o de Familia integrados en el código y usar solo nombres inventados en la siembra, las pruebas y los ejemplos.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-2` (Sin registro público), `INV-4` (Sin texto libre entre Miembros), `INV-6` (Datos personales mínimos), `INV-10` (Estado compartido único)
- Must not change: Las reglas de sesión y bloqueo de la historia 4 y los avisos de entrada de la historia 7.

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
| E01-REQ-162 | Arrancar con `clanName` « Los   Olivos » y consultar `GET /api/me` | Fila de `clans` y `clanName` con «Los Olivos» | Prueba de API y consulta a D1 |
| E01-REQ-163 | Arrancar sin `clanName`, vacío, de 13 caracteres o con un signo no admitido | `validation_failed` y ninguna fila creada | Prueba de API |
| E01-REQ-164 | Arrancar con un nombre inventado y abrir Clan (administración) como Administrador del Clan | Se lee ese nombre y ningún otro | App |
| E01-REQ-165 | Buscar nombres de Clan y de Familia en código, siembra y pruebas | Ninguno integrado en el código; en siembra y pruebas, solo inventados | Búsqueda en el repositorio y revisión del diff |

Verify: Con dos Familias creadas, dos personas crean perfil en sus móviles con sus códigos; un dispositivo compartido sigue siéndolo tras anular su código y canjear el nuevo, y también tras «Otra familia»; anular deja fuera los pases. El Clan muestra el nombre dado al arrancarlo.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/epic-entrar-en-el-clan.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#components
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#layout--spacing
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns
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
- Decision: 2026-12-26 – product owner: el clan es configurable; el operador da su nombre al arrancarlo y ningún código, siembra, prueba ni ejemplo lleva nombres de una familia real (E01-REQ-162 a E01-REQ-165). Los ejemplos usan el Clan «Los Olivos» y las Familias «Olivo Uno» y «Olivo Dos».
- Código y pruebas ya construidos que cambian con E01-REQ-162 a E01-REQ-165:
  - `apps/api/src/features/clan/operator.ts`: la constante `CLAN_NAME = 'Caro'` desaparece y se guarda el `clanName` recibido.
  - `packages/contracts`: `clanName` en el esquema de la petición de arranque (`DisplayName`), en su respuesta y en el esquema de `Me`; la API lo lee de `clans.name`.
  - `apps/api/scripts/seed-invented.ts`: la siembra sigue usando nombres inventados y no presupone el nombre del Clan.
  - Pruebas y ayudantes con «Caro», «Caro Uno» o «Caro Dos»: `apps/api/test/support/{seed,world}.ts`, `apps/api/test/entry/*.test.ts`, `apps/api/test/node/seed-invented.test.ts`, `apps/api/src/features/clan/clan.unit.test.ts` y `e2e/support/clan.ts`. Además, `apps/api/test/platform/config-and-ports.test.ts` usa el dominio de ejemplo `caro.example.test`.
- Datos existentes: las bases locales y la de `preview` guardan un Clan llamado «Caro». `preview` se recrea en cada ejecución de la CI y no hay base de producción, así que no hace falta ninguna migración de datos; quien quiera otro nombre en local recrea su base y vuelve a arrancar el Clan.
- Decision: 2026-12-26 – product owner: la historia 1.7 se construye antes que esta.
- La pantalla de elegir PIN de la historia 1.7 es la que reutilizan «Soy nuevo» y «Cambiar PIN»: aquí se comprueba en ambas la pista, el rechazo a la primera y la regla compartida (E01-REQ-156 a E01-REQ-158, cubiertos por la 1.7). También que en «Yo» un PIN erróneo no dice cuántos intentos quedan (E01-REQ-153), que la quinta vez cierra la sesión sin «Ha pasado mucho tiempo» (E01-REQ-161), igual que un cambio de rol o «cerrar sesiones», y que la banda sin conexión y las acciones desactivadas valen en las pantallas nuevas (E01-REQ-159 y E01-REQ-160).
