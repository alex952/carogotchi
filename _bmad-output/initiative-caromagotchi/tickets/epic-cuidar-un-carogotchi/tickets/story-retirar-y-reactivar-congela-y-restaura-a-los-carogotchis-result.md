---
title: "Retirar y reactivar congela y restaura a los Carogotchis"
ticket: 5
status: built
interactive: false
review: "pending"
baseline_revision: "85e98c9"
---

# Story 2.5 – build result

Contracts commit: `2d36d93`. Implementation: `8863607`. Acceptance tests: `fce1c0d`. Merge: `d86186d`. Convergence: `ba01fdd`.

## Convergence

Five tests were added for the race that only `memberActive` stops: a retirement that wins in its third attempt leaves the `version` of the Carogotchis alone. Two mutations of the guards of `rename` had survived without them. No test and no code had to be corrected.

The counts and gate results of this story were not recorded in the repository, so none are claimed here. The final gates of the block belong to the pull request.

## Verification & AC Proof

`retire/` is `apps/api/test/care-retirement/`. «Browser» is `e2e/specs/care-retirement.spec.ts`, which uses «Olivo Trece». The map is that of `apps/api/test/CONTRACTS-2.5.md`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E02-REQ-112 | `retirementStatements`, `freeze` in `clan/administration.ts` | `retire/retire`, `retire/unsettled`, `retire/return`, `retire/races`, `retire/refusals-and-logs` | Pass, with the exception of D-E02-27 |
| E02-REQ-113 | `savingAll` in `care/retirement.ts` | `retire/retire`, `retire/races`, `retire/return` | Pass, with the exception of D-E02-27 |
| E02-REQ-114 | `memberActive` in every command of the game | `retire/while-retired`, `retire/races`, `retire/refusals-and-logs`, browser | Pass |
| E02-REQ-115 | Public reads of `care` | `retire/while-retired`, browser | Pass; `listCarogotchisForMetrics` is tested with story 2.6 |
| E02-REQ-116 | `care/resources.ts` | `retire/while-retired`, `retire/races`, browser | Pass |
| E02-REQ-117 | Guards of the commands | `retire/while-retired`, `retire/races` | Pass |
| E02-REQ-118 | `reactivationStatements` | `retire/return`, `retire/unsettled`, `retire/races`, `retire/refusals-and-logs`, browser (`@ci`) | Pass |
| E02-REQ-119 | `advance` to `retired_at` and `rebase` | `retire/return`, `retire/races`, browser | Pass |
| E02-REQ-120 | The same | `retire/return`, browser (egg) | Pass |
| E02-REQ-121 | The attempts of `member.retire` | `retire/races` | Pass, with the exception of D-E02-27 |
| E02-REQ-122 | The routes | `retire/return`, `retire/races` | Pass |
| INV-1 | `loadVisibleCarogotchi` | `retire/while-retired` | Pass |
| INV-5, INV-9 | `rebase` | `retire/return` (example F) | Pass |
| INV-10 | Guarded batches | `retire/races` | Pass |

## Build decisions, pending review by the product owner

Decidido por el orquestador; pendiente de revisión del responsable de producto.

1. D-E02-27: the third attempt retires without saving the Carogotchis, so that nobody stops their retirement by caring between attempts.
2. D-E02-28: reactivating settles each Carogotchi up to `retired_at` and then moves its instants. No migration is needed.
3. D-E02-29: the dialogs do not mention the Carogotchis. No screen or text is added.
4. A Carogotchi that cannot be read or advanced does not stop a retirement; if it still cannot be settled on return, the answer is `internal` and the Member stays retired (`520a972`).

## Deviations from the documents, now corrected

- The epic design said that an adoption makes a retirement fail its `versionIs` of the Member. It has none since story 1.3.
- The signatures of the two functions and the facts of reactivating in the design (AD-47 and the table of batches).
- E02-REQ-112, E02-REQ-113 and E02-REQ-121 now carry the exception of D-E02-27.

## Fixes after the review and QA

`520a972`, `91a31e0` (the card of a Member who has just been retired), `99dc55d`.

## Notes for later epics

Every new command of the game must guard `memberActive` of the owner. The batch of retiring and reactivating has at most 7 + 4N and 9 + 4N statements; 200 Carogotchis per Member is an estimate of a safe limit, not measured.

## NOT VERIFIED

- A real batch at the same instant on a deployed D1.

## Pending

- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E02».
