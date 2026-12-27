# Contracts for the test track – story 1.3

What the acceptance tests of story 1.3 can use without reading `src`. It adds to [CONTRACTS-1.2.md](./CONTRACTS-1.2.md) and the earlier ones, which still hold. The rules are in `arch-epic-entrar-en-el-clan.md` and the shapes in `contract.yaml`.

- **PINNED**: not written in the design in so many words. This file fixes it so that both tracks agree.
- **PROVISIONAL**: words of the screen that no document gives. They are in `LABELS`; if they change, only that file does.

The six routes are registered with their policy and have their logic; `families/unimplemented-routes.test.ts` expects none left.

| Slice | Requirements                                                                       | Routes                              |
| ----- | ---------------------------------------------------------------------------------- | ----------------------------------- |
| A     | E01-REQ-63 to 66, 112, 138; starts 67, 68, 134 and 147                             | Add, rename, reset the PIN          |
| B     | The rest: E01-REQ-67 to 74, 82, 105 to 111, 113, 114, 134 to 137, 140, 141 and 147 | Retire, list of retired, reactivate |

## Where things are

| Need                                                | Import                                                                                             |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Somebody of every role, and a retired Member        | `seedRoles()` from `../support/families`, as before. `retired` now has an open period              |
| A retired Member with an instant                    | `seedMember(familyId, { retired: true, retiredAt })` from `../support/seed`                        |
| An earlier period that ended                        | `seedRetirement(memberId, retiredAt, reactivatedAt)`, same file                                    |
| The periods of a Member                             | `retirementsOf(memberId)` from `../support/families`                                               |
| Clan admin signed in, another phone, refusals       | `asClanAdmin`, `phoneOf`, `answerOf`, `expectAnswer`, `withoutSecurityRecord` from `support/admin` |
| Another command between a read and its batch        | `hookedStore` from `../support/store-hooks`                                                        |
| Browser: a Family, its Members and its family admin | `addFamily`, `addMembers`, `makeFamilyAdmin` from `e2e/support/database.ts`                        |
| Browser: a blocked profile                          | `addBlockedProfiles`, `BLOCKED`, same file. Of the clan admin's Family                             |
| Browser: undo it all, the periods included          | `removeFamily`, `removeProfiles`, same file                                                        |

Tests go in `apps/api/test/members/`, `e2e/specs/members.spec.ts` (slice A) and
`e2e/specs/retirement.spec.ts` (slice B, with `e2e/support/retirement.ts`). `makeClanAdminPinStale` is for the clan admin only: a family admin with a stale PIN needs a helper of its own.

## Routes

| Method and path                     | Action                | Request                     | Answer                         |
| ----------------------------------- | --------------------- | --------------------------- | ------------------------------ |
| `POST /api/families/{id}/members`   | `familyMembers.add`   | `{ displayName, avatarId }` | 201 `{ member, temporaryPin }` |
| `POST /api/members/{id}/rename`     | `member.rename`       | `{ displayName }`           | 200 `adminMemberSchema`        |
| `POST /api/members/{id}/reset-pin`  | `member.resetPin`     | `{}`                        | 200 `{ temporaryPin }`         |
| `POST /api/members/{id}/retire`     | `member.retire`       | `{}`                        | 200 `{}`                       |
| `GET /api/members/retired`          | `retiredMembers.list` | –                           | 200 `{ members }`              |
| `POST /api/members/{id}/reactivate` | `member.reactivate`   | `{ displayName? }`          | 200 `{ temporaryPin }`         |

The schemas are in `@caromagotchi/contracts/clan`: `addMemberRequestSchema`, `addMemberResponseSchema`, `renameMemberRequestSchema`, `temporaryPinResponseSchema`, `retiredMemberSchema`, `retiredMembersResponseSchema` and `reactivateMemberRequestSchema`. All are strict. No route of the story writes a cookie.

A retired Member is `{ id, displayName, avatarId, role, family: { id, name }, retiredAt, codeAnnulledSince }`. `role` is `member` or `family_admin`: the one that they get back.

## Who gets which refusal

Every route is `unauthenticated` without a session, and `forbidden` with a temporary PIN or for a `member`. All six need a recent PIN, the list of retired Members too.

| Action                                | On                                           | `family_admin`  | `clan_admin`    |
| ------------------------------------- | -------------------------------------------- | --------------- | --------------- |
| `familyMembers.add`                   | Their own Family                             | Yes             | Yes             |
|                                       | Another Family                               | `forbidden`     | Yes             |
|                                       | None with that id                            | `not_found`     | `not_found`     |
| `member.rename`, `resetPin`, `retire` | An active `member` of their Family           | Yes             | Yes             |
|                                       | An active `member` of another                | `forbidden`     | Yes             |
|                                       | Another active family admin, of any Family   | `forbidden`     | Yes             |
|                                       | The clan admin                               | `forbidden`     | `forbidden`     |
|                                       | Oneself                                      | `forbidden`     | `forbidden`     |
|                                       | None with that id, or one that is not a UUID | `not_found`     | `not_found`     |
| `member.rename`, `member.resetPin`    | A retired Member                             | `not_found`     | `not_found`     |
| `member.retire`                       | A retired `member` of their Family           | `state_changed` | `state_changed` |
|                                       | Any other retired Member                     | `not_found`     | `state_changed` |
| `retiredMembers.list`                 | The Clan                                     | `forbidden`     | Yes             |
| `member.reactivate`                   | A retired Member                             | `forbidden`     | Yes             |
|                                       | An active Member                             | `forbidden`     | `state_changed` |
|                                       | None with that id                            | `forbidden`     | `not_found`     |

**PINNED** (ruled): with a stale PIN, `pin_required` comes before `state_changed`, and after every other refusal.

Order of the conflicts: `state_changed`, `family_full`, `name_taken`. Adding and reactivating can answer `family_full`; adding, renaming and reactivating, `name_taken`. Writing the name that the Member already has, also in other case, is not a collision.

## What each command changes

Every command records one event in its batch, with the affected Member, their Family and the pass of the request, and changes nothing if whoever acts is no longer active with the same role (E01-REQ-112).

| Command    | Effect                                                                                                                                                                                                 | Event                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------- |
| Add        | An active `member` with `pin_temporary` 1; adds 1 to the `version` of the Family. Opens no session                                                                                                     | `member_added`       |
| Rename     | `display_name` and `display_name_key`. Closes no session                                                                                                                                               | `member_renamed`     |
| Reset      | New salt and HMAC, `pin_temporary` 1, count 0 and no wait; deletes all the sessions of the Member                                                                                                      | `member_pin_reset`   |
| Retire     | Opens a period with `retired_at`; `retired`, salt and HMAC `NULL`, `pin_temporary` 0, count 0 and no wait; deletes the sessions. Name, avatar, role and passes stay                                    | `member_retired`     |
| Reactivate | Closes the period with the greater of now and `retired_at`; `active`, same Family and role, the new name if there is one; a temporary PIN, count 0 and no wait; deletes sessions; adds 1 to the Family | `member_reactivated` |

- A temporary PIN is never weak, is stored only as its HMAC and does not expire with time.
- **PINNED**: reactivating with another name records `member_reactivated` only.
- **PINNED**: renaming to the same name answers 200 and records an event, like renaming the Clan.
- **PINNED** (ruled): the list of retired Members is newest first, 100 at most.
- `codeAnnulledSince` is true when a code of the Family was annulled at `retired_at` or later, or when the Family had no active code at `retired_at`. Replacing a code («Emitir otro») does not make it true. Issuing the first code after the retirement does not make it false.

## Races

| Race                                                                 | What the loser gets                                                                          |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Two additions, or an addition and a reactivation, for the last place | `family_full`                                                                                |
| Two reactivations with one place                                     | `family_full`                                                                                |
| Two additions or renames with the same name                          | `name_taken`                                                                                 |
| Retire while the Member enters                                       | If the entry wins, its session is deleted. If not, `not_found` and no session                |
| Reset while the Member enters with the old PIN                       | `pin_incorrect` without `details`, or the session is deleted                                 |
| Reset while the Member changes their PIN                             | The reset always stands: the change answers `unauthenticated`, or the reset replaces its PIN |
| Two retirements, or two reactivations, of one Member                 | `state_changed`                                                                              |
| The Member is named family admin meanwhile                           | `forbidden` to a family admin                                                                |
| Whoever acts is retired or loses the role meanwhile                  | `unauthenticated`, and nothing changes                                                       |

## Screens

The texts are in `LABELS` (`e2e/support/labels.ts`), after «Story 1.3». The frame is that of 1.2: one level 1 heading, history without data, «No» focused in a dialog, «Hecho» when it is done, «Escribe tu PIN para seguir», the fifth wrong PIN to «Elegir perfil», «Aquí no se puede pasar».

**Where Members are managed**

- «Mi Familia» is a button of «Yo», only for a family admin, and the heading of its screen. It lists the active Members of their Family. The clan admin has no such button.
- The clan admin manages Members in Clan (administración): tapping the name of a Family unfolds them, as in 1.2 (ruled, D4).

**The card of a Member** is the same in both places. **PINNED**, all of it:

- A Member is one list item with the avatar, the name and the role in words. In Clan (administración) it is inside the item of the Family.
- The name is a button with `aria-expanded`. Tapping it unfolds the card inside the same item; tapping it again folds it. It is no new screen and has no entry in the history.
- An open card has «Renombrar» and «Restablecer PIN», and from slice B «Retirar».
- «Hacer administrador» and «Quitar administrador» stay where they were, always visible, only in Clan (administración).
- One's own row has no button at all, for a family admin and for the clan admin: name and PIN are changed in «Yo» (ruled, D5).
- Several cards can be open at once: look for a button inside the item of its Member (settled at the convergence of slice A).
- In «Mi Familia», the card of another administrator, the clan admin included, opens and has «Lo restablece quien lleva el clan» and no button inside.

**Actions of slice A**

- **Add.** «Añadir miembro» is a button with `aria-expanded` that unfolds a form: in «Mi Familia» above the list, in Clan (administración) inside the unfolded Family. It has the text box «Nombre», the avatars «Dibujo 1» to «Dibujo 8» with the first one chosen, and «Añadir». Errors: «Ese nombre no vale», «Ese nombre ya está», «La familia está completa».
- **Lost answer.** If «Reintentar» is then answered `name_taken`, it says «Ese nombre ya está» and the list is read again, so that the new Member is there to reset the PIN (ruled, D6).
- **Rename.** «Renombrar» has `aria-expanded` and unfolds, in the card, the text box «Nombre» with the current name, and «Guardar». No dialog. Then «Hecho», and the list shows the new name.
- **Reset.** «Restablecer PIN» asks «¿Restablecer el PIN de {nombre}? Tendrá que elegir otro.», with «Restablecer» and «No».
- **The temporary PIN** takes the place of the screen, like a new code: the heading is the name of the Member, then the four digits together as one text, «Solo se ve ahora» and «Atrás». There is no «Copiar» (ruled). «Atrás» and the back of the browser return to the list. After that, or after a reload, the PIN is nowhere: not on the page, in the address, in the history nor in storage.

Settled at the convergence of slice A:

- «Ese nombre no vale», «Ese nombre ya está» and «La familia está completa» are in the form. «Hecho» and «No ha podido ser» after a rename or a reset are those of the Family.
- Adding and resetting do not say «Hecho»: the screen of the temporary PIN is the confirmation.
- «Restablecer» is the `button-danger` of `DESIGN.md`.
- If the Member was retired meanwhile (`not_found`), it says «No ha podido ser» and the list is read again, without «Reintentar».
- The PIN is not in the address, the history, storage or the console while it shows either.

**Actions of slice B**

- **Retire.** «¿Retirar a {nombre}? Ya no podrá entrar.», with «Retirar» and «No». The Member leaves the list. A family admin then reads «Avisa a quien lleva el clan».
- The clan admin is asked «¿Cambiar también el código?», with «Anular y emitir otro» and «Ahora no», unless the Family has no active code (ruled, D2). The first annuls, issues and shows the code as in 1.2. If only the second call fails, the Family has «Emitir código».
- **Miembros retirados.** A button of Clan (administración) with `aria-expanded` that unfolds the list, after the PIN if it is stale. Each item is a list item with the avatar, the name (a text of its own), the Family, the role in words (ruled), the date as «3 dic», «Código sin cambiar» when `codeAnnulledSince` is false, and «Reactivar».
- **Reactivate.** «¿Reactivar a {nombre}? Volverá a su familia.», with «Reactivar» and «No»; for a family admin the dialog adds «Volverá como administrador de su familia.» (ruled, D1). Then the temporary PIN, as above.
- A full Family says «No caben más en la familia» and a taken name «Ese nombre ya está. Pon otro.», with the text box «Nombre», which is not there before: these two are those of `EXPERIENCE.md`, which wins over the rulings.
- An open device of a retired Member goes to «Elegir perfil», without them and without «Ha pasado mucho tiempo».
- The dialogs have two buttons with the safe one focused, «No» or «Ahora no». «No» gives the focus back to what opened the dialog.
- **PINNED**: «Anular y emitir otro» needs no further confirmation and goes to the code of 1.2, with «Copiar».
- **PINNED**: after «No caben más en la familia» or a `state_changed`, a Member who is still retired is still in the list.
- **PINNED**: the text box of the new name is in the item of the Member, and its button is «Reactivar».

Settled at the convergence of slice B:

- The question about the code is a dialog, with «Ahora no» focused. «Hecho» shows behind it and stays after «Ahora no».
- In the clan admin's own Family it adds «Es tu familia. Apunta el código nuevo: lo necesitarás para volver a entrar.».
- Whether the Family has an active code is that of the moment of the retirement, not what the screen read when it opened.
- Retiring somebody who is already retired is done, with the same next step: «Avisa a quien lleva el clan», or the question about the code.
- The new name after `name_taken` is asked about again, with that name in the question.
- Reactivating somebody who is already active says «Hecho», with no PIN, and the list is read again.
- Leaving «Escribe tu PIN para seguir» without writing it folds the list of retired Members.
- That list says nothing when it is empty. Its dates have no year.

A name inside a sentence is isolated from its direction, so compare the text of the whole dialog.

## Fixes after the review and QA

- **Retiring and resetting do not give up** because the Member saves their profile meanwhile: they depend on the Member being active with the judged role. Only a rename and a reactivation can answer `conflict` for that.
- **`member.setRole` to `family_admin`** answers `state_changed` with `details` `{ reason: 'pin_temporary' }` while the PIN of the Member is temporary, and changes nothing. Without `details` they already had the role. Dismissing does not look at the PIN. The item of the Member says «Primero tiene que entrar y elegir su PIN.».
- **`forbidden` to a command** reads the list again. If the list is still allowed, the screen stays and says «No ha podido ser», without «Reintentar». If not, «Aquí no se puede pasar».
- **Reactivated into a Family without an active code**: once the PIN is left, that Family says «No tiene código. Emite uno para que pueda entrar.» until it has one.
- **Focus.** When an item leaves a list: the next one or, after the last, the one before; with none left, the button that unfolds the list or the nearest message. After the question about the code, however it ends, the name of the Family.
- **After a rename** the Member stays in view and focused, and «Hecho» comes into view only if both fit.
- A word of a name breaks only when it does not fit in a line of its own, in dialogs and lists too.

## Tests of earlier stories that change

- `entry/all-routes.test.ts` has the six routes since the contracts commit.
- `e2e/support/clan-admin.ts`, `findMember`: it finds a row by its role button, which stays. The name is now a button inside that row.
- README of this folder, the «Deferred» rows that say 1.3: each slice takes out its own.

## Slice A: requirement to tests

API tests are in `apps/api/test/members/`; browser tests in `e2e/specs/members.spec.ts`.

| Requirement | API tests                                             | Browser tests                                                  |
| ----------- | ----------------------------------------------------- | -------------------------------------------------------------- |
| E01-REQ-29  | `reset-pin` (blocked and waiting profiles)            | Resetting a blocked profile                                    |
| E01-REQ-63  | `add`, `permissions`, `races`                         | «adding a Member», «the temporary PIN», stale PIN, lost answer |
| E01-REQ-64  | `rename`, `permissions`, `races`                      | «renaming a Member», card unfolds, retired meanwhile           |
| E01-REQ-65  | `reset-pin`, `permissions`, `races`                   | «resetting a PIN», «the temporary PIN», retired meanwhile      |
| E01-REQ-66  | `permissions`, `races` (named family admin meanwhile) | Own row, card of another administrator                         |
| E01-REQ-67  | `permissions`, `reset-pin`                            | «the clan admin, in Clan (administración)»                     |
| E01-REQ-68  | – (web only)                                          | «asks first, and «No», Esc and Enter change nothing»           |
| E01-REQ-112 | `races` (whoever acts is retired or loses the role)   | –                                                              |
| E01-REQ-134 | `reset-pin`, `races`                                  | An open phone goes to the PIN                                  |
| E01-REQ-138 | `permissions` (`forbidden` on another administrator)  | Card of another family admin and of the clan admin             |
| E01-REQ-147 | `record`, `rename`, `races`                           | –                                                              |
| E01-REQ-161 | `reset-pin` (no `details`)                            | An open phone goes to the PIN, without the line                |

`@ci`: a family admin adds a child who enters; resetting a blocked profile; renaming; the card of
another administrator and no «Mi Familia» for a member; the temporary PIN is gone.

## Slice B: requirement to tests

API tests are in `apps/api/test/members/`; browser tests in `e2e/specs/retirement.spec.ts`.

| Requirement | API tests                                                            | Browser tests                                        |
| ----------- | -------------------------------------------------------------------- | ---------------------------------------------------- |
| E01-REQ-66  | `retirement-permissions`, `retirement-races` (named family admin)    | No «Retirar» on another administrator or oneself     |
| E01-REQ-67  | `retirement-permissions`                                             | «the clan admin retires»                             |
| E01-REQ-68  | – (web only)                                                         | «asks first, and «No», Esc and Enter change nothing» |
| E01-REQ-69  | `retire`, `retirement-permissions`                                   | «a family admin retires»                             |
| E01-REQ-70  | – (web only; `codeAnnulledSince` in `retired-list`)                  | Both answers, no active code, only the issuing fails |
| E01-REQ-71  | `reactivate`                                                         | «reactivating»                                       |
| E01-REQ-72  | `retirement-permissions`                                             | No way to the list for a family admin                |
| E01-REQ-73  | `reactivate`, `retirement-races`                                     | A full Family                                        |
| E01-REQ-74  | `retire`, `reactivate`, `retirement-races`                           | –                                                    |
| E01-REQ-82  | `retire`, `retirement-races`                                         | Not at «Elegir perfil»                               |
| E01-REQ-105 | `retire`, `retirement-races` (changing the PIN)                      | A family admin retires                               |
| E01-REQ-106 | `reactivate`                                                         | The Member enters with the temporary PIN             |
| E01-REQ-107 | `retire`, `retirement-races`                                         | –                                                    |
| E01-REQ-108 | `reactivate`, `retirement-races`                                     | A taken name                                         |
| E01-REQ-109 | `retire`, `reactivate`, `retirement-permissions`, `retirement-races` | Retired or reactivated meanwhile                     |
| E01-REQ-110 | `retire` (rename, reset), `retirement-permissions`                   | – (slice A: retired meanwhile)                       |
| E01-REQ-111 | `retire`                                                             | Gone from the lists and «Elegir perfil»              |
| E01-REQ-112 | `retirement-races`                                                   | –                                                    |
| E01-REQ-113 | `retired-list`, `retirement-permissions`                             | «Miembros retirados»                                 |
| E01-REQ-114 | – (web only)                                                         | A family admin retires                               |
| E01-REQ-134 | `retire`, `reactivate`, `retirement-races`                           | The open device                                      |
| E01-REQ-135 | `reactivate`, `retirement-races`                                     | –                                                    |
| E01-REQ-136 | `retirement-races`                                                   | –                                                    |
| E01-REQ-137 | `retire`                                                             | The open device returns to «Elegir perfil»           |
| E01-REQ-140 | – (web only)                                                         | The dialog; «No», Esc and Enter send nothing         |
| E01-REQ-141 | – (web only)                                                         | A full Family, a taken name                          |
| E01-REQ-147 | `retirement-record`                                                  | –                                                    |

`@ci`: a family admin retires; the open device of the retired Member; the clan admin retires and
«Anular y emitir otro»; the clan admin reactivates and the Member enters.
