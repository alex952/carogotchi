---
title: "Se ve cómo está sin leer"
ticket: 2
status: built
interactive: false
review: "pending"
baseline_revision: "9faf3ef"
---

# Story 3.2 – build result

Contracts commit: `d902f22`. Implementation: `24a8351` (art and weight), `5e609e9`, `57d3444` and `4af429b` (web). Acceptance tests: `49c856f`. Merge: `76a17a2`. Rulings of the convergence: `6e5072c`, `38dee3e`, `4c23a40` and `d224930`. Later fixes: `1a3bfb2`, `c68cd58`, `6cdc902`, `2fb1d91` and `228ab96`.

## Convergence

What was settled: `zzz` goes while `bandage` is seen, what turns a pixel on, the exact letters of each layer, the wait of a new stage for its sheet and «Calor» with less motion.

The figures of the whole epic, at its end: Vitest 4,482 tests; `pnpm e2e:ci` 61 tests, 56 of them on `mobile`; 53 PNG of 30,124 bytes (40,870 with `sprites.css`), the largest of 1,040 bytes; contact sheet of 2184×4224 px at `docs/art/hoja-de-contacto.png`. The final gates of the block belong to the pull request.

## Verification & AC Proof

`art/` is `apps/api/test/node/art/`. «Browser» is the spec named under `e2e/specs/`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E03-REQ-33, E03-REQ-35, E03-REQ-36, E03-REQ-37, E03-REQ-55 | `scene/look.ts`, `scene/state.ts`, `styles.css` | Browser (`scene-states`), `art/layers` | Pass |
| E03-REQ-34, E03-REQ-54 | `pet-scene.tsx` | Browser (`scene-states`) | Pass |
| E03-REQ-38, E03-REQ-39, E03-REQ-40, E03-REQ-41, E03-REQ-42, E03-REQ-43, E03-REQ-44 | `look.ts`, `use-playing.ts`, `art/layers/` | Browser (`scene-states`) | Pass |
| E03-REQ-45, E03-REQ-46 | `features/home/`, `use-playing.ts` | Browser (`scene-states`) | Pass |
| E03-REQ-47, E03-REQ-48, E03-REQ-52 | `look.ts`, `use-playing.ts`, `sheets.ts`, the screens of hatching and growing | Browser (`scene-states`, `scene`, `adoption`, `growth-names`) | Pass |
| E03-REQ-49 | `pet-scene.tsx` | Browser (`scene-states`, `care`) | Pass |
| E03-REQ-50, E03-REQ-51, E03-REQ-82 | `look.ts`, `sprites.css`, `features/home/` | Browser (`scene-states`, `care`) | Pass |
| E03-REQ-53, E03-REQ-56, E03-REQ-79 | `art/layers/` | `art/layers`; a person on the contact sheet | Pass |
| E03-REQ-57 | `scripts/art/weight.ts` | `art/weight` | Pass |
| E03-REQ-58 | – | A person with a child | NOT VERIFIED |
| E03-REQ-80, E03-REQ-81 | `look.ts`, `pet-scene.tsx` | Browser (`scene-states`) | Pass |
| OKR-2 | State told by pose, layer and backdrop (E03-REQ-33) | E02 delivers the measure; E03 instruments nothing new | Not measured until the game opens |
| INV-5, INV-10 | Art of the layers; nothing is played before the answer | `art/layers`, browser (`scene-states`), contact sheet | Pass |

## Build decisions, pending review by the product owner

They are in `apps/api/test/CONTRACTS-3.2.md` as PINNED or marked «Decidido por el orquestador; pendiente de revisión del responsable de producto».

1. D-E03-18 to D-E03-21, taken before the build.
2. D-E03-29 to D-E03-33, D-E03-35, D-E03-37, D-E03-38 and D-E03-39, taken while building. All are in the epic.

## Deviations from the documents, now corrected

- Timers instead of `animationend`, `touch` in `Playing`, the end of a growth in the resulting state, the second frames of `rain` and `zzz`, the wait for a sheet and `zzz` under the plaster. The epic design, `DESIGN.md` and `EXPERIENCE.md` say so.
- The `blanket` covers the feet, as E03-REQ-79 asks. `DESIGN.md` said that no layer covers the body.

## NOT VERIFIED

- E03-REQ-58: that a child of about 6 tells the four states apart and finds the key to feed.
- Two real phones, Safari included.

## Pending

- The reading check with a child and the two phones: the story stays `built` until then (D-E03-07).
- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E03».
