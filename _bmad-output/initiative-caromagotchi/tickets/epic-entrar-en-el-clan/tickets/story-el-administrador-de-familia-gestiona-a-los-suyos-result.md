---
title: "El Administrador de Familia gestiona a los suyos"
ticket: "3"
status: blocked
blocked_reason: "slice A converged; slice B not built"
interactive: false
review: "none"
baseline_revision: "1f9af95a6146edc03125b961d436c03b4c62f181"
---

# Story 1.3 – build result

Step 3b is built in two slices. This file covers **slice A: adding a Member, renaming one and resetting a PIN** (E01-REQ-63 to 66, 112 and 138, and the part of 67, 68, 134 and 147 that these three commands have). It has converged. **Slice B** (retiring, the list of retired Members, reactivating and the code after a retirement) is not built: its three routes answer `internal` to whoever the policy allows.

Contracts commit: `80b364e`. Implementation of slice A: `62f1b42`. Its acceptance tests: `fc2cfd1`. Merge: `0b8aeae`. The fixes of the convergence are the commit after it.

## Convergence

The merge had no conflicts. «First run» is the merge as it came, before any change.

| Gate | First run | Final run, 2026-12-27 |
|---|---|---|
| `pnpm lint` | exit 0 | exit 0 |
| `pnpm typecheck` | exit 0 | exit 0 |
| `pnpm test`, `packages/contracts` | 135/135 | 135/135 |
| `pnpm test`, `apps/api` | 2207/2209 | 2212/2212 |
| `members.spec.ts`, built output | 32/56 | 58/58, twice in a row (once inside the full suite) |
| `pnpm e2e:preview` | not run | 466/466, once |
| `pnpm e2e:ci` | not run | 62/62 |

The first run of `members.spec.ts` and the full suite started from an empty local D1. The last run of `members.spec.ts` came after the full suite, without emptying it. `pnpm e2e` (dev server) was not run in this phase.

No defect of the implementation was found, and its code did not change. The tests that were wrong:

| Test | What it misread | Fix |
|---|---|---|
| `add.test`, «enters with it days later»; `races.test`, «the choice of a PIN that follows the reset» | `POST /api/me/pin/choose` answers `Empty` (`contract.yaml`, `me_choosePin`), not `Me` | They read `mustChoosePin` from `GET /api/me` |
| The 12 browser tests that see a temporary PIN, on mobile and desktop (24 failures) | They counted every `h1` of the document. The screen that the PIN covers stays behind with `hidden`, so there is one level 1 heading, as CONTRACTS-1.2.md asks | The heading is counted by its role |

**Mutations.** 69 changes to the API, one at a time, against the acceptance tests alone. 68 were tried on the tests as they came, with only the two corrections above: 67 were caught and a weak PIN on an addition was not. The last one, validating after the policy, was tried together with its new test, the only one of `members/` that catches it. 18 changes to the web, against `members.spec.ts` with its corrections and additions: 17 were caught at first. All 87 are caught now.

| Property without an effective acceptance test | Test |
|---|---|
| The temporary PIN of an addition is never weak: nine draws did not show it | `add.test`, now 300 draws |
| `validation_failed` comes before the session, the role and the recent PIN on the three routes | `permissions.test`, new |
| One's own row has no button: the check passed before the list had arrived, in «Mi Familia» and in Clan (administración) | `members.spec`, both wait for the row |

Added for what was settled after the tracks split, and tried with the changes above: a Member retired meanwhile, with two cards open; no «Hecho» after an addition; «Restablecer» in the colour of `button-danger`; and the temporary PIN out of the address, the history, storage and the console also while it shows.

Left open, because no document decides it. No test asserts any of them:

- What a screen says on `conflict` (open since story 1.2).
- What the retry of a lost addition says when that addition took the last place. The API answers `family_full` (`contract.yaml`), so the screen says «La familia está completa» and reads the list again. Ruling D6 only speaks of the name.
- Whether the name typed is still there after «Atrás» on «Escribe tu PIN para seguir».

## Verification & AC Proof

`member-administration.unit` is the unit test beside the code in `apps/api/src/features/clan/`. The acceptance tests are those of `apps/api/test/members/` and `e2e/specs/members.spec.ts`, which cite the id.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E01-REQ-63 | `addMember` in `administration.ts`; `family-members.tsx`, `temporary-pin-panel.tsx` | `add`, `permissions`, `races`. Browser: a child is added, enters and chooses a PIN; the PIN is gone after leaving | Pass |
| E01-REQ-64 | `renameMember` | `rename`, `permissions`, `races`. Browser: the new name stays after a reload | Pass |
| E01-REQ-65 | `resetMemberPin`, `replacePin` in `members.ts` | `reset-pin`, `races`. Browser: a blocked profile enters again | Pass |
| E01-REQ-66 | `manageable` in `http/policy.ts` | `permissions`: every cell of the matrix; `races`: named family admin meanwhile | Pass |
| E01-REQ-67 | The same rule | `permissions`, `reset-pin`. Browser: Clan (administración). Retiring is slice B | Pass for slice A |
| E01-REQ-68 | `confirm-dialog.tsx`, `family-members.tsx` | Browser: the ruled sentence, focus on «No», and «No», Esc and Enter send nothing. Retiring is slice B | Pass for slice A |
| E01-REQ-112 | `memberActive` with the role in `administer` | `races`: whoever acts is retired or loses the role, for the three commands | Pass |
| E01-REQ-134 | `closeSessionsOf` in the batch | `reset-pin`, `races`. Browser: an open phone goes to the PIN. Retiring and reactivating are slice B | Pass for slice A |
| E01-REQ-138 | `family-members.tsx` | Browser: the card of another family admin and of the clan admin | Pass |
| E01-REQ-147 | `administer`, `recordSecurityEvent` | `record`: one event for each command, with ids only, and none without it; nothing in the console. Retiring and reactivating are slice B | Pass for slice A |

## Rulings

The rulings D1 to D7 of the build are the orchestrator's and wait for the review of the product owner. Settled at this convergence:

- Ruling: several cards can be open at once – no document limits them – one state in `MemberItem`.
- Ruling: what is wrong with a name is said in the form, and «Hecho» and «No ha podido ser» at the Family – the form is gone when it is done.
- Ruling: adding and resetting do not say «Hecho» – the screen of the temporary PIN is the confirmation.
- Ruling: «Restablecer» is the destructive button – `EXPERIENCE.md`, «Acción destructiva», lists it.
- Ruling: a Member who is gone meanwhile gives «No ha podido ser» and the list is read again – `EXPERIENCE.md`, «Error al actuar».
- Ruling: `pin_required` comes after `validation_failed`, `unauthenticated`, `forbidden` and `not_found`, and before `family_full` and `name_taken` – the order of a request in the design of the epic.

## NOT VERIFIED

- Two phones, by a person, and Safari.
- A screen reader.
- Simultaneous additions for the last place on a deployed D1.
- The logs of `preview`.
- The new screens against `DESIGN.md` and the mockups, beyond the fonts, the figures, the destructive button and the layout at 320 px.
