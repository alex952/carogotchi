---
title: "Dos Carogotchis tienen una Cita y su Amistad sube"
ticket: 1
status: built
interactive: false
review: "pending"
baseline_revision: "9c6de32"
---

# Story 7.1 – build result

Design and contract brought in line with E06 as built: `b2c1060`. Contracts commit: `67aa19e`. Implementation: `8b60d52` (API and rules) and `fe95966` (web). Acceptance tests: `57cb686`. Converged: `a2d852e`, after the merges `25af41a`, `182a934` and `709390c`.

## What was built

The content of friendship and the limit of one date a day, the rules of a date, migration `0013_friendships.sql`, `POST /api/carogotchis/{id}/date`, the friendship in a visit, the card «Amistad», the button «Cita», the sheet «¿Quién va a la cita?», its question, the scene «¡Cita!» and dates in OKR-3.

## Convergence

What was settled when the tracks met is in `apps/api/test/CONTRACTS-7.1.md`, «Ruled when the tracks met» (R195 to R202). Mutation checks: 150 faults injected.

## Figures of the epic

At `6fdbcf0`, the last commit of code: `pnpm test` 8,952 tests (`apps/api` 7,653, `rules` 1,093, `contracts` 193, `content` 13), all green. In the browser, `friendship.spec.ts` is new, `pnpm e2e:ci` has 71 runs and `pnpm e2e` 2,245 passed and 1 skipped. `pnpm e2e:all` was not run: it is only required before a production release.

After the two stories: the independent review of the epic (no Critical, High or Medium finding and two Low) and its browser QA (no blockers). The fixes of the epic are `7c6e18c`, `8f1ec79`, `9d8d6c0`, `1eca4a5`, `e94fade` and `3089011` (D-E07-29 to D-E07-32 and R255 to R259 in `apps/api/test/CONTRACTS-7.2.md`). The simplification of the epic is `bf9bd07`, `be1dfb9`, `d345fb4`, `99df2d2`, `c59154d`, `0f8068a`, `99c41f9` and `6fdbcf0`.

## Verification & AC Proof

`friendship/` is `apps/api/test/friendship/` and `rules/` is `packages/rules/test/`. «Browser» is `e2e/specs/friendship.spec.ts`. The map of each requirement is in `CONTRACTS-7.1.md`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E07-REQ-01 | `content/src/friendship.json`, `limits.json` | `data.unit` of the content | Pass |
| E07-REQ-02, E07-REQ-03, E07-REQ-04, E07-REQ-05, E07-REQ-06, E07-REQ-07 | `rules/src/friendship.ts`, `rules/src/care.ts` | `rules/friendship`, `friendship/date` | Pass |
| E07-REQ-08 | `0013_friendships.sql` | `friendship/schema`, `node/sql-and-migrations` | Pass in local; the first remote migration is pending |
| E07-REQ-09, E07-REQ-10 | `friendship/date.ts`, `social-routes.ts` | `friendship/date`, `interactions.unit` of the contracts | Pass |
| E07-REQ-11, E07-REQ-12, E07-REQ-13 | `policy.ts`, `social-routes.ts` | `friendship/date-access`, `friendship/date-limit`, `policy.unit`, Browser (`@ci`) | Pass |
| E07-REQ-14, E07-REQ-15, E07-REQ-16 | `rules/src/friendship.ts`, `care/date.ts`, `usage/daily-usage.ts` | `friendship/date-access`, `friendship/date-limit` | Pass |
| E07-REQ-17, E07-REQ-18, E07-REQ-19 | `friendship/date.ts`, `activity/facts.ts` | `friendship/date` | Pass |
| E07-REQ-20 | `metrics/queries.ts` | `metrics/cross-family` | Pass |
| E07-REQ-21, E07-REQ-22, E07-REQ-23 | Guards, receipt, the unique key of the pair | `friendship/date-races` | Pass in local D1 |
| E07-REQ-24 | `friendship/queries.ts`, `social/page.ts` | `friendship/page` | Pass |
| E07-REQ-25, E07-REQ-26, E07-REQ-27, E07-REQ-28, E07-REQ-29, E07-REQ-30 | `features/visit`, `scene/date-scene.tsx` | Browser | Pass |
| E07-REQ-31 | `features/visit`, `visit-icon-maps.ts` | Browser, `node/art/visit-icons`; art approved by the product owner on 2026-12-31 | Pass; no real screen reader |
| E07-REQ-32 | – | `friendship/`, `metrics/cross-family`, `social/inv7`, `entry/all-routes` | Pass |
| E07-REQ-33 | – | Browser (`@ci`) | Pass in local |
| E07-REQ-34 | – | A person on `preview`, with two phones | NOT VERIFIED |
| E07-REQ-57 | Nothing: story 8.2 of E08 is not built | – | Deferred to E08, which connects it |
| OKR-3 | `okr3CrossFamily` counts dates | `metrics/cross-family` | Not measured until the game opens |
| INV-1, INV-4, INV-7, INV-8, INV-10 | Policy, closed schemas, one batch with guards | `friendship/date-access`, `friendship/date-limit`, `friendship/date-races`, `social/inv7` | Pass |

## Build decisions, pending review by the product owner

D-E07-11 to D-E07-19. D-E07-20 is of the product owner. Also the PINNED points of `CONTRACTS-7.1.md`. All are in the epic.

## Deviations from the documents

- The card is under the send buttons (D-E07-13), «¡Vale!» waits 400 ms (D-E07-14), the hearts of the scene are in a triangle (D-E07-17) and the icon of «Cita» is two hearts (D-E07-20). `EXPERIENCE.md` and `DESIGN.md` still say otherwise: escalated in the design of the epic, «Escalado al sistema UX».

## NOT VERIFIED

- E07-REQ-34, two phones of different Families.
- Safari, a real phone, the back of the system and a screen reader.
- Migration `0013` and dates at the same instant on a deployed D1, the rows and CPU of AD-106 and anything on `preview`.

## Pending

- The pull request, its CI run, the verification on `preview` and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E07».
