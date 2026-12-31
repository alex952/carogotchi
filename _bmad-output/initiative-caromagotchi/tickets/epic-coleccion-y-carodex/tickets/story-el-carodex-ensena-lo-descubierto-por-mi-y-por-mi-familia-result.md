---
title: "El Carodex enseña lo descubierto por mí y por mi Familia"
ticket: 3
status: done
interactive: false
review: "pending"
baseline_revision: "fe7dc12"
---

# Story 5.3 – build result

Contracts commit: `cd0c3aa`, with D-E05-57 to D-E05-63. Implementation: `1a1a67d` (API) and `c223199` (web). Acceptance tests: `dbbb73c` and `f9f6d52`. Merges: `d49205b` and `bf80b2d`. Rulings of the convergence: `8ca1275`; tests from the mutation checks: `dfa6909`. Later fixes: `8110251` (D-E05-72) and `385a924` (the sickness of one that rests, ruling 11).

## Convergence

What was settled when the tracks met is in `apps/api/test/CONTRACTS-5.3.md`, «Ruled when the tracks met» (11 rulings). Mutation checks: 108 of 111 killed; the three survivors are equivalent.

## Figures of the epic

At `680990f`: Vitest 6,479 tests (`apps/api` 5,543, `rules` 758, `contracts` 169, `content` 9), all green. In the browser, `collection.spec.ts`, `eggs.spec.ts` and `carodex.spec.ts` are new, and `pnpm e2e:ci` has 66 runs (61 `@ci` tests on `mobile`). The simplification of the epic is `31980ba`, `6176be1`, `c751e30`, `d2c771c` and `680990f`. Independent security and correctness review: nothing critical, high or medium, and two low findings. Low 1, the metrics after a reactivation, is fixed in `385a924`; Low 2, the author address in the commits, is an open choice of the owner. Browser QA of the block (Chromium, at 360×740, 320×480 and 1280×800): no blocker, one major defect (a double tap on «A descansar») and two cosmetic ones, all fixed (`e2ac195`, `340248f` and `32c1a04`), plus `8110251`. The other gates, at `680990f`: `pnpm lint`, `pnpm typecheck` and `pnpm art:check` pass.

Full browser suite: at `680990f` (the only later commit before this file was updated, `d9cac18`, changes documents only), `pnpm e2e` (`mobile`, plus `desktop` for the smoke spec and `@desktop`), with 4 workers: 1,640 passed, 1 skipped (an older test of `scene.spec.ts` about served files) and 0 failed. `pnpm e2e:ci`: 66 passed. `pnpm e2e:all` was not run: it is only required before a production release.

## Verification & AC Proof

`collection/` is `apps/api/test/collection/`, `metrics/` is `apps/api/test/metrics/` and `node/` is `apps/api/test/node/`. «Browser» is `e2e/specs/carodex.spec.ts`. The map of each requirement is in `CONTRACTS-5.3.md`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E05-REQ-55, E05-REQ-57, E05-REQ-59 | `care/queries.ts`, `collection/carodex.ts` | `collection/carodex`, `collection/retired-species` | Pass |
| E05-REQ-56, E05-REQ-62 | `hatch` of `care/commands.ts` | `collection/new-species` | Pass |
| E05-REQ-58 | `metrics/figures.ts` | `metrics/rest-and-sickness` | Pass |
| E05-REQ-60, E05-REQ-61, E05-REQ-74 | `carodex-routes.ts`, `policy.ts` | `collection/family-carodex`, `collection/carodex`, `entry/all-routes` | Pass |
| E05-REQ-63 | `metrics/queries.ts` | `metrics/friendship-eggs` | Pass |
| E05-REQ-64, E05-REQ-65, E05-REQ-67, E05-REQ-68, E05-REQ-70 | `features/carodex/` | Browser | Pass |
| E05-REQ-66 | `rarity-icon-maps.ts`, `rarity-signs.tsx` | `node/art/rarity-icons`, `node/art/contact-sheet`; Browser | Pass on the drawings, approved on 2026-12-29 (D-E05-42); browser pass |
| E05-REQ-69 | `species-sheet.tsx` | Browser | Pass |
| E05-REQ-71 | `new-species-screen.tsx`, `entry.tsx` | Browser | Pass |
| E05-REQ-72, E05-REQ-73 | `carodex-screen.tsx`, `species-card.tsx`, `Sprite` | Browser | Pass |
| E05-REQ-75 | – | The files of the API above | Pass |
| E05-REQ-76 | – | Browser (`@ci`) | Pass in local |
| OKR-4 | `okr4.friendshipEggsHatched` | `metrics/friendship-eggs` | 0 until E07 |
| INV-1, INV-7, INV-10 | The session says whose Carodex it is | `collection/family-carodex`, `collection/carodex` | Pass |

## Build decisions, pending review by the product owner

D-E05-57 to D-E05-63, D-E05-65 to D-E05-68 and D-E05-72. Also the rulings and PINNED points of `CONTRACTS-5.3.md`. All are in the epic. The product owner approved the star and the hearts and agreed «+N» (D-E05-64) on 2026-12-29.

## Deviations from the documents, now corrected

- A card of «Familia» shows 4 avatars at most and «+N», and its description says how many (D-E05-64).
- The segments stay in view from 560 px of height (D-E05-65).
- The figures of sickness of a closed week can change when a Carogotchi comes home (D-E05-63).

## NOT VERIFIED

- A real phone, Safari included, the back button of Android and a screen reader.
- Two hatchings at the same instant on a deployed D1.
- That a child understands the star and the hearts.

## Open

- The position of the list when changing tab (UXQ-159) and the side panels from 600 px (UXQ-160).

## Pending

- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E05».
