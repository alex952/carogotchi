---
type: epic
title: "Colección y Carodex"
parent: initiative-caromagotchi
covers: ["CAP-4"]
okrs: [OKR-2, OKR-4]
invariants: [INV-3]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md"]
companions: []
after: []
refined: false
risk: medium
---

# Colección y Carodex

## Description

Épica E05 del PRD, fase MVP. Cada Miembro consigue Huevos nuevos, reúne varios Carogotchis y completa su Carodex.

## Outcome

Cada Miembro consigue Huevos nuevos, reúne varios Carogotchis y completa su Carodex.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-2 | **Constancia de cuidado:** % de Miembros que cuidan un Carogotchi al menos 3 días por semana | 0 | 30 % | 50 % | 70 % | Consulta semanal: Días del Clan distintos con cuidado, por Miembro | Sin historias aún |
| OKR-4 | **Huevos de amistad:** Huevos de amistad eclosionados en total hasta el final de la semana 8 | 0 | 3 | 8 | 15 | Recuento de eclosiones con origen «amistad» en el registro de Actividad | Sin historias aún |

## Invariants

- **INV-3 – Sin dinero real:** El Sistema deberá conceder Objetos, Huevos y ventajas solo por jugar, nunca a cambio de dinero real.

## Done when

- Una racha concede un Huevo y su Especie aparece en el Carodex y en la vista de Familia al eclosionar.
- Mueve OKR-2, OKR-4; la banda objetivo se fija al refinar la épica.

## Boundaries

- Non-goal: lo que pertenece a otra épica del Epic Map del PRD.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E05
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-3, AD-7, AD-9 y AD-10, AD-20; módulo collection)

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: Varias Especies con niveles de rareza.
- Decision: 2026-12-26 – guardado del PRD para esta épica: Los Huevos llegan por rachas e hitos de cuidado y por la interacción social.
- Decision: 2026-12-26 – guardado del PRD para esta épica: Un Miembro puede tener varios Carogotchis.
- Parked: OQ-7 se cierra al inicio de E05.
- Decision: 2026-12-26 – AD-20: E05 añade el desplazamiento de la racha al lote de reactivación y excluye a los retirados del Carodex de Familia; los Huevos pendientes esperan.
- Waits on epic-cuidar-un-carogotchi because: ciclo de vida de E02.
