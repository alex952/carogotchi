---
type: epic
title: "Vida del clan"
parent: initiative-caromagotchi
covers: ["CAP-6"]
okrs: [OKR-1, OKR-3]
invariants: [INV-1, INV-4]
sources: ["_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md"]
companions: []
after: []
refined: false
risk: medium
---

# Vida del clan

## Description

Épica E08 del PRD, fase MVP. Cada Miembro ve en un solo lugar qué pasa en su Familia y en el Clan, incluida la posición amistosa de cada Familia.

## Outcome

Cada Miembro ve en un solo lugar qué pasa en su Familia y en el Clan, incluida la posición amistosa de cada Familia.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | **Familias activas:** % de Familias con al menos un Miembro que cuida o interactúa en la semana | 0 | 60 % | 80 % | 100 % | Consulta semanal del registro de Actividad por Familia | Sin historias aún |
| OKR-3 | **Interacciones entre familias:** Ayudas, Regalos y Citas entre Familias distintas, por Miembro y semana | 0 | 0,5 (15 en total con 30 Miembros) | 1 (30) | 2 (60) | Consulta semanal de Interacciones cuyo autor y dueño son de Familias distintas. Los Emotes no cuentan | Sin historias aún |

## Invariants

- **INV-1 – Acceso solo del clan:** SI una petición no pertenece a la sesión de un Miembro, ENTONCES el Sistema deberá denegar el acceso a los datos del Clan. Única excepción: tras presentar un Código de Familia válido, se ven los nombres y avatares de esa Familia para elegir perfil (A-6).
- **INV-4 – Sin texto libre entre Miembros:** El Sistema deberá limitar la comunicación entre Miembros a Emotes predefinidos. Los nombres de Miembro y de Carogotchi son etiquetas, no mensajes (A-7).

## Done when

- Un Miembro que vuelve tras unos días sabe quién visitó a su Carogotchi.
- Mueve OKR-1, OKR-3; la banda objetivo se fija al refinar la épica.

## Boundaries

- Non-goal: lo que pertenece a otra épica del Epic Map del PRD.

## References

- parent – _bmad-output/initiative-caromagotchi/initiative-caromagotchi.md, section Capabilities
- prd – _bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md, section Epic map, E08
- architecture – _bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md (AD-3, AD-8 y AD-9, AD-20; contrato wall)

## Notes

- Decision: 2026-12-26 – guardado del PRD para esta épica: Muro por Familia y Muro del Clan: visitas, eclosiones y evoluciones.
- Decision: 2026-12-26 – guardado del PRD para esta épica: Ranking amistoso entre Familias.
- Parked: OQ-10 se cierra al inicio de E08.
- Decision: 2026-12-26 – AD-20: el ranking excluye a los retirados; el Muro conserva su Actividad y marca como no visitable lo oculto.
- Assumption: E08 puede empezar al terminar E06; los hechos de E07 se muestran cuando existan (PRD, E08).
- Waits on epic-visitar-y-ayudar because: Actividad de E02, E05 y E06; puede empezar cuando termina E06.
