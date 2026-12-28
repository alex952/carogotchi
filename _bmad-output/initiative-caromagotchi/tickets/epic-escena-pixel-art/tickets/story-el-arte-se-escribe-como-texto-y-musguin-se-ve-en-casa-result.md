---
title: "El arte se escribe como texto y Musguín se ve en Casa"
ticket: 1
status: built
interactive: false
review: "pending"
baseline_revision: "935e7b9"
---

# Story 3.1 – build result

Contracts commit: `c76aba5`. Implementation: `24888d1` (generator and CI gate) and `49e6bc6` (web). Acceptance tests: `71fe09d`. Merge: `22c96a3`. Rulings of the convergence: `6964471`, `60bb431` and `9faf3ef`. Later fixes: `6080821`, `cec0b22`, `2fb1d91`, `bf892ff`, `a986422`, `38c02ee` and `228ab96`.

## Convergence

What the two tracks settled is at the end of `CONTRACTS-3.1.md`, with the places where the contract pins the documents.

The figures of the whole epic, at its end: Vitest 4,482 tests; `pnpm e2e:ci` 61 tests, 56 of them on `mobile`; 53 PNG of 30,124 bytes (40,870 with `sprites.css`), the largest of 1,040 bytes; contact sheet of 2184×4224 px at `docs/art/hoja-de-contacto.png`. The final gates of the block belong to the pull request.

## Verification & AC Proof

`art/` is `apps/api/test/node/art/`. «Browser» is the spec named under `e2e/specs/`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04 | `apps/web/art/`, `scripts/art/parse.ts` and `legend.ts` | `art/build`, `art/png`, `art/rules`, `art/compose`, `art/repository` | Pass |
| E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-08 | `compose.ts`, `layout.ts`, `png.ts` | `art/compose`, `art/build`, `art/png`, browser (`scene`) | Pass |
| E03-REQ-09, E03-REQ-10, E03-REQ-11 | `build.ts`, `manifest.ts`, `css.ts` | `art/build`, `art/compose`, `art/repository`, browser (`scene`) | Pass |
| E03-REQ-12, E03-REQ-13, E03-REQ-77 | `build.ts`, `files.ts` | `art/check`, `art/png`, `art/build`, `art/repository` | Pass |
| E03-REQ-14, E03-REQ-15, E03-REQ-16, E03-REQ-17, E03-REQ-18, E03-REQ-19, E03-REQ-20, E03-REQ-21, E03-REQ-76 | `parse.ts`, `validate.ts` | `art/rules`, `art/compose` | Pass |
| E03-REQ-22 | Step `art:check` of `.github/workflows/ci.yml` | `node/ci-workflow`, `art/repository` | Pass in local |
| E03-REQ-23, E03-REQ-24, E03-REQ-25, E03-REQ-26 | `scene/sprite.tsx`, `sprites.css`, `styles.css` | Browser (`scene`), `art/build` | Pass |
| E03-REQ-27 | `art/species/musguin.art.txt` | `art/repository`; a person on the contact sheet | Pass |
| E03-REQ-28, E03-REQ-29, E03-REQ-78 | `scene/pet-scene.tsx`, `features/home/`, `art/layers/nest.art.txt` | Browser (`scene`, `adoption`), `art/build` | Pass, with D-E03-41 |
| E03-REQ-30, E03-REQ-31 | `sprite.tsx`, `sheets.ts`, `public/_headers` | Browser (`scene`), `art/build` | Pass in local; `Cache-Control` only against the built output |
| E03-REQ-32 | `scene.spec.ts` | Browser (`@ci`) | Pass in local |
| INV-10 | The web only paints what E02 answers | Browser (`scene`) | Pass |

## Build decisions, pending review by the product owner

They are in `apps/api/test/CONTRACTS-3.1.md` as PINNED or marked «Decidido por el orquestador; pendiente de revisión del responsable de producto».

1. Every `pet-screen` is a `PetScene` (D-E03-41).
2. A sheet that failed is asked for again when the connection comes back (D-E03-34).
3. With forced colours the meters keep their filled segments and the scene keeps its colours (D-E03-36).

## Deviations from the documents, now corrected

- `PetScene` has `still`, `onTouch` and `children`, and the manifest has `nestSpecies`. The epic design says so.
- `art:check` also refuses data in `IEND` and after the lines of `IDAT`.

## NOT VERIFIED

- E03-REQ-22 in a real CI run that goes red with broken art.
- That the edge applies the two rules of `Cache-Control`, a real phone and Safari.

## Pending

- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E03».
