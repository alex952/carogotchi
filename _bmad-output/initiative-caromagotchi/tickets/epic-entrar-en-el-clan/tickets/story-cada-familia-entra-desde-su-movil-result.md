---
title: "Cada Familia entra desde su móvil"
ticket: "2"
status: built
interactive: false
review: "independent"
baseline_revision: "586bb1276b18be245f30d8f3bb6d2b4da53e0abd"
---

# Story 1.2 – build result

Step 3b is built in two slices. **Slice A, entry and «Yo»** (17 requirements), has converged: every section up to «Slice B» is about it. **Slice B, administration** (E01-REQ-15, 37, 42 to 46, 53, 101, 102, 103, 133, 146 and 168), has converged too: see [Slice B](#slice-b--administration).

Browser QA (phase 4) and an independent security review (phase 5) have read both slices. Their nine findings are fixed: see [Fixes after the review and QA](#fixes-after-the-review-and-qa).

Contracts commit: `ca1a046`. Implementation of slice A: `b004f16`. Its acceptance tests: `2ea1cb9`. Merge: `c62c5d0`. The fixes of the convergence are the commit after it.

## Convergence

The merge had no conflicts. «First run» is the merge as it came, before any change.

| Gate | First run | Final run, 2026-12-27 |
|---|---|---|
| `pnpm lint` | exit 0 | exit 0 |
| `pnpm typecheck` | exit 0 | exit 0 |
| `pnpm test`, `packages/contracts` | 133/133 | 133/133 |
| `pnpm test`, `apps/api` | 1428/1429 | 1435/1435 |
| `pnpm e2e` | 288/318 | 326/326, twice |
| `pnpm e2e:preview` | 288/318 | 326/326, twice |

The first browser runs started from an empty local D1. Each final one ran twice: from an empty D1, and again without emptying it.

No defect of the implementation was found, and its code did not change. The 30 browser failures are the same 15 tests, on mobile and desktop, in both gates. The tests that were wrong:

| Test | What it misread | Fix |
|---|---|---|
| `create-profile.test`, «the twelfth active Member joins and the thirteenth gets family_full» | It required the same `version` in `sessions`. The phone already holds the session of the twelfth, and every authorised request renews it (step 7 of «Orden de una petición», AD-25) | `snapshotExceptRenewal`, which leaves out that column and no other |
| `families.spec`, 14 tests that look for a message | They looked for a text without its icon. `DESIGN.md`: «cada estado, rareza y aviso lleva además icono o forma» | `notice` in `e2e/support/families.ts`: the whole text, after the icon |
| `families.spec`, «state of the chosen avatar is told by more than colour» | Its helper did not look at what is shown or hidden inside the label, where the «✓» of the chosen one is | `shapeOf` reads everything in the label, and `display` |

Two tests are stricter than they came: after the fifth wrong PIN of «Cambiar PIN» only «Yo» is accepted (rulings, «Corrections after slice A»), and the tests at 320 px measure the sideways scroll at 320 px and not at 360.

**Mutations.** 56 changes to the rules of the API, one at a time, against the acceptance tests alone. 50 were caught at first. The other 6 showed gaps, and the tests below catch all 6. Six changes to the web are caught too.

| Property without an acceptance test | Test added in |
|---|---|
| A wrong PIN inside a session changes only its count, and opens no time to administer | `pin-in-session.test` |
| A PIN that changes elsewhere while `me.verifyPin` checks it opens nothing | `pin-in-session.test` |
| `me.updateProfile` changes the avatar of nobody else | `update-profile.test` |
| A name and an avatar saved at once from two devices are both kept | `update-profile.test` |
| No name and no PIN in the logs of the three routes of «Yo» | `update-profile.test`, `pin-in-session.test` |

Browser tests added for rulings that had none: `family_full` on the retry of a lost request, the first avatar chosen and the eight names, the return to «Yo» from an expired session in «Cambiar PIN», and the tab that comes back into view when another one has changed the profile.

Left as it came, because no document decides it: a name that is not valid can be refused at «Seguir» or after the PIN. The web does it at «Seguir». The loser of two changes of PIN at once gets any 401: the table of races does not have that one.

## Verification & AC Proof

`new-profile` and `own-profile` are the unit tests beside the code in `apps/api/src/features/clan/`. Every row is also covered by the acceptance tests of `apps/api/test/families/` and `e2e/specs/families.spec.ts`, which cite the id. «Walk» is a scripted run in Chromium at 360×740 against the dev server.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E01-REQ-47 | `createProfile` in `entry.ts`; `new-profile-screen.tsx`, `profile-form.tsx` | `new-profile`: 201 with `Me`, role `member`, session and event. Walk: from «Soy nuevo» to Casa | Pass |
| E01-REQ-48 | `profiles.create` needs a pass; guard `statusIs` | `new-profile`: `unauthenticated` with a released pass and with one annulled in between | Pass |
| E01-REQ-49 | `displayNameSchema`, in the web and in the API | `new-profile`: `validation_failed`, nothing saved. Walk: «Ese nombre no vale» | Pass |
| E01-REQ-50 | `createProfile`, `updateProfile`, index `members_active_name` | Both unit tests, also when the name is taken in between. Walk: «Ese nombre ya está» | Pass |
| E01-REQ-51 | Count and guard `activeMembersBelow` | `new-profile`: full Family, two for the last place and a place taken in between | Pass |
| E01-REQ-52 | `members.family_id`, `members.created_at` | `new-profile` reads the row | Pass |
| E01-REQ-56 | `openSession`, shared with `login` | `new-profile`: the session of the kid is gone and one is left | Pass |
| E01-REQ-57 | `releaseDevice` | `new-profile`: no session row, cookie removed. Walk: dialog and «Código de Familia» | Pass |
| E01-REQ-58 | `updateProfile` in `own-profile.ts`; `me-screen.tsx` | `own-profile`: `GET /api/profiles` shows it. Walk: Casa shows the new name | Pass |
| E01-REQ-59 | `changePin` | `own-profile`: one session left and the new PIN stored. Walk: «PIN cambiado» | Pass |
| E01-REQ-60 | `reserveSessionPinAttempt`, `checkSessionPin` | `own-profile`: four `pin_incorrect` without `details`, then `unauthenticated` without them; eight at once; the profile's own count untouched. Walk: back at the PIN of the same profile, without a line | Pass |
| E01-REQ-61 | `less-motion.ts` | Walk: `localStorage` holds `less-motion` and nothing else. It sends no request by construction | Pass |
| E01-REQ-104 | `styles.css` | Browser: no animation with «Menos movimiento», one without it. `entry.spec.ts:410` covers `prefers-reduced-motion` | Pass |
| E01-REQ-131 | `createProfile` | `new-profile`: `version` goes from 1 to 2, once for two simultaneous attempts at the last place | Pass |
| E01-REQ-132 | `redeemFamilyCode` with `inheritPassHistory` | `new-profile`: after a released and an annulled pass, the session with the next code ends in 30 minutes; without a pass it does not | Pass |
| E01-REQ-149 | `releasePass` | `new-profile`: the row stays, `released` | Pass |
| E01-REQ-150 | `resolveAccess`, as before | `new-profile`: list, new profile and login answer `unauthenticated` | Pass |
| INV-1, INV-2 | Policy and pass guard | E01-REQ-48 and 150 | Pass |
| INV-6 | `member_joined` holds ids only; the preference stays on the device | `new-profile`, walk | Pass |
| INV-10 | Every message of success follows an answer | Walk | Pass |
| INV-4 | Names are short labels checked by `displayNameSchema`; no route carries free text between Members | E01-REQ-49 | Pass |
| OKR-1 | A Member is saved with their Family and the instant of creation | E01-REQ-52 | Pass |

Also checked by hand in a browser: 320 px with text at 200 % without sideways scroll, a wide name on several lines, the offline state of «Yo», the focus on «No» and back on «Otra familia», and Esc and the back of the browser closing the dialog.

## Rulings

- Ruling: after an expired session or a fifth wrong PIN in «Cambiar PIN», the person returns to «Yo» and not to the pad – that pad has the same title as the login, so a second one right after it reads as a failure – cheap to change (`RETURNS` in `entry.tsx`).
- Ruling: the fifth wrong PIN of «Cambiar PIN» leads to the PIN of the same profile – `EXPERIENCE.md`, «Sesión caducada», wins over the rulings file, whose «Elegir perfil» is for the PIN of administration – accepted in «Corrections after slice A»: «Elegir perfil» is only for the PIN of administration.
- Ruling: `family_full` on a retry of a lost request also says «Puede que ya estés. Busca tu nombre.» – `contract.yaml` says that the first request may have taken the last place – one condition in `refusalOf`.
- Ruling: «Soy nuevo» opens with the first avatar chosen – there is no text for a missing one.
- Ruling: when a tab comes back into view and the session is of another profile, it shows that profile – otherwise «Guardar» would rename somebody else.
- Ruling: an avatar is named «Dibujo 1» to «Dibujo 8» for a screen reader – no document names them.

## NOT VERIFIED

- Two phones and a shared device, by a person.
- Safari, and any phone on `preview`.
- A screen reader.

## Human steps

For slice A, after the push and the deploy to `preview`, which empties its database:

1. Start the Clan on `preview` again.
2. With two phones, one of them on Safari: enter with the Family code, create a profile with «Soy nuevo» on each, and see both in «Elegir perfil».
3. On one of them, in «Yo»: change the name, the avatar and the PIN; turn on «Menos movimiento», reload and check that the egg of the loading screen is still.
4. On a shared device: enter with two profiles, touch «Otra familia», write the code again, enter, and check that 30 minutes without use ask for the PIN.
5. With a screen reader: the avatars, «Menos movimiento», the dialog of «Otra familia» and the messages.

## Slice B – administration

Implementation: `16627dc`. Its acceptance tests: `82b7aa1`. Merge: `a7aab6e`. The fixes of the convergence are the commit after it.

### Convergence of slice B

The merge had no conflicts. «First run» is the merge as it came, before any change.

| Gate | First run | Final run, 2026-12-27 |
|---|---|---|
| `pnpm lint` | exit 0 | exit 0 |
| `pnpm typecheck` | exit 0 | exit 0 |
| `pnpm test`, `packages/contracts` | 133/133 | 133/133 |
| `pnpm test`, `apps/api` | 1692/1692 | 1693/1693 |
| `pnpm e2e` | 370/380 | 384/384, twice |
| `pnpm e2e:preview` | 370/380 | 384/384, twice |

Each first browser run started from an empty local D1. Each final one ran twice: from an empty D1, and again without emptying it.

No defect of the implementation was found, and its code did not change. The 10 browser failures are the same 5 tests, on mobile and desktop, in both gates, with one cause: the helper that finds a Member did not tap the name of the Family. By the rulings («Accepted from the slice B implementation») that is what unfolds the Members, while the code and session buttons are always visible. The helpers now do and require exactly that.

Tests that are stricter than they came, all by the same section of the rulings: the fifth wrong PIN on the prompt to administer goes to «Elegir perfil» only; the roles have their exact names; «Hecho» follows «Copiar». Two browser tests are new: `state_changed` says «Hecho» and reads the lists again, and a session that expired on the prompt goes to the PIN of the same profile and back to the administration screen.

**Mutations.** 99 changes to the API, one at a time, against the acceptance tests alone. 96 were caught at first. Two showed one gap, the code and the temporary PIN of a rescue in the console, which a new test in `admin-record.test` catches. The last one, logging the text of an error, changes no property: those texts hold no personal data. 12 changes to the web are all caught by `clan-admin.spec`.

Left open, because no document decides it: what a screen says on `conflict`, what it shows when the answer to «Crear familia» or «Emitir código» is lost, whether the clan admin's own row offers a role button, and where «Atrás» leads from the code. No test asserts any of them.

### Proof of slice B

Every row is also covered by the acceptance tests `apps/api/test/families/admin-*.test.ts` and `e2e/specs/clan-admin.spec.ts`, which cite the id. `administration.unit` is the unit test beside the code in `apps/api/src/features/clan/`. «Walk» is a scripted run in Chromium at 360×740 against the dev server, from an empty D1.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E01-REQ-15, E01-REQ-45 | `http/policy.ts`, since the contracts commit; `memberActive` with the role in every batch | `policy.unit`, `clan-routes.unit`; `administration.unit`: a role lost in between commits nothing | Pass |
| E01-REQ-37, E01-REQ-53 | `setMemberRole` | `administration.unit`: role changed, sessions deleted, `state_changed` when repeated. Walk: both buttons | Pass |
| E01-REQ-42 | `createFamily`; `code-panel.tsx` | `administration.unit`: the code works and is stored and logged nowhere. Walk: «Solo se ve ahora», «Copiar» | Pass |
| E01-REQ-43 | `issueFamilyCode` | `administration.unit`: the passes stay; two at once | Pass |
| E01-REQ-44 | `annulFamilyCode` | `administration.unit`: active and released passes annulled, no session closed; two at once | Pass |
| E01-REQ-46 | `closeFamilySessions` | `administration.unit`, also in their own Family. Walk: back at their PIN, and then at the same screen | Pass |
| E01-REQ-101 | `confirm-dialog.tsx` | Walk: the ruled sentence, focus on «No», back closes it | Pass |
| E01-REQ-102 | `admin-clan-screen.tsx`, `confirm-pin-screen.tsx` | Walk: the pad, a wrong PIN, and the action goes on by itself | Pass |
| E01-REQ-103 | `forbidden-screen.tsx` | Walk: from a list and from an action answered `forbidden` | Pass |
| E01-REQ-133 | `family-card.tsx` | Walk: «Código activo»; the code is not on the page after going back or forward | Pass |
| E01-REQ-146 | `administer`; `operator.ts` for the rescue | `administration.unit`: one event for each command, with ids only | Pass |
| E01-REQ-168 | `renameClan` | `administration.unit`; walk: the title changes, 24 wide letters at 320 px with text at 200 % | Pass |

Rulings of slice B:

- Ruling: the Members of a Family open under its name, as each Family does in «Clan» (`EXPERIENCE.md`, Component Patterns) – no document says how they are reached – one component.
- Ruling: the roles are said with the names of the PRD, «Miembro», «Administrador de Familia» and «Administrador del Clan» – no document gives other words for the screen – one table in `family-card.tsx`.
- Ruling: `state_changed` says «Hecho» and reads the lists again – what was asked for is already so, often because of a lost answer, and no document gives a sentence.

## Fixes after the review and QA

Each test was seen to fail with the web of `3bc5412` and passes with the fix. They are browser tests of `families.spec` (F) and `clan-admin.spec` (C).

| # | Source | Finding | Fix | Test |
|---|---|---|---|---|
| 1 | Security review | Forward reopened «Elige un PIN nuevo» with the verified current PIN still in memory | Going back past a step that `isSecret` forgets it and all after it (`use-steps.ts`), and `mayMove` refuses to enter `change-pin-new` through the history (`entry.tsx`) | F «forward does not reopen the choice of a PIN…» |
| 2 | Security review | A late answer to a save or a rename put its person back on the screens of whoever had entered since | `update` changes only the steps of the same id; a late refusal of a screen that was left does nothing (`entry.tsx`, `me-screen.tsx`) | F «a save answered late…», C «a new name of the Clan answered late…» |
| 3 | QA | Of two windows side by side, the stale one saved its form over the other profile | A window checks its session when another one says that it changed, and when it gets the focus (`browser-session.ts`, `use-return.ts`, `entry.tsx`). If the check finds an action on its way, it waits for its end | F «a window left on «Yo»…», F «a window that gets the focus…» |
| 4 | QA | The question of «Anular» said that the phones have to enter again, against AD-12 | New text, below | C ««Anular» says the consequence…» |
| 5 | QA | Nothing warned the clan admin about their own Family | A second sentence in the three questions | C «the questions about their own Family…» |
| 6 | QA | The focus fell to `body` when a control took itself away | `use-kept-focus.ts`, in every `Screen`: the focus goes to the nearest name of a Family or notice, and if there is none to the title | C «after «Anular» goes away…», C «after «Reintentar» goes away…» |
| 7 | QA | With large text a question opened scrolled to its buttons | The safe button gets the focus without scrolling (`confirm-dialog.tsx`) | C «a question opens at its start…» |
| 8 | QA | Back with «¿Entrar con otra familia?» open on the first screen left the page | On the first step, what covers the screen has a history entry of its own, which goes away with it (`cover` in `use-steps.ts`) | F «the back of the browser closes the question first…» |
| 9 | QA | A short name broke inside a word; «Hecho» stayed when another action started | The sides of a Family card and of its name are in px and narrower; every action and every form that opens clears the message | C «a short name breaks between its words only», C ««Hecho» goes away…» |

Texts: «¿Anular el código? Ya no servirá para entrar. Quien está dentro sigue hasta salir. Para echar a todos, usa «Cerrar sesiones».» In their own Family, «Anular» adds «Es tu familia. Saca un código nuevo antes de salir.», «Emitir otro» adds «Es tu familia. Apunta el código nuevo: lo necesitarás para volver a entrar.» (changed in the simplify pass) and «Cerrar sesiones» adds «Es tu familia. Tú también saldrás.» «¿Emitir otro código? El anterior deja de valer.» did not change: it speaks of the code only, and that is true.

No other step holds a PIN: «Soy nuevo» keeps the name and the avatar, and the first writing of a new PIN and the prompt to administer live in their screen and go with it.

Two tests about two tabs changed, because their first tab now follows the other one at once: `entry-notices.spec`, «absent when the session that expired is of another profile», and `families.spec`, «a tab that comes back into view shows the profile…». Both now keep the first tab from asking who is signed in until it comes back, so they still check what they did.

Recorded as product questions and not changed: when «Soy nuevo» says that a name is taken, a lost answer on «Crear familia», codes nobody saw before a reload, and names such as «-» or «123».

Gates after the fixes, 2026-12-27: `pnpm lint` and `pnpm typecheck` exit 0; `pnpm test` `packages/contracts` 133/133 and `apps/api` 1693/1693; `pnpm e2e` 408/408 and `pnpm e2e:preview` 408/408, each from an empty local D1 and again without emptying it.

## Documentation changes

Phase 6, 2026-12-27. Documentation only.

- `EXPERIENCE.md`: microcopy and behaviour of the story, marked as decided by the orchestrator and pending review; corrections to «Administración», «Casa provisional», «Acción destructiva» and «Códigos de Familia»; open questions UXQ-28 to UXQ-49.
- `arch-spine-caromagotchi.md` (1.4.11): the repository is public (A-ARQ-2); where the weekly copy lives is open.
- `arch-epic-entrar-en-el-clan.md` (1.4.2): tabs and windows, the exceptions of AD-25, a residual risk of story 1.4 and the A-UX-7 note. `contract.yaml` matches the 13 routes and did not change.
- `epic-entrar-en-el-clan.md`: the source conflict about A-UX-7 is closed.
- `apps/api/test/CONTRACTS-1.2.md` and `README.md`: in line with the final tests and code.
- `docs/process/pasos-humanos.md`: human steps of this story and the API check of story 1.8 on `preview`.
- `README.md` and `AGENTS.md`: «Soy nuevo» in the way in, and what the browser tests change locally.
