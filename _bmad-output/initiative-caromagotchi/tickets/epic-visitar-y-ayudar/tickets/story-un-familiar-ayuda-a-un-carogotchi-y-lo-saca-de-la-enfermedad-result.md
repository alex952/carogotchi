---
title: "Un familiar ayuda a un Carogotchi y lo saca de la enfermedad"
ticket: 2
status: done
interactive: false
review: "pending"
baseline_revision: "e9c1988"
---

# Story 6.2 – build result

Contracts commit: `b3161bb`, with D-E06-53 to D-E06-57. Implementation: `80c58c5` (API and rules) and `271c580` (web). Acceptance tests: `14899ee` and `20e1c00`. Merges: `cfe1357` and `68dc584`. Rulings of the convergence: `b433439`. Later fix: `206c167` (D-E06-59 revised).

## Convergence

What was settled when the tracks met is in `apps/api/test/CONTRACTS-6.2.md`, «Ruled when the tracks met» (R53 to R64).

## Figures of the epic

At `02040e4`, the last commit of code: `pnpm test` 8,129 tests (`apps/api` 6,958, `rules` 975, `contracts` 184, `content` 12), all green. In the browser, `clan.spec.ts`, `visit.spec.ts`, `gifts-emotes.spec.ts` and `visit-defects.spec.ts` are new, `pnpm e2e:ci` has 68 runs and `pnpm e2e` 2,044 passed, 1 skipped (E03-REQ-31, which needs the built output) and 0 failed. `pnpm e2e:all` was not run: it is only required before a production release. `pnpm lint` and `pnpm art:check` pass.

After the three stories: the review of the epic (M1, `86b473f`) and its browser QA (`aa7772b`, `f13783c`, `c3dd849`, `20b5e5c` and `311cafb`, with `56ccc56` in the older tests), ruled as R127 to R132 at the end of `apps/api/test/CONTRACTS-6.3.md` (D-E06-93 to D-E06-96). The simplification of the epic is `ac94984`, `0ee63eb`, `cf0481f`, `41f3d2f`, `2538f2e`, `4326ae9`, `7ba6be3`, `64b47ac`, `72ce5f6`, `781a648`, `d66d22f`, `fa2e0c4` and `02040e4`.

## Verification & AC Proof

`social/` is `apps/api/test/social/` and `rules/` is `packages/rules/test/`. «Browser» is `e2e/specs/visit.spec.ts`. The map of each requirement is in `CONTRACTS-6.2.md`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E06-REQ-27, E06-REQ-28, E06-REQ-29, E06-REQ-30, E06-REQ-31, E06-REQ-32, E06-REQ-33, E06-REQ-34, E06-REQ-35, E06-REQ-58 | `rules/src/care.ts`, `care.json` | `rules/relative`, `social/help` | Pass |
| E06-REQ-36, E06-REQ-37, E06-REQ-38 | `social/help.ts`, `policy.ts` | `social/help`, `social/help-access` | Pass |
| E06-REQ-39 | Nothing new: it holds already | `social/inv7` | Pass |
| E06-REQ-40, E06-REQ-41, E06-REQ-42, E06-REQ-43 | `social/help.ts`, `usage/daily-usage.ts` | `social/help-limit` | Pass |
| E06-REQ-44, E06-REQ-45, E06-REQ-46 | `care/relative.ts`, `care/command-parts.ts` | `social/help` | Pass |
| E06-REQ-47, E06-REQ-48, E06-REQ-49, E06-REQ-59 | Guards and receipt | `social/help-races` | Pass in local D1 |
| E06-REQ-50, E06-REQ-51 | `metrics/queries.ts`, `figures.ts` | `metrics/cross-family` | Pass |
| E06-REQ-52, E06-REQ-53, E06-REQ-54, E06-REQ-55, E06-REQ-56, E06-REQ-57 | `features/visit` | Browser | Pass |
| E06-REQ-60 | – | Browser (`@ci`), `social/help-limit`, `social/help-access` | Pass in local |
| E06-REQ-61 | – | A person on `preview`, after the merge | NOT VERIFIED |
| OKR-3 | `okr3CrossFamily` | `metrics/cross-family` | Not measured until the game opens |
| INV-1, INV-5, INV-7, INV-8, INV-10 | Policy, one batch with guards | `social/help-access`, `social/help-limit`, `social/help-races`, `social/inv7` | Pass |

## Build decisions, pending review by the product owner

D-E06-53 to D-E06-69, D-E06-93, D-E06-94 and D-E06-96. Also the PINNED points of `CONTRACTS-6.2.md`. All are in the epic.

## Deviations from the documents, now corrected

- A help stops at 5760 and is `not_needed` from there, except on one that is sick (D-E06-93).
- With «Reintentar» on offer, a help that cannot be given says why and takes it away, as Casa does (D-E06-59 revised).
- A key that is held is one press, in the whole web (D-E06-96).

## NOT VERIFIED

- E06-REQ-61, two phones of different Families.
- A real phone, Safari included, and a screen reader.
- Ten helps at the same instant on a deployed D1, and the rows and CPU of AD-97.
- Whether a family misses knowing how many helps are left (D-E06-36).

## Open

- «¡Todos están bien!» can be said while the reader's own pets are sick: a point for the product owner.

## Pending

- The pull request, its CI run, the verification on `preview` and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E06».
