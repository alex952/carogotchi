---
title: "La Amistad entre familias distintas concede huevos de amistad"
ticket: 2
status: built
interactive: false
review: "pending"
baseline_revision: "9c6de32"
---

# Story 7.2 – build result

Contracts commit: `8cda041`. Implementation: `252cecf` (API) and `62eb52c` (web). Acceptance tests: `c56448b`. Converged: `a046f55`, after the merges `4d8c12b` and `a339b02`.

## What was built

The eggs of friendship that a date grants to both owners, their Species, the prize «¡Huevo de amistad!» after the scene, the egg and the dates left on the card, «Por una amistad» in «Huevos esperando» and the counter `okr4TopFamilyPair`. No migration, route, rule or content is new.

## Convergence

What was settled when the tracks met is in `apps/api/test/CONTRACTS-7.2.md`, «What was ruled when the tracks met» (R249 to R254). Mutation checks: 113 faults injected.

## Figures of the epic

At `6fdbcf0`, the last commit of code: `pnpm test` 8,952 tests (`apps/api` 7,653, `rules` 1,093, `contracts` 193, `content` 13), all green. In the browser, `friendship.spec.ts` is new, `pnpm e2e:ci` has 71 runs and `pnpm e2e` 2,245 passed and 1 skipped. `pnpm e2e:all` was not run: it is only required before a production release.

After the two stories: the independent review of the epic (no Critical, High or Medium finding and two Low) and its browser QA (no blockers). The fixes of the epic are `7c6e18c`, `8f1ec79`, `9d8d6c0`, `1eca4a5`, `e94fade` and `3089011` (D-E07-29 to D-E07-32 and R255 to R259 in `apps/api/test/CONTRACTS-7.2.md`). The simplification of the epic is `bf9bd07`, `be1dfb9`, `d345fb4`, `99df2d2`, `c59154d`, `0f8068a`, `99c41f9` and `6fdbcf0`.

## Verification & AC Proof

`friendship/` is `apps/api/test/friendship/` and `rules/` is `packages/rules/test/`. «Browser» is `e2e/specs/friendship.spec.ts`. The map of each requirement is in `CONTRACTS-7.2.md`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E07-REQ-35 | `friendship/date.ts` | `friendship/eggs`, `friendship/eggs-backlog` | Pass |
| E07-REQ-36 | `friendship/eggs.ts`, `grants` | `friendship/eggs`, `social/inv7` | Pass |
| E07-REQ-37 | `friendship/date.ts` | `friendship/eggs`, Browser | Pass |
| E07-REQ-38 | `friendship/date.ts` | `friendship/eggs-backlog`, `friendship/eggs-home` | Pass |
| E07-REQ-39, E07-REQ-40 | `friendship/eggs.ts`, `collection/eggs.ts` | `friendship/eggs-species`, `rules/pick` | Pass |
| E07-REQ-41 | Nothing counts who is at home | `friendship/eggs`, `friendship/eggs-races` | Pass |
| E07-REQ-42 | `egg.claim` of E05, `features/home` | `friendship/eggs-home`, Browser | Pass |
| E07-REQ-43 | `friendship/eggs.ts` | `friendship/eggs` | Pass |
| E07-REQ-44 | `friendship/eggs.ts`, `contracts/src/activity.ts` | `friendship/eggs`, `collection.unit` of the contracts | Pass |
| E07-REQ-45 | Built in E05 | `friendship/eggs-home` | Pass |
| E07-REQ-46 | `features/metrics` | `metrics/family-pairs` | Pass |
| E07-REQ-47 | `versionIs` of the pair, the unique `grant_key` | `friendship/eggs-races` | Pass in local D1 |
| E07-REQ-48, E07-REQ-49 | `features/visit` | Browser, `node/art/visit-icons`, `node/dates-to-egg` | Pass |
| E07-REQ-50, E07-REQ-51 | `features/visit`, `features/home`, `entry.tsx` | Browser | Pass |
| E07-REQ-52 | Built in E05 | Browser | Pass |
| E07-REQ-53, E07-REQ-54 | – | `rules/friendship`, `friendship/` | Pass |
| E07-REQ-55 | – | Browser (`@ci`) | Pass in local |
| E07-REQ-56 | – | The product owner, with the real figures of weeks 2 and 4 | NOT VERIFIED |
| OKR-4 | `egg.granted` and `carogotchi.hatched` with `origin` `friendship` | `friendship/eggs-home`, `metrics/family-pairs` | Not measured until the game opens |
| INV-1, INV-3, INV-10 | Policy, eggs only from a date, one batch with guards | `friendship/eggs`, `friendship/eggs-races`, `social/inv7` | Pass |

## Build decisions, pending review by the product owner

D-E07-21 to D-E07-26 and D-E07-29 to D-E07-32. D-E07-27 and D-E07-28 are of the product owner. Also the PINNED points of `CONTRACTS-7.2.md`. All are in the epic.

## Deviations from the documents

- The line of the card says how many dates are left (D-E07-27 and D-E07-29), «Huevos esperando» says «Por una amistad» (D-E07-21), the prize that follows the scene waits 1000 ms (D-E07-30) and «Elige otro» is only said if another one can go (D-E07-32). The requirements of the epic say what was built; `EXPERIENCE.md` and `DESIGN.md` are escalated in the design of the epic.

## NOT VERIFIED

- E07-REQ-56, the pace of the eggs with real data.
- Safari, a real phone, the back of the system and a screen reader.
- A milestone at the same instant on a deployed D1, the sixteen hours of warmth and anything on `preview`.

## Open

- The points of «Puntos para el responsable de producto» of the design of the epic.

## Pending

- The pull request, its CI run, the verification on `preview` and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E07».
