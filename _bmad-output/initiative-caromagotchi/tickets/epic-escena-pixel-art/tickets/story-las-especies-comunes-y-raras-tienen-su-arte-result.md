---
title: "Las Especies comunes y raras tienen su arte"
ticket: 3
status: built
interactive: false
review: "pending"
baseline_revision: "d902f22"
---

# Story 3.3 – build result

Contracts commit: `d1c8bae`. Implementation: `353fc0a` (rule 8), `8463984` and `89e39db` (drawings). Acceptance tests: `0a2c1f6`. Merge: `1dd0476`. Rulings of the convergence: `845c406`. Joined with stories 3.2 and 3.4 in `a2383be`.

## Convergence

The adult of Nubelo was redrawn so that rows 27 and 28 are only its feet, and the stripe of the egg of Rocalín was moved to reach both sides. A test of three equal bodies was corrected and one more asks the adult shell of Caracola for one turn more.

The figures of the whole epic, at its end: Vitest 4,482 tests; `pnpm e2e:ci` 61 tests, 56 of them on `mobile`; 53 PNG of 30,124 bytes (40,870 with `sprites.css`), the largest of 1,040 bytes; contact sheet of 2184×4224 px at `docs/art/hoja-de-contacto.png`. The final gates of the block belong to the pull request.

## Verification & AC Proof

`art/` is `apps/api/test/node/art/`. «Browser» is the spec named under `e2e/specs/`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E03-REQ-59 | `art/species/{nubelo,rocalin,chispin,caracola,lunilla}.art.txt` and the generated files | `art/species` | Pass |
| E03-REQ-60, E03-REQ-61 | The five sources | `art/species`; a person on the contact sheet | Pass |
| E03-REQ-62, E03-REQ-63, E03-REQ-64, E03-REQ-65, E03-REQ-66 | The five sources | `art/species`; a person on the contact sheet | Pass |
| E03-REQ-67 | `checkDistinct` in `scripts/art/validate.ts` | `art/distinct` | Pass |
| INV-5 | No drawing suggests death | Contact sheet | Pass |

## Build decisions, pending review by the product owner

They are in `apps/api/test/CONTRACTS-3.3.md` as PINNED or marked «Decidido por el orquestador; pendiente de revisión del responsable de producto».

1. D-E03-22 to D-E03-24, in the epic.
2. The strict readings of the feet of Nubelo, the band of its egg and the stripe of that of Rocalín.

## Deviations from the documents, now corrected

None of its own.

## NOT VERIFIED

- That no drawing resembles the character of another product is judged by a person, not by a test.

## Pending

- The review of D-E03-22 to D-E03-24.
- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E03».
