---
title: "Las Especies de amistad y las pestañas tienen su arte"
ticket: 4
status: built
interactive: false
review: "pending"
baseline_revision: "845c406"
---

# Story 3.4 – build result

Contracts commit: `08868ea`. Implementation: `ada27c9`, `f74dc52` and `eb956a0`. Acceptance tests: `da6d581`. Merge: `1e5128c`. Rulings of the convergence: `e678d4b`. Joined with stories 3.2 and 3.3 in `a2383be`; `gift` and the contact sheet in `dfe8f88`.

## Convergence

The shine of Farolete was moved off its light and one tail of the baby of Trenzo now stands apart. Two tests were added: the window of the egg of Farolete has no bars and no file of `apps/web/src` names the contact sheet.

The figures of the whole epic, at its end: Vitest 4,482 tests; `pnpm e2e:ci` 61 tests, 56 of them on `mobile`; 53 PNG of 30,124 bytes (40,870 with `sprites.css`), the largest of 1,040 bytes; contact sheet of 2184×4224 px at `docs/art/hoja-de-contacto.png`. The final gates of the block belong to the pull request.

## Verification & AC Proof

`art/` is `apps/api/test/node/art/`. «Browser» is the spec named under `e2e/specs/`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E03-REQ-68, E03-REQ-69 | `art/species/{trenzo,farolete}.art.txt` | `art/friendship`, `art/species` | Pass |
| E03-REQ-70 | `art/layers/gift.art.txt` | `art/gift` | Pass |
| E03-REQ-71 | `app/tab-icon-maps.ts`, `app/tab-icon.tsx` | `art/tab-icons` | Pass; no screen paints them until E04 |
| E03-REQ-72, E03-REQ-73 | `scripts/art/contact-sheet.ts` | `art/contact-sheet` | Pass |
| E03-REQ-74, E03-REQ-75 | The art of the epic | The product owner, on the contact sheet, 2026-12-28 | Approved, with the doubts noted in `pasos-humanos.md` |
| INV-5 | No drawing suggests death | Contact sheet | Pass |

## Build decisions, pending review by the product owner

They are in `apps/api/test/CONTRACTS-3.4.md` as PINNED or marked «Decidido por el orquestador; pendiente de revisión del responsable de producto».

1. D-E03-25 to D-E03-28, in the epic.
2. The tab icons live in `tab-icon-maps.ts` (D-E03-40).

## Deviations from the documents, now corrected

- `icon.tsx` does not change: the maps are in `tab-icon-maps.ts`. The epic and its design say so.
- The contact sheet has one line per Species and stage, the skies with their layers, `unknown` and the icons. `DESIGN.md` and the epic design say so.

## NOT VERIFIED

- The colours with which `TabIcon` paints, until E04 shows one.

## Pending

- The review of D-E03-25 to D-E03-28.
- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E03».
