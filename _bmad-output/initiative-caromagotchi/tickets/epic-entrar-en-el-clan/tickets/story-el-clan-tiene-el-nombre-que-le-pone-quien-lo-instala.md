---
id: 8
type: story
title: "El Clan tiene el nombre que le pone quien lo instala"
parent: epic-entrar-en-el-clan
covers: ["E01-REQ-162", "E01-REQ-163", "E01-REQ-164", "E01-REQ-165", "E01-REQ-166", "E01-REQ-167"]
okrs: []
invariants: [INV-1, INV-10]
context: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md", "_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md", "_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md", "_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml"]
after: [7]
refined: true
hitl: true
risk: medium
---

# El Clan tiene el nombre que le pone quien lo instala

## Description

El operador da el nombre del Clan al arrancarlo y el juego lo entrega en `Me`, sin ningún nombre de Clan ni de Familia fijado en el código. Los nombres de Clan y de Familia admiten hasta 24 caracteres. Modifica lo construido en la historia 1.5. No añade rutas ni migraciones.

**Riesgo medio:** cambia el contrato del arranque del operador, una respuesta que llega en cada sesión (`Me`) y una regla de nombres ya construida. No toca permisos, sesiones ni migraciones.

## Requirements

- **E01-REQ-162 – Nombre del Clan al arrancar:** WHEN el operador arranca el Clan con un `clanName` válido, el Sistema deberá guardarlo como nombre del Clan, normalizado como los demás nombres visibles.
- **E01-REQ-163 – Arranque sin nombre de Clan:** IF el arranque llega sin `clanName` o con uno que no cumple la regla de E01-REQ-166, THEN el Sistema deberá responder `validation_failed` sin crear datos.
- **E01-REQ-164 – Nombre del Clan en la web:** WHEN la web nombra al Clan, la web deberá mostrar el nombre guardado, recibido en `clanName` de `Me`, y nunca uno propio de la aplicación (INV-10).
- **E01-REQ-165 – Sin nombres fijos:** El repositorio deberá carecer de nombres de Clan o de Familia integrados en el código y usar solo nombres inventados en la siembra, las pruebas y los ejemplos.
- **E01-REQ-166 – Longitud de nombres de Clan y de Familia:** El Sistema deberá admitir en los nombres de Clan y de Familia de 1 a 24 caracteres, con los mismos caracteres y la misma normalización que los nombres visibles, mantener en 12 los de Miembro y de Carogotchi y rechazar los demás con `validation_failed`.
- **E01-REQ-167 – Nombres largos en pantalla:** WHEN una pantalla muestra un nombre de Clan o de Familia que no cabe en una línea, la web deberá pasarlo a una segunda línea sin recortarlo.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-10` (Estado compartido único)
- Must not change: Las reglas de entrada, sesión y bloqueo de las historias 1.5, 1.4 y 1.7, ni el límite de 12 caracteres de los nombres de Miembro.
- Non-goal: cambiar el nombre del Clan después de arrancarlo (E01-REQ-168, historia 1.2) y las pantallas de Familias (historia 1.2).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-162 | Arrancar con `clanName` « Los   Olivos » y consultar `GET /api/me` | Respuesta del arranque, fila de `clans` y `Me` con «Los Olivos» | Prueba de API y consulta a D1 |
| E01-REQ-163 | Arrancar sin `clanName`, vacío, de 25 caracteres, con un signo no admitido o con un punto de código invisible | `validation_failed` y ninguna fila creada | Prueba de API |
| E01-REQ-164 | Arrancar con un nombre inventado, entrar y leer `GET /api/me` | `clanName` con ese nombre y ningún otro. Ninguna pantalla construida nombra al Clan, así que la pantalla se comprueba en la historia 1.2 | Prueba de API |
| E01-REQ-165 | Buscar nombres de Clan y de Familia en código, siembra, pruebas y ejemplos | Ninguno integrado en el código; en lo demás, solo inventados | Búsqueda en el repositorio y revisión del diff |
| E01-REQ-166 | Arrancar con `clanName` y `familyName` de 24 y de 25 caracteres; `adminDisplayName` de 12 y de 13 | 24 y 12 se guardan; 25 y 13 responden `validation_failed` | Prueba de API y prueba unitaria del esquema |
| E01-REQ-167 | Buscar en las pantallas construidas dónde se muestra un nombre de Clan o de Familia | Ninguna lo muestra hoy: no hay recorte que ver y las pantallas que lo muestren se comprueban en la historia 1.2 | Revisión del diff |

Verify: Al arrancar con un nombre inventado de 24 caracteres, `GET /api/me` devuelve ese nombre y ningún otro; sin nombre o con 25 caracteres no se crea nada.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/epic-entrar-en-el-clan.md, section Requirements
- design – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md#layout--spacing
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#information-architecture
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-15 – Arranque y rescate por el operador», «AD-16 – Datos personales mínimos también en registros», Consistency conventions)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan.md (AD-28)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/contract.yaml

## Notes

- Decision: 2026-12-26 – product owner: el clan es configurable; el operador da su nombre al arrancarlo y ningún código, siembra, prueba ni ejemplo lleva nombres de una familia real. Los ejemplos usan el Clan «Los Olivos» y las Familias «Olivo Uno» y «Olivo Dos».
- Decision: 2026-12-26 – product owner: los nombres de Clan y de Familia admiten hasta 24 caracteres y los de Miembro y de Carogotchi siguen en 12; un nombre largo pasa a dos líneas sin recortarse.
- Decision: 2026-12-26 – product owner: esta historia sale de la 1.2 y se construye antes que ella; aprobada para construir.
- Código y pruebas ya construidos que cambian:
  - `apps/api/src/features/clan/operator.ts`: la constante `CLAN_NAME = 'Caro'` desaparece y se guarda el `clanName` recibido.
  - `packages/contracts/src/clan.ts`: esquema `GroupName` (hasta 24) para `clanName` y `familyName`; `clanName` en la petición y la respuesta del arranque. Hoy `familyName` usa `displayNameSchema`, de 12.
  - `packages/contracts/src/auth.ts`: `clanName` en `Me` y `GroupName` en `FamilyRef.name`; la API lee el nombre de `clans.name`.
  - `apps/api/scripts/seed-invented.ts`: la siembra sigue usando nombres inventados y no presupone el nombre del Clan.
  - Pruebas y ayudantes con «Caro», «Caro Uno» o «Caro Dos»: `apps/api/test/support/{seed,world}.ts`, `apps/api/test/entry/*.test.ts`, `apps/api/test/node/seed-invented.test.ts`, `apps/api/src/features/clan/clan.unit.test.ts` y `e2e/support/clan.ts`. Además, `apps/api/test/platform/config-and-ports.test.ts` usa el dominio de ejemplo `caro.example.test`.
  - Pruebas que arrancan el Clan y necesitan `clanName`: `apps/api/src/features/clan/pin-session.unit.test.ts` y `apps/api/test/pin-session/{security-log,weak-pin}.test.ts`, además de las anteriores.
  - Pruebas que fijan 12 para el nombre de Familia: `apps/api/test/entry/operator-bootstrap.test.ts`, caso «a name of 13 characters» sobre `familyName`. La pista de tests busca si hay otras, empezando por `apps/api/test/CONTRACTS-1.5.md`.
- Las columnas `clans.name` y `families.name` no limitan la longitud: no hay migración.
- Datos existentes: las bases locales y la de `preview` guardan un Clan llamado «Caro». `preview` se recrea en cada ejecución de la CI y no hay base de producción, así que no hace falta ninguna migración de datos; quien quiera otro nombre en local recrea su base y vuelve a arrancar el Clan.
- Pasos que solo puede hacer una persona: arrancar `preview` con un nombre de Clan inventado (`docs/process/pasos-humanos.md`) y comprobar la entrada en un móvil.
