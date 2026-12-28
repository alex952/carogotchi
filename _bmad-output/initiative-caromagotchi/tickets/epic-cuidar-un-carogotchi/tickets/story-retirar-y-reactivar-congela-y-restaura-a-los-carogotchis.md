---
id: 5
type: story
title: "Retirar y reactivar congela y restaura a los Carogotchis"
parent: epic-cuidar-un-carogotchi
covers: ["E02-REQ-112", "E02-REQ-113", "E02-REQ-114", "E02-REQ-115", "E02-REQ-116", "E02-REQ-117", "E02-REQ-118", "E02-REQ-119", "E02-REQ-120", "E02-REQ-121", "E02-REQ-122"]
okrs: []
invariants: [INV-1, INV-5, INV-9, INV-10]
context: ["_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md", "_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml"]
after: [3, 4, "1.3"]
refined: true
hitl: false
risk: high
---

# Retirar y reactivar congela y restaura a los Carogotchis

## Description

Al retirar a un Miembro sus Carogotchis quedan ocultos y congelados, y al reactivarlo vuelven como si el intervalo no hubiera existido.

**Riesgo alto:** amplía los lotes de retirada y reactivación de `clan`; un fallo pierde estado o deja ver a un Miembro retirado.

## Requirements

- **E02-REQ-112 – Retirar avanza y guarda:** WHEN se confirma `member.retire`, el Sistema deberá aplicar `advance` hasta `retired_at` a cada Carogotchi del Miembro y guardar su estado y sus transiciones como hechos en el mismo lote. **Excepción (D-E02-27):** el tercer intento, o un Carogotchi que no se puede leer o avanzar, retira al Miembro sin guardar ninguno; se ajustan al reactivarlo (D-E02-28). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **E02-REQ-113 – Guarda de versión en ambos lotes:** WHEN se confirma `member.retire` o `member.reactivate`, el Sistema deberá exigir `versionIs` de cada Carogotchi afectado. **Excepción (D-E02-27):** un lote de retirada que no guarda Carogotchis no exige su versión. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **E02-REQ-114 – Congelado mientras retirado:** WHILE un Miembro está retirado, el Sistema deberá mantener sus Carogotchis sin leer ni avanzar, con el estado guardado en `retired_at`.
- **E02-REQ-115 – Ocultos en las consultas:** WHILE un Miembro está retirado, las consultas públicas del módulo `care` deberán excluir sus Carogotchis, salvo `listCarogotchisForMetrics(store, memberIds, until)`, de solo lectura, sin filtro y solo para `metrics`.
- **E02-REQ-116 – No encontrados:** IF una lectura o un comando apunta a un Carogotchi de un Miembro retirado, THEN el Sistema deberá responder `not_found` a todos, también a los administradores.
- **E02-REQ-117 – Dueño activo en cada comando:** WHEN se confirma un comando de juego, el Sistema deberá exigir con `memberActive` que siguen activos el Miembro que actúa y el dueño del Carogotchi afectado.
- **E02-REQ-118 – Reactivar desplaza el tiempo:** WHEN se confirma `member.reactivate`, el Sistema deberá aplicar `rebase` con `Δ = reactivated_at - retired_at`, mínimo 0, a cada Carogotchi, sumando 1 a su `version` en el mismo lote.
- **E02-REQ-119 – Como si no existiera el intervalo:** El Sistema deberá dejar a un Carogotchi retirado y reactivado en el mismo estado que si el intervalo no existiera, sin transiciones fechadas dentro de la retirada.
- **E02-REQ-120 – Lo listo sigue listo:** WHEN se reactiva a un Miembro cuyo Carogotchi tenía la eclosión o la evolución lista, el Sistema deberá devolverlo con `hatchReady` o `evolveReady` verdadero.
- **E02-REQ-121 – Cuidar a la vez que retiran:** WHEN un cuidado concurre con la retirada de su dueño, el Sistema deberá aplicar solo un orden (si gana el cuidado, la retirada se repite con el estado nuevo; si gana la retirada, el cuidado acaba en `unauthenticated`). **Excepción (D-E02-27):** si el cuidado gana en los dos primeros intentos, el tercero retira sin guardar el Carogotchi, que queda como lo dejó el cuidado. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **E02-REQ-122 – Pruebas de retirada:** WHEN se ejecutan las pruebas de API, las pruebas de API deberán cubrir por las rutas el ejemplo F (retirada a `L + 90 s`, reactivación 10 días después y 1 minuto aplicado 30 s más tarde) y la carrera con un cuidado.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Acceso solo del clan), `INV-5` (Sin muerte permanente), `INV-9` (Decaimiento determinista), `INV-10` (Estado compartido único)
- Must not change: El comportamiento de retirada y reactivación de la historia 1.3 sobre Miembros, sesiones y PIN.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-112, 113 | Retirar a un Miembro con dos Carogotchis y uno que cae enfermo antes de `retired_at` | Estados guardados hasta `retired_at` y sus transiciones, con `versionIs` de cada uno en el mismo lote (salvo la excepción de D-E02-27) | Pruebas de API y consulta a D1 |
| E02-REQ-114, 115, 116, 117 | Leer, cuidar, renombrar y listar sus Carogotchis como Miembro y como administrador; actuar un retirado | `not_found` para todos; nada cambia; `unauthenticated` para el retirado | Pruebas de API |
| E02-REQ-118, 119 | Retirar a `L + 90 s`, reactivar 10 días después y leer 30 segundos más tarde | `rebase` de los tres instantes y 1 minuto aplicado | Pruebas de API con `TestClock` (ejemplo F) |
| E02-REQ-120 | Retirar con un Huevo listo y una cría lista para evolucionar, y reactivar | `hatchReady` y `evolveReady` siguen verdaderos | Pruebas de API |
| E02-REQ-121 | Cuidado y retirada a la vez, en los dos órdenes | La retirada se repite, o el cuidado acaba en `unauthenticated` | Pruebas de API con el `Store` que intercala |
| E02-REQ-122 | Ejecutar las pruebas de `care-retirement` | Ejemplo F y carrera cubiertos | Pruebas de API |

Verify: Por la API, retirar a un Miembro a `L + 90 s`, reactivarlo 10 días después y leer 30 segundos más tarde aplica 1 minuto; mientras está retirado sus Carogotchis responden `not_found`.

## References

- parent – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/epic-cuidar-un-carogotchi.md, section Requirements
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (secciones «AD-20 – Retirada reversible y congelación», «AD-5 – Lote atómico con guardas de versión»; AD-2, AD-3, AD-8, AD-11)
- architecture – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi.md (AD-42, AD-46, AD-47)
- contract – _bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/contract.yaml
- experience – _bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md#state-patterns

## Notes

- Orden de construcción: tras la 2.3, la 2.4 (su verificación usa `rename` y `GET /api/members/{id}/carogotchis`) y la historia 1.3 de E01, cuyos lotes `member.retire` y `member.reactivate` amplía.
- El paso 0 añade la carpeta `care-retirement` a `apps/api/vitest.config.ts`.
- Puede ir en paralelo con la 2.6. E05 necesita esta historia para su paso de racha en la reactivación.
- Choca en `features/care`, `features/clan` y la tabla de rutas.
- Comprobación adicional (riesgo alto): revisión de seguridad del diff de retirada y reactivación antes de fusionar.
