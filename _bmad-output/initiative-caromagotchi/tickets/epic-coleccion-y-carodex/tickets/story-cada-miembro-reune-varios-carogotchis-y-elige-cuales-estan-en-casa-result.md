---
title: "Cada Miembro reúne varios Carogotchis y elige cuáles están en casa"
ticket: 1
status: built
interactive: false
review: "pending"
baseline_revision: "6777d97"
---

# Story 5.1 – build result

Decisions before the build: `7aa3b1d`. Contracts commit: `5ff905e`. Implementation: `a5c9c4c` (rules), `e425d0c` (API) and `52b24eb` (web). Acceptance tests: `43974ec`, `468a49d` and `ad0c044`. Merges: `998a952` and `367a159`. Rulings of the convergence: `45cd320`, `624daf6`, `d195f9d` and `c446407`; tests from the mutation checks: `4bde521`. Later fixes: `22b9ca8` (D-E05-69) and `13e39f6` (D-E05-70).

## Convergence

What was settled when the tracks met is in `apps/api/test/CONTRACTS-5.1.md`, «Ruled when the tracks met» (14 rulings). Mutation checks: 90 of 91 killed.

## Figures of the epic

At `a639bdd`: Vitest 6,479 tests (`apps/api` 5,543, `rules` 758, `contracts` 169, `content` 9), all green. In the browser, `collection.spec.ts`, `eggs.spec.ts` and `carodex.spec.ts` are new, and `pnpm e2e:ci` has 66 runs (61 `@ci` tests on `mobile`). The simplification of the epic is `d61552b`, `a873996`, `466816a`, `9447d2c` and `a639bdd`. Independent security and correctness review: nothing critical, high or medium, and two low findings. Low 1, the metrics after a reactivation, is fixed in `17bad28`; Low 2, the author address in the commits, is an open choice of the owner. Browser QA of the block (Chromium, at 360×740, 320×480 and 1280×800): no blocker, one major defect (a double tap on «A descansar») and two cosmetic ones, all fixed (`22b9ca8`, `13e39f6` and `9d69763`), plus `cc9f33b`. The other gates, at `a639bdd`: `pnpm lint`, `pnpm typecheck` and `pnpm art:check` pass.

Full browser suite: at `a639bdd` (the only later commit before this file was updated, `fe53ef7`, changes documents only), `pnpm e2e` (`mobile`, plus `desktop` for the smoke spec and `@desktop`), with 4 workers: 1,640 passed, 1 skipped (an older test of `scene.spec.ts` about served files) and 0 failed. `pnpm e2e:ci`: 66 passed. `pnpm e2e:all` was not run: it is only required before a production release.

## Verification & AC Proof

`collection/` is `apps/api/test/collection/` and `rules/` is `packages/rules/test/`. «Browser» is `e2e/specs/collection.spec.ts`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E05-REQ-01 | `0010_carogotchi_rest.sql` | `collection/schema` | Pass |
| E05-REQ-02, E05-REQ-08, E05-REQ-09, E05-REQ-10 | `care/home.ts`, `rules/src/care.ts`, `clan.json` | `collection/come-home`, `rules/rest` | Pass |
| E05-REQ-03, E05-REQ-04 | `care/home.ts`, `rules/src/care.ts` | `collection/rest`, `collection/both-commands`, `rules/rest` | Pass |
| E05-REQ-05, E05-REQ-06, E05-REQ-79 | `restedAt` in `CareState` | `collection/while-resting`, `rules/properties`, `rules/care-actions` | Pass |
| E05-REQ-07, E05-REQ-12, E05-REQ-15 | `policy.ts`, `care/queries.ts`, `care/carogotchis.ts` | `collection/visibility` | Pass |
| E05-REQ-11, E05-REQ-24 | `care/retirement.ts`, `rebase` | `collection/rest-retirement`, `rules/rest` | Pass |
| E05-REQ-13, E05-REQ-14, E05-REQ-77 | `carogotchisAtHomeBelow`, `nonEggAtHomeAtLeast`, `bumpMember` | `collection/rest-races` | Pass |
| E05-REQ-16, E05-REQ-17 | `pet-strip.tsx`, `pet-choice.ts`, `entry.tsx` | Browser | Pass |
| E05-REQ-18, E05-REQ-19, E05-REQ-20, E05-REQ-78 | `pets-sheet.tsx`, `confirm-dialog.tsx`, `changed-text.ts` | Browser | Pass |
| E05-REQ-21, E05-REQ-22 | – | The whole of `rules/rest` and `collection/`, `entry/all-routes` | Pass |
| E05-REQ-23 | – | Browser (`@ci`) | Pass in local |
| INV-1, INV-5, INV-7, INV-9, INV-10 | Policy, frozen state, one batch | `collection/visibility`, `collection/while-resting`, `rules/properties`, `collection/rest-races` | Pass |

## Build decisions, pending review by the product owner

D-E05-12 to D-E05-46, taken before the build, D-E05-69 and D-E05-70. Also the rulings and PINNED points of `CONTRACTS-5.1.md`. D-E05-47 and D-E05-48 are of the product owner. All are in the epic.

## Deviations from the documents, now corrected

- The strip shows only with something to choose or an egg that waits (D-E05-27, which changes UXQ-86).
- What is said of a rest is read inside «Todos» (D-E05-45), and the question takes no touch for 400 ms (D-E05-69).
- The badge of one that rests is a deckchair and not the «Z» (D-E05-48), since story 5.2.

## NOT VERIFIED

- A real phone, Safari included, the back button of Android and a screen reader.
- The check between columns of `0010` and two batches at the same instant on a deployed D1.
- That three at home is the right number for a child.

## Pending

- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E05».
