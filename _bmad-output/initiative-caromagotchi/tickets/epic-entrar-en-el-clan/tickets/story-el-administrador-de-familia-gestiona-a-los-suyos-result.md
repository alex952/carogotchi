---
title: "El Administrador de Familia gestiona a los suyos"
ticket: "3"
status: built
interactive: false
review: "independent"
baseline_revision: "1f9af95a6146edc03125b961d436c03b4c62f181"
---

# Story 1.3 – build result

Step 3b is built in two slices and both have converged. **Slice A** is adding a Member, renaming one and resetting a PIN (E01-REQ-63 to 66, 112 and 138, and the part of 67, 68, 134 and 147 that these three commands have). **Slice B** is retiring, the list of retired Members, reactivating and the code after a retirement (the rest).

| | Contracts | Implementation | Acceptance tests | Merge | Convergence |
|---|---|---|---|---|---|
| Slice A | `80b364e` | `62f1b42` | `fc2cfd1` | `0b8aeae` | `cd54c0c` |
| Slice B | `80b364e` | `052d95c` | `8c09444` | `6294a26` | The commit after it |

## Convergence of slice B

The merge had no conflicts. «First run» is the merge as it came, before any change.

| Gate | First run | Final run, 2026-12-27 |
|---|---|---|
| `pnpm lint` | exit 0 | exit 0 |
| `pnpm typecheck` | exit 0 | exit 0 |
| `pnpm test`, `packages/contracts` | 135/135 | 135/135 |
| `pnpm test`, `apps/api` | 2371/2371 | 2373/2373 |
| `retirement.spec.ts`, built output, empty D1 | 42/44 | 52/52, three times: alone, in the full suite and after it |
| `pnpm e2e:preview`, empty D1 | not run | 518/518, once |
| `retirement.spec.ts` and `members.spec.ts` again, without emptying | not run | 110/110 |
| `pnpm e2e:ci` | not run | 66/66 |

`pnpm e2e` (dev server) was not run in this phase.

One defect of the implementation, the only cause of the two failures (one test, on mobile and desktop):

| Test | Clause | Defect | Fix |
|---|---|---|---|
| E01-REQ-70, «a Family without an active code is not asked about it» | Design of the epic, `family_codes.ended_at`: with no active code at the retirement the web does not ask; ruling D2 | `askAboutCode` in `admin-clan-screen.tsx` decided with the list read when the screen opened, so a code annulled since from another phone was still asked about | It reads the Families again after the retirement. If that reading fails, the list on the screen decides |

The browser tests that accepted two answers now accept only the settled one, and there are four new ones: the warning in the clan admin's own Family, somebody already retired, leaving the PIN screen and the empty list.

**Mutations.** 95 changes to the API, one at a time, against `members/` as it came: 88 were caught. 20 changes to the web, against the tightened `retirement.spec.ts`: 19 were caught. Of the eight survivors:

| Change that survived | What now catches it |
|---|---|
| Reactivating an id of nobody asks for the PIN before `not_found` (two changes) | `retirement-permissions.test`, new |
| Reactivating leaves the count, or the wait, of the retired row (two changes) | `reactivate.test`, new |
| A login counts on a retired Member; a session of a retired Member is still valid | Nothing new: `entry/`, `entry-notices/` and `pin-session/` already do |
| The name field of a retired Member is always there | `retirement.spec`: the check passed before the list had arrived and now waits for it |
| Two Members retired at the same instant, in another order | Nothing: no document gives that order |

Left open, because no document decides it. No test asserts any of them:

- The order in the list of two Members retired at the same instant. The code sorts them by name.
- Where the focus goes after a retirement, when the button that opened the dialog is gone with its Member. Settled later: see [Fixes after the review and QA](#fixes-after-the-review-and-qa).

## Convergence of slice A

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
| E01-REQ-63 | `addMember` in `administration.ts`; `family-members.tsx`, `seen-once-screen.tsx` | `add`, `permissions`, `races`. Browser: a child is added, enters and chooses a PIN; the PIN is gone after leaving | Pass |
| E01-REQ-64 | `renameMember` | `rename`, `permissions`, `races`. Browser: the new name stays after a reload | Pass |
| E01-REQ-65 | `resetMemberPin`, `replacePin` in `members.ts` | `reset-pin`, `races`. Browser: a blocked profile enters again | Pass |
| E01-REQ-66 | `manageable` in `http/policy.ts` | `permissions`: every cell of the matrix; `races`: named family admin meanwhile | Pass |
| E01-REQ-67 | The same rule | `permissions`, `reset-pin`, `retirement-permissions`. Browser: Clan (administración), the clan admin retires | Pass |
| E01-REQ-68 | `confirm-dialog.tsx`, `family-members.tsx` | Browser: the ruled sentence, focus on «No», and «No», Esc and Enter send nothing, for resetting and for retiring | Pass |
| E01-REQ-69 | `retireMember`; `retirable` in `http/policy.ts` | `retire`, `retirement-permissions`. Browser: a family admin retires | Pass |
| E01-REQ-70 | `askAboutCode`, `changeCode` in `admin-clan-screen.tsx` | Browser: both answers, own Family, no active code, only the issuing fails | Pass |
| E01-REQ-71 | `reactivateMember` | `reactivate`. Browser: «reactivating», with the same role | Pass |
| E01-REQ-72 | `member.reactivate` and `retiredMembers.list` in `http/policy.ts` | `retirement-permissions`. Browser: no way to the list for a family admin | Pass |
| E01-REQ-73 | `requirePlace`, `activeMembersBelow` | `reactivate`, `retirement-races`. Browser: a full Family | Pass |
| E01-REQ-74 | `member_retirements` | `retire`, `reactivate`, `retirement-races` | Pass |
| E01-REQ-82 | `status` in `listProfiles` and `reservePinAttempt` | `retire`, `retirement-races`, `entry/session-login` | Pass |
| E01-REQ-105 | `retireMember` | `retire`, `retirement-races` | Pass |
| E01-REQ-106 | `reactivateMember`, `drawTemporaryPin` | `reactivate`: 100 draws, none weak; stored only as its HMAC. Browser: the Member enters with it | Pass |
| E01-REQ-107 | `member_retirements_one_open` | `retire`, `retirement-races` | Pass |
| E01-REQ-108 | `requirePlace`; `retired-members.tsx` | `reactivate`, `retirement-races`. Browser: a taken name | Pass |
| E01-REQ-109 | `retireMember`, `reactivateMember` | `retire`, `reactivate`, `retirement-races`. Browser: retired or reactivated meanwhile | Pass |
| E01-REQ-110 | `retirable`, `loadActiveMember` | `retire`, `retirement-permissions` | Pass |
| E01-REQ-111 | `status` in the lists | `retire`, `entry/profiles`. Browser: gone from the lists and «Elegir perfil» | Pass |
| E01-REQ-112 | `memberActive` with the role in `administer` | `races`, `retirement-races`: whoever acts is retired or loses the role, for the five commands | Pass |
| E01-REQ-113 | `listRetiredMembers`; `retired-members.tsx` | `retired-list`, `retirement-permissions`. Browser: «Miembros retirados» | Pass |
| E01-REQ-114 | `admin-family-screen.tsx` | Browser: a family admin retires, also somebody already retired | Pass |
| E01-REQ-134 | `closeSessionsOf` in the batch | `reset-pin`, `races`. `retire`, `reactivate`, `retirement-races`. Browser: an open phone goes to the PIN | Pass |
| E01-REQ-135 | `versionIs`, `activeMembersBelow`, `touchFamily` | `reactivate`, `retirement-races` | Pass |
| E01-REQ-136 | – | `retirement-races`: a retirement against an entry and two reactivations for one place | Pass |
| E01-REQ-137 | `closeSessionsOf` | `retire`. Browser: the open device returns to «Elegir perfil» | Pass |
| E01-REQ-138 | `family-members.tsx` | Browser: the card of another family admin and of the clan admin | Pass |
| E01-REQ-140 | `askToReactivate` | Browser: the dialog; «No», Esc and Enter send nothing; asked again with a new name | Pass |
| E01-REQ-141 | `REFUSALS` in `retired-members.tsx` | Browser: a full Family, a taken name | Pass |
| E01-REQ-147 | `administer`, `recordSecurityEvent` | `record`: one event for each command, with ids only, and none without it; nothing in the console. `retirement-record`: the same for the other two | Pass |
| INV-1 | `http/policy.ts`; `closeSessionsOf` and the erased PIN of `retireMember` | `permissions`, `retirement-permissions`, `entry/all-routes`: nothing without a session; `retire`, `retirement-races`: a retired Member has no way in | Pass |
| INV-4 | `displayNameSchema`, the only text that the five commands take | `add`, `rename`, `reactivate`: any other text is `validation_failed` | Pass |
| INV-6 | `recordSecurityEvent`; `drawTemporaryPin`, stored only as its HMAC | `record`, `retirement-record`: ids, type and instant only, and nothing in the console | Pass |
| INV-11 | `manageable` and `retirable` in `http/policy.ts` | `permissions`, `retirement-permissions`: a family admin reaches no other Family and no administrator | Pass |
| OKR-1 | `member_retirements`, one period for each retirement, with `members.created_at` (E01-REQ-74) | `retire`, `reactivate`, `retirement-races`: the instants stay, also after coming back | Pass |

## Fixes after the review and QA

Each test failed on the code of `5e4e5fd` and passes with the fix. M is `members.spec`, R `retirement.spec`.

| # | Source | Finding | Fix | Test |
|---|---|---|---|---|
| 1 | Security review | A Member stopped their own retirement or reset by saving their profile in a loop | Both are guarded by `memberActive` with the judged role, and not by the version (`sameRole` in `administration.ts`) | `races`, `retirement-races`: «cannot stop…» |
| 2 | Security review | Whoever handed out a temporary PIN could enter with it as a new family admin | `setMemberRole` refuses with `state_changed` and `details` `{reason: "pin_temporary"}`; the item of the Member says why | `families/admin-members`: «naming somebody who has not chosen their PIN»; M «nobody is named family admin before choosing a PIN» |
| 3 | QA | The focus fell to `body` after the question about the code | It goes to the name of the Family before the question opens (`family-card.tsx`) | R «the focus is on the name of the Family», «if only issuing fails…» |
| 4 | QA | The focus jumped to the first Member or to an empty message | `use-kept-focus.ts`: the next item, the one before, or the nearest place before it; never a notice that says nothing | R «where the focus goes when a Member leaves the list» |
| 5 | QA | A long word made dialogs and the retired list scroll sideways | `overflow-wrap` for the whole page (`styles.css`) | M and R «one long word» |
| 6 | QA | A name broke inside a word beside «Hacer administrador» | The button goes below first (`.member`) | M «stays whole beside its buttons» |
| 7 | QA | «Reintentar» for a Member retired meanwhile | `fail` in `use-administration.tsx` | M «a Member who is retired meanwhile» |
| 8 | QA | A command about somebody just named family admin closed the screen | `checkAccess` reads the list again and decides | M «just named family admin», «no longer administers» |
| 9 | QA | Nothing said that a Family without a code keeps out whoever was reactivated | A message on that Family until it has a code | R «into a Family without a code» |
| 10 | QA | After a rename far down the list, «Hecho» took the Member out of view | `keepInView`, after the notice and after the list is read | M «renaming a Member far down the list» |

Gates after the fixes and the simplify pass, 2026-12-27: `pnpm lint` and `pnpm typecheck` exit 0; `pnpm test` `packages/contracts` 136/136 and `apps/api` 2377/2377; `pnpm e2e:preview` 552/552, once, from an empty local D1; `pnpm e2e:ci` 67/67. `pnpm e2e` (dev server) was not run.

Added after that, by the same ruling as number 1: a family admin could stop their dismissal in the same way. Dismissing now depends on the judged role and reads the Member whatever their version is; naming a family admin keeps the version (`setMemberRole`). Tests: `families/admin-races`, «a family admin who keeps saving their profile», which failed with `conflict` before. `clan-admin.spec.ts` 72/72 on the built output.

Gates after merging `main` (E02 story 2.1 and the refinement of E02 to E10), 2026-12-27: `pnpm lint` and `pnpm typecheck` exit 0; `pnpm test` `packages/contracts` 136/136, `packages/content` 6/6, `packages/rules` 276/276 and `apps/api` 2408/2408; `pnpm e2e:ci` 67/67. The full browser suite was not repeated.

## Rulings

The rulings D1 to D7 of the build are the orchestrator's and wait for the review of the product owner. Settled at the convergence of slice A:

- Ruling: several cards can be open at once – no document limits them – one state in `MemberItem`.
- Ruling: what is wrong with a name is said in the form, and «Hecho» and «No ha podido ser» at the Family – the form is gone when it is done.
- Ruling: adding and resetting do not say «Hecho» – the screen of the temporary PIN is the confirmation.
- Ruling: «Restablecer» is the destructive button – `EXPERIENCE.md`, «Acción destructiva», lists it.
- Ruling: a Member who is gone meanwhile gives «No ha podido ser» and the list is read again – `EXPERIENCE.md`, «Error al actuar».
- Ruling: `pin_required` comes after `validation_failed`, `unauthenticated`, `forbidden` and `not_found`, and before `family_full` and `name_taken` – the order of a request in the design of the epic.

Settled at the convergence of slice B: the list under «Settled at the convergence of slice B» in `apps/api/test/CONTRACTS-1.3.md`.

## NOT VERIFIED

- Two phones, by a person, and Safari.
- A screen reader.
- Simultaneous additions or reactivations for the last place, and retiring against an entry, on a deployed D1.
- The logs of `preview`.
- The new screens against `DESIGN.md` and the mockups, beyond the fonts, the figures, the destructive button and the layout at 320 px.
