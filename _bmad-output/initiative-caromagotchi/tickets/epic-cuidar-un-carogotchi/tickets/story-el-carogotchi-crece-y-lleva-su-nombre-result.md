---
title: "El Carogotchi crece y lleva su nombre"
ticket: 4
status: built
interactive: false
review: "pending"
baseline_revision: "84e6992"
---

# Story 2.4 – build result

Contracts commit: `f84f851`. Implementation: `861931f` (API) and `d0601ff` (web). Acceptance tests: `f1c9848`. Merge: `3c6a06f`. Rulings of the convergence: `85e98c9`.

## Convergence

What was settled concerned the tests: growth has no upper limit, the list of a Member is compared after another request at the same instant, the name in the header is a button and a new test covers the focus after coming back from the PIN.

The counts and gate results of this story were not recorded in the repository, so none are claimed here. The final gates of the block belong to the pull request.

## Verification & AC Proof

`growth/` is `apps/api/test/growth-names/`. «Browser» is `e2e/specs/growth-names.spec.ts`, which uses «Olivo Once». The map comes from the ids that the tests cite.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E02-REQ-94 | `rules`, the view of `care` | `growth/growth`, browser | Pass |
| E02-REQ-95 | `evolve` in `care/commands.ts` | `growth/growth`, `growth/races`, browser (`@ci`) | Pass |
| E02-REQ-96 | `evolve` | `growth/growth`, `growth/limit-and-logs`, `growth/races` | Pass |
| E02-REQ-97, E02-REQ-98, E02-REQ-99 | `rename` | `growth/rename`, `growth/rename-permissions`, `growth/limit-and-logs`, browser | Pass |
| E02-REQ-100, E02-REQ-101, E02-REQ-102 | `ownerOrAdministrator` in `http/policy.ts` | `growth/rename-permissions`, `growth/rename`, browser | Pass |
| E02-REQ-103 | `administered` in `care/commands.ts`, `clan/security-log.ts` | `growth/rename`, `growth/limit-and-logs`, browser | Pass |
| E02-REQ-104 | `memberCarogotchis.list`, `ofAnyMember` | `growth/list`, `growth/limit-and-logs`, browser | Pass |
| E02-REQ-105 | `rules`, adult rates | `growth/growth` | Pass |
| E02-REQ-106 | `home/`, the screen of growing | Browser | Pass |
| E02-REQ-107, E02-REQ-108 | «Cambiar nombre» and «Sus Carogotchis» | Browser; `e2e/specs/retry-focus.spec.ts` for the focus | Pass |
| E02-REQ-109 | Guards of `evolve` and `rename` | `growth/races` | Pass |
| E02-REQ-110 | `growth-names.spec.ts` | Browser (`@ci`) | Pass in local |
| E02-REQ-111 | `growth-names.spec.ts` | Browser (`@ci`) | Pass in local |
| E02-REQ-140 | `usage/daily-usage.ts` | `growth/limit-and-logs`, `growth/races`, `growth/rename`, browser | Pass |
| INV-1, INV-7, INV-11 | `http/policy.ts` | `growth/rename-permissions`, `growth/list` | Pass |
| INV-4, INV-6 | `displayNameSchema`; the event and the facts hold no name | `growth/rename`, `growth/limit-and-logs` | Pass |
| INV-10 | Guards; `memberId` of the screen | `growth/races`, `growth/rename` | Pass |

## Build decisions, pending review by the product owner

They are in `apps/api/test/CONTRACTS-2.4.md` as PINNED or marked «Decidido por el orquestador; pendiente de revisión del responsable de producto».

1. `evolve` is accepted while sad, sick or asleep (D-E02-21).
2. Renaming to the name that it already has saves nothing, also at the daily limit. A change of capitals or accents is another name, and two Carogotchis may share one.
3. «¡Está creciendo!» goes under the meters and above the keys. The screen after it has no «Atrás».
4. «Cambiar nombre» is the bottom sheet of `DESIGN.md`. While it is sent, nothing closes it.
5. A family admin renames the Carogotchis of any Member of their Family, administrators included.

## Deviations from the documents, now corrected

- The rename request carries `memberId`, the profile that the screen shows (`4d1b814`). `contract.yaml` and the epic design say so.
- EXPERIENCE.md placed «¡Está creciendo!» above the meters in one row. Corrected.

## Fixes after the review and QA

`4d1b814` (rename from the screen of another profile), `69c93a4` (focus after «Reintentar»), `b35212a` (the bottom sheet), `584eeeb` («¡Vale!» at the bottom), `99dc55d` and `93ed657`.

## NOT VERIFIED

- E02-REQ-110 and E02-REQ-111 in a real CI run.
- The on-screen keyboard over the sheet, a very low window with text at 200 %, Safari and a screen reader.
- That the growth reads well and the adult looks grown.

## Open points for the product owner

- The owner can undo at once a rename made by an administrator.
- The event records the owner and the device pass, not who acted or which Carogotchi.
- The typed name is lost if the session expires while naming or renaming.

## Pending

- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E02».
