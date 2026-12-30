---
title: "Los Miembros se envían Regalos y Emotes"
ticket: 3
status: built
interactive: false
review: "pending"
baseline_revision: "a242202"
---

# Story 6.3 – build result

Contracts commit: `45604a2`, with D-E06-70 to D-E06-84. Implementation: `5cdcb3e` (API and rules) and `faf3dbb` (web). Acceptance tests: `5bf2afe` and `38ff272`. Merges: `aa4ab07` and `9813cfc`. Rulings of the convergence: `a26e6c5`. The twelve icons were approved by a person on 2026-12-30, on the sheet of `ffa816a`.

## Convergence

What was settled while the tests were written and when the tracks met is in `apps/api/test/CONTRACTS-6.3.md` (R119 to R126).

## Figures of the epic

At `05c7ca1`, the last commit of code: `pnpm test` 8,129 tests (`apps/api` 6,958, `rules` 975, `contracts` 184, `content` 12), all green. In the browser, `clan.spec.ts`, `visit.spec.ts`, `gifts-emotes.spec.ts` and `visit-defects.spec.ts` are new, `pnpm e2e:ci` has 68 runs and `pnpm e2e` 2,044 passed, 1 skipped (E03-REQ-31, which needs the built output) and 0 failed. `pnpm e2e:all` was not run: it is only required before a production release. `pnpm lint` and `pnpm art:check` pass.

After the three stories: the review of the epic (M1, `a5c66a7`) and its browser QA (`c06303a`, `84a9e24`, `e5e4490`, `cce0bdf` and `4df0930`, with `cd8908d` in the older tests), ruled as R127 to R132 at the end of `apps/api/test/CONTRACTS-6.3.md` (D-E06-93 to D-E06-96). The simplification of the epic is `191dfa7`, `475df7f`, `0413f72`, `85e969e`, `ed52238`, `03fbea0`, `a16b46c`, `19db9cc`, `10110cd`, `9f78103`, `36b8f23`, `b28d03c` and `05c7ca1`.

## Verification & AC Proof

`social/` is `apps/api/test/social/` and `rules/` is `packages/rules/test/`. «Browser» is `e2e/specs/gifts-emotes.spec.ts`. The map of each requirement is in `CONTRACTS-6.3.md`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E06-REQ-62, E06-REQ-63, E06-REQ-64, E06-REQ-65, E06-REQ-66 | `social/gift.ts`, `rules/src/care.ts`, `care/relative.ts` | `social/gift`, `rules/gift` | Pass |
| E06-REQ-67, E06-REQ-68 | `social/gift.ts` | `social/gift-limit`, `social/retired-gift` | Pass |
| E06-REQ-69, E06-REQ-70, E06-REQ-71, E06-REQ-72 | `social/gift.ts`, `items` | `social/gift`, `social/gift-limit`, `social/gift-races` | Pass |
| E06-REQ-73, E06-REQ-76 | `social/emote.ts` | `social/emote`, `social/gift-limit` | Pass |
| E06-REQ-74, E06-REQ-75 | `emotes.json`, closed schema | `data.unit` of the content, `node/emotes`, `social/gift-access`, `social/retired-gift` | Pass |
| E06-REQ-77, E06-REQ-78 | `policy.ts`, receipt | `social/gift-access`, `social/gift-races` | Pass |
| E06-REQ-79, E06-REQ-80, E06-REQ-81, E06-REQ-82, E06-REQ-83, E06-REQ-84, E06-REQ-85, E06-REQ-91 | `features/visit`, `features/backpack` | Browser | Pass |
| E06-REQ-86 | `visit-icon-maps.ts` | `node/art/visit-icons`, Browser; approval of a person | Pass |
| E06-REQ-87 | – | `social/gift-races`, `social/gift-limit`, `social/inv7`, `metrics/cross-family` | Pass in local D1 |
| E06-REQ-88 | – | Browser (`@ci`) | Pass in local |
| OKR-3 | `okr3CrossFamily` counts gifts, not Emotes | `metrics/cross-family` | Not measured until the game opens |
| INV-1, INV-4, INV-5, INV-7, INV-8, INV-10 | Policy, closed lists, one batch with guards | `social/gift-access`, `social/gift-limit`, `social/gift-races`, `social/inv7` | Pass |

## Build decisions, pending review by the product owner

D-E06-70 to D-E06-96. Also the PINNED points of `CONTRACTS-6.3.md`. All are in the epic.

## Deviations from the documents, now corrected

- Gifted food stops at 5760 and «Elige un regalo» says «No tiene hambre» from there (D-E06-93).
- A toy saves no pending transitions (D-E06-71).
- The browser tests are in `gifts-emotes.spec.ts`, not in `visit.spec.ts`.
- The question of a gift is over its sheet (D-E06-85), and a sheet pauses the two messages of a medicine (D-E06-89).
- «Regalo» and «Emote» stay whole over the bar, with a smaller sky in the visit (D-E06-94).

## NOT VERIFIED

- Both sheets on a real phone, Safari included, and a screen reader.
- Gifts and Emotes at the same instant on a deployed D1, and the rows and CPU of AD-97.
- Whether 1 gift and 5 Emotes a day turn out well, and whether a family misses seeing an Emote before E08.

## Open

- Whether a gifted `infusion`, which still fills the four meters, should respect the cap of D-E06-93, and the other points of step 10 of «Épica E06».

## Pending

- The pull request, its CI run, the verification on `preview` and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E06».
