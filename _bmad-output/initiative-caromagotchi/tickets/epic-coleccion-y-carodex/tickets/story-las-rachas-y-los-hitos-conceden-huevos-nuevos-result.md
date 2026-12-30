---
title: "Las rachas y los hitos conceden Huevos nuevos"
ticket: 2
status: built
interactive: false
review: "pending"
baseline_revision: "4bde521"
---

# Story 5.2 – build result

Contracts commit: `7579cd5`, with D-E05-47 to D-E05-55. Implementation: `ec2388f` (rules), `4123473` (API), `5cf3343` and `fb20075` (web). Acceptance tests: `e95c660`, `1c81d3c` and `48a1536`. Merges: `16d169c` and `91612fe`. Rulings of the convergence: `46aa448`, `1ab1f62`, `266b81f` and `bf00925`; tests from the mutation checks: `516560d`. Later fixes: `f765ed6` (D-E05-56) and `9d69763` (D-E05-71).

## Convergence

What was settled when the tracks met is in `apps/api/test/CONTRACTS-5.2.md`, «Ruled when the tracks met» (14 rulings). Mutation checks: in the API and the rules, 45 of 45 killed; in the web, 56 of 62. Of the six survivors, three are invisible, two drop a request that ruling 8 does not require and one guards an answer that the API never gives.

## Figures of the epic

At `a639bdd`: Vitest 6,479 tests (`apps/api` 5,543, `rules` 758, `contracts` 169, `content` 9), all green. In the browser, `collection.spec.ts`, `eggs.spec.ts` and `carodex.spec.ts` are new, and `pnpm e2e:ci` has 66 runs (61 `@ci` tests on `mobile`). The simplification of the epic is `d61552b`, `a873996`, `466816a`, `9447d2c` and `a639bdd`. Independent security and correctness review: nothing critical, high or medium, and two low findings. Low 1, the metrics after a reactivation, is fixed in `17bad28`; Low 2, the author address in the commits, is an open choice of the owner. Browser QA of the block (Chromium, at 360×740, 320×480 and 1280×800): no blocker, one major defect (a double tap on «A descansar») and two cosmetic ones, all fixed (`22b9ca8`, `13e39f6` and `9d69763`), plus `cc9f33b`. The other gates, at `a639bdd`: `pnpm lint`, `pnpm typecheck` and `pnpm art:check` pass.

Full browser suite: at `a639bdd` (the only later commit before this file was updated, `fe53ef7`, changes documents only), `pnpm e2e` (`mobile`, plus `desktop` for the smoke spec and `@desktop`), with 4 workers: 1,640 passed, 1 skipped (an older test of `scene.spec.ts` about served files) and 0 failed. `pnpm e2e:ci`: 66 passed. `pnpm e2e:all` was not run: it is only required before a production release.

## Verification & AC Proof

`collection/` is `apps/api/test/collection/` and `rules/` is `packages/rules/test/`. «Browser» is `e2e/specs/eggs.spec.ts`. The map of each requirement is in `CONTRACTS-5.2.md`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E05-REQ-25, E05-REQ-26, E05-REQ-27 | `content/src/species/`, `species-schema.ts` | `node/art/species`, `rules/content`, `data.unit` | Pass |
| E05-REQ-28, E05-REQ-29, E05-REQ-80 | `rules/src/pick.ts`, `collection/eggs.ts` | `rules/pick`, `collection/eggs`, `collection/retired-species` | Pass |
| E05-REQ-30 | `clan.json`, `adopt` | `adoption/species-draw` | Pass |
| E05-REQ-31, E05-REQ-32 | `content/src/species/` | `collection/rare-eggs` | Pass |
| E05-REQ-33, E05-REQ-34, E05-REQ-35, E05-REQ-36, E05-REQ-53, E05-REQ-81 | `0011_streaks.sql`, `rules/src/streak.ts`, `collection/streaks.ts` | `collection/streak`, `rules/streak` | Pass |
| E05-REQ-37, E05-REQ-38, E05-REQ-39, E05-REQ-40 | `collection/eggs.ts`, `grants` | `collection/streak`, `collection/eggs` | Pass |
| E05-REQ-41, E05-REQ-42, E05-REQ-43, E05-REQ-44 | `claim` of `care/home.ts`, `policy.ts` | `collection/claim` | Pass |
| E05-REQ-45 | Guards, unique key, primary key | `collection/claim-races` | Pass |
| E05-REQ-46 | `streakReactivation` | `collection/streak-reactivation` | Pass |
| E05-REQ-47, E05-REQ-48 | `prize-screen.tsx`, `entry.tsx` | Browser | Pass |
| E05-REQ-49 | `pets-sheet.tsx`, `pet-strip.tsx` | Browser | Pass |
| E05-REQ-50, E05-REQ-51 | – | `rules/streak`, `rules/pick`, `collection/`, `entry/all-routes` | Pass |
| E05-REQ-52 | `loadEggGrant` | `collection/claim`; Browser (`@ci`) | Pass in the API; browser pass in local |
| E05-REQ-54 | – | A person on `preview`, after the merge (D-E05-43) | NOT VERIFIED |
| OKR-2 | Streak and its eggs | `collection/streak` | Not measured until the game opens |
| INV-1, INV-3, INV-5, INV-7, INV-10 | Policy, only play grants, one batch | `collection/claim`, `collection/eggs`, `collection/claim-races` | Pass |

## Build decisions, pending review by the product owner

D-E05-49 to D-E05-56 and D-E05-71. Also the rulings and PINNED points of `CONTRACTS-5.2.md`. All are in the epic. The product owner approved the resting badge and the screens of this story on 2026-12-29.

## Deviations from the documents, now corrected

- «Todos» carries the gift mark while an egg waits (D-E05-29, which changes UXQ-83).
- The reason of an egg comes in `granted` (D-E05-40), and nothing of it shows in Casa before the prize (D-E05-56).
- After the prize the focus goes to the pet of Casa, since ruling 5 of `CONTRACTS-5.3.md`.

## NOT VERIFIED

- E05-REQ-54, three real days in a row.
- A real phone, Safari included, the back button of Android and a screen reader.
- Two batches at the same instant on a deployed D1, and the rows and CPU of AD-77.
- That the chances of each Species feel right to a child.

## Open

- «Traer a casa» is a secondary button and `DESIGN.md` says primary (UXQ-161).

## Pending

- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E05».
