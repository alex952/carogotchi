---
title: "Cada Miembro ve el Clan y visita a los Carogotchis de otros"
ticket: 1
status: built
interactive: false
review: "pending"
baseline_revision: "a242202"
---

# Story 6.1 – build result

Decisions before the build: `7251d2a` (D-E06-12 to D-E06-45). Icons for approval: `ffa816a`. Contracts commit: `87fd879`. Implementation: `a762c94` (API and rules) and `00c2ba4` (web). Acceptance tests: `6274386` and `6c19449`. Merges: `8a8f2ef` and `08751b3`. Rulings of the convergence: `ac4df8a`. Later fix, from the mutation checks: `3da49db` (an answer that comes just after its screen is left).

## Convergence

What was settled when the tracks met is in `apps/api/test/CONTRACTS-6.1.md`, «Ruled when the tracks met» (8 rulings).

## Figures of the epic

At `05c7ca1`, the last commit of code: `pnpm test` 8,129 tests (`apps/api` 6,958, `rules` 975, `contracts` 184, `content` 12), all green. In the browser, `clan.spec.ts`, `visit.spec.ts`, `gifts-emotes.spec.ts` and `visit-defects.spec.ts` are new, `pnpm e2e:ci` has 68 runs and `pnpm e2e` 2,044 passed, 1 skipped (E03-REQ-31, which needs the built output) and 0 failed. `pnpm e2e:all` was not run: it is only required before a production release. `pnpm lint` and `pnpm art:check` pass.

After the three stories: the review of the epic (M1, `a5c66a7`) and its browser QA (`c06303a`, `84a9e24`, `e5e4490`, `cce0bdf` and `4df0930`, with `cd8908d` in the older tests), ruled as R127 to R132 at the end of `apps/api/test/CONTRACTS-6.3.md` (D-E06-93 to D-E06-96). The simplification of the epic is `191dfa7`, `475df7f`, `0413f72`, `85e969e`, `ed52238`, `03fbea0`, `a16b46c`, `19db9cc`, `10110cd`, `9f78103`, `36b8f23`, `b28d03c` and `05c7ca1`.

## Verification & AC Proof

`social/` is `apps/api/test/social/` and `rules/` is `packages/rules/test/`. «Browser» is `e2e/specs/clan.spec.ts`. The map of each requirement is in `CONTRACTS-6.1.md`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E06-REQ-01, E06-REQ-02, E06-REQ-03, E06-REQ-04, E06-REQ-05, E06-REQ-06 | `social/clan.ts`, `clan/roster.ts`, `care/queries.ts` | `social/clan-view`, `social/access`, `social/page` | Pass |
| E06-REQ-07, E06-REQ-08, E06-REQ-10 | `social/page.ts`, `availableHelps` | `social/page`, `social/access`, `rules/helps` | Pass |
| E06-REQ-09 | `content/src/limits.json` | `data.unit` of the content, `social/page` | Pass |
| E06-REQ-11, E06-REQ-12, E06-REQ-13, E06-REQ-16 | `policy.ts`, `social-routes.ts` | `social/access`, `social/visit-races`, `entry/all-routes` | Pass |
| E06-REQ-14, E06-REQ-15, E06-REQ-89 | `social/visit.ts`, `usage/daily-usage.ts` | `social/visit`, `social/visit-races` | Pass |
| E06-REQ-17 | `0012_social.sql` | `social/schema`, `node/sql-and-migrations` | Pass in local; the first remote migration is pending |
| E06-REQ-18, E06-REQ-19, E06-REQ-20, E06-REQ-21, E06-REQ-22, E06-REQ-23, E06-REQ-24, E06-REQ-25, E06-REQ-26 | `features/clan`, `features/visit`, `entry.tsx` | Browser | Pass |
| E06-REQ-90 | The sentence of the design | `social/schema`, `node/visit-clean-up` | Pass as a sentence; no workflow runs it until story 1.6 |
| INV-1, INV-4, INV-7, INV-10 | Policy, closed schemas, reads that save nothing | `social/access`, `social/clan-view`, `social/inv7` | Pass |

## Build decisions, pending review by the product owner

D-E06-12 to D-E06-52 and D-E06-95. Also the PINNED points of `CONTRACTS-6.1.md`. All are in the epic.

## Deviations from the documents, now corrected

- Clan and Visita answer with `memberId` (D-E06-13) and the maxima are not constants of the contract (D-E06-15).
- A Species that the content does not know is left out (D-E06-46).
- Clan takes no touch for 400 ms from when it comes from a visit (D-E06-95).

## NOT VERIFIED

- The first deploy of `0012_social.sql` and the CPU of `GET /api/clan` with 120 Carogotchis.
- A real phone, Safari included, the back of the system from a visit and a screen reader.
- Two visits at the same instant on a deployed D1.
- That a child understands the squares.

## Open

- The weekly clean-up of `visits` older than 7 days runs nowhere yet (story 1.6).

## Pending

- The pull request, its CI run, the verification on `preview` and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E06».
