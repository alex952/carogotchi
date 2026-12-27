# Contracts for the test track – story 1.2

What the acceptance tests of story 1.2 can use without reading `src`. It adds to [CONTRACTS-1.5.md](./CONTRACTS-1.5.md), [CONTRACTS-1.4.md](./CONTRACTS-1.4.md), [CONTRACTS-1.7.md](./CONTRACTS-1.7.md) and [CONTRACTS-1.8.md](./CONTRACTS-1.8.md), which still hold except where the last section says so. The rules are in `arch-epic-entrar-en-el-clan.md` and the shapes in `contract.yaml`.

- **PINNED**: not written in the design in so many words. This file fixes it so that both tracks agree.
- **OPEN**: a question without an answer. Do not assert it either way.

At the contracts commit the 13 routes are registered with their schema, their policy and what their `{id}` points to. Whoever the policy allows gets 500 `internal`; every refusal is already the final one. The web has no new screen: only its step names and its API client. There is no migration, because every column was already there.

## Where things are

| Need                                                 | Import                                                                                  |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Two Families with every role and a retired Member    | `seedRoles()` from `../support/families`                                                |
| A Clan with the Families, codes and Members you list | `seedClanWith([{ name, code, members }])` from `../support/families`                    |
| A Family with 12 active Members, or n                | `fillFamily(familyId, n?)` from `../support/families`                                   |
| Sign in with a recent or a stale PIN                 | `signInAs(browser, member, familyCodeId, 'recent' \| 'stale')`, same file               |
| Rows of a Family or a Member                         | `membersOf`, `codesOf`, `passesOf`, `sessionsOf`, same file                             |
| Shared-device history of a pass                      | `historyOf(passId)`, same file; to add an entry, `seedEntry` from `support/pin-session` |
| The whole security record                            | `expectEvents({ type, memberId, familyId, devicePassId, at }, …)`, same file            |
| A valid body for any route, by registered path       | `exampleBody(path)` from `../support/examples`                                          |
| Guards                                               | `guards.memberActive`, `guards.activeMembersBelow` from `../support/seams`              |
| Another command between a read and its batch         | `hookedStore` from `../support/store-hooks`                                             |
| Browser: the clan admin's PIN is 11 minutes old      | `makeClanAdminPinStale()` from `e2e/support/database.ts`                                |
| Browser: remove a Family that a test created         | `removeFamily(name)` from `e2e/support/database.ts`                                     |

New tests go in `apps/api/test/families/` (Vitest already includes it) and `e2e/specs/families.spec.ts`. `{id}` is registered as `:id`.

`seedRoles` gives `admin` (clan admin), `tutor` (family admin) and `kid` in the first Family, and `otherTutor` (family admin), `other` and `retired` in the second.

**Invented names**: Clan «Los Olivos», Families «Olivo Uno» and «Olivo Dos», Members «Alba», «Bruno», «Clara», «Tutora», «Tutor» and «Retirada». A Family that a browser test creates needs a name of its own, such as «Olivo Tres», and has to be removed: a second run would find it taken.

## Routes

| Method and path                          | Action                  | Caller    | Request                               | Answer                              |
| ---------------------------------------- | ----------------------- | --------- | ------------------------------------- | ----------------------------------- |
| `POST /api/device-pass/release`          | `devicePass.release`    | `anyone`  | `emptySchema`                         | 200 `emptySchema`                   |
| `POST /api/profiles`                     | `profiles.create`       | `pass`    | `createProfileRequestSchema` (`auth`) | 201 `meSchema` (`auth`)             |
| `POST /api/me/profile`                   | `me.updateProfile`      | `session` | `updateProfileRequestSchema` (`auth`) | 200 `meSchema` (`auth`)             |
| `POST /api/me/pin/verify`                | `me.verifyPin`          | `session` | `verifyPinRequestSchema` (`auth`)     | 200 `emptySchema`                   |
| `POST /api/me/pin/change`                | `me.changePin`          | `session` | `changePinRequestSchema` (`auth`)     | 200 `emptySchema`                   |
| `POST /api/clan/rename`                  | `clan.rename`           | `session` | `renameClanRequestSchema`             | 200 `renameClanResponseSchema`      |
| `GET /api/admin/families`                | `families.listForAdmin` | `session` | –                                     | 200 `adminFamiliesResponseSchema`   |
| `POST /api/families`                     | `families.create`       | `session` | `createFamilyRequestSchema`           | 201 `createFamilyResponseSchema`    |
| `POST /api/families/{id}/code/issue`     | `familyCode.issue`      | `session` | `emptySchema`                         | 200 `issueFamilyCodeResponseSchema` |
| `POST /api/families/{id}/code/annul`     | `familyCode.annul`      | `session` | `emptySchema`                         | 200 `emptySchema`                   |
| `POST /api/families/{id}/sessions/close` | `familySessions.close`  | `session` | `emptySchema`                         | 200 `emptySchema`                   |
| `GET /api/families/{id}/members`         | `familyMembers.list`    | `session` | –                                     | 200 `familyMembersResponseSchema`   |
| `POST /api/members/{id}/role`            | `member.setRole`        | `session` | `setRoleRequestSchema`                | 200 `adminMemberSchema`             |

Schemas without a file are in `@caromagotchi/contracts/clan`. All objects are strict.

```
createProfile   { displayName, avatarId, pin }          → Me
updateProfile   { displayName?, avatarId? }, one at least → Me
verifyPin       { pin }                                 → {}
changePin       { currentPin, newPin }                  → {}
renameClan      { clanName }                            → { clanName }
adminFamilies                                           → { families: [{ id, name, hasActiveCode, activeMemberCount }] }
createFamily    { name }                                → { family: { id, name }, familyCode }
issue           {}                                      → { familyCode }
familyMembers                                           → { members: [{ id, displayName, avatarId, role }] }
setRole         { role: 'member' | 'family_admin' }     → { id, displayName, avatarId, role }
```

- `avatarId` is `avatar-1` to `avatar-8`. A PIN is four digits as text. `familyCode` is complete, `XXXXX-XXXXX`. `activeMemberCount` goes from 0 to 12 and does not count retired Members.
- **Cookies.** `profiles.create` sends a new `__Host-session` and the same `__Host-device` again, like login. `devicePass.release` removes `__Host-session` and never touches `__Host-device`. No other route of this story writes a cookie, not even the ones that close a session.

## Error codes

Any `POST` can also answer `forbidden` (foreign `Origin`), `validation_failed`, `conflict` and `internal`. Only `unauthenticated` (`{ reason: "expired" }`, CONTRACTS-1.7.md) and `validation_failed` (`{ fields }`) can have `details` here.

| Route                                | Code                                         | When                                                          |
| ------------------------------------ | -------------------------------------------- | ------------------------------------------------------------- |
| `devicePass.release`                 | None of its own                              | Without a pass or a session, or repeated: 200 without changes |
| `profiles.create`                    | `unauthenticated` 401, without `details`     | No valid pass: none, released, annulled or 180 days unused    |
|                                      | `pin_too_weak` 422                           | The PIN is weak                                               |
|                                      | `family_full` 409                            | The Family has 12 active Members                              |
|                                      | `name_taken` 409                             | An active Member of the Family has that name                  |
| `me.updateProfile`                   | `name_taken` 409                             | Same, another Member                                          |
| `me.verifyPin`, `me.changePin`       | `pin_incorrect` 401, **without `details`**   | Failures 1 to 4 in a row inside this session                  |
|                                      | `unauthenticated` 401, **without `details`** | Failure 5: the session is deleted                             |
| `me.changePin`                       | `pin_too_weak` 422                           | The new PIN is weak. Checked first: it counts no failure      |
| `families.create`                    | `name_taken` 409                             | A Family of the Clan has that name                            |
| `familyCode.annul`                   | `state_changed` 409                          | The Family has no active code                                 |
| `member.setRole`                     | `state_changed` 409                          | The Member already has that role. Closes no session           |
| The routes with `{id}`               | `not_found` 404                              | See «Who gets which refusal»                                  |
| The routes that ask for a recent PIN | `pin_required` 403, without `details`        | See the matrix                                                |

- `details.fields` names the top-level field: `['displayName']`, `['name']`, `['clanName']`, `['role']`. **PINNED**: `updateProfile` with `{}` answers `validation_failed` with `fields: []`, because no field in particular is wrong. `role: 'clan_admin'` is `validation_failed`.
- Order of the conflicts: `family_full` before `name_taken`. **PINNED**: `pin_too_weak` comes before both.
- `name_taken` compares normalised names in lower case: «Leo» and «LEO» collide, «Jose» and «José» do not. A retired Member leaves the name free. Writing one's own name again, also in other case, is not a collision.
- **PINNED**: changing to the PIN that one already has is accepted. No document forbids it.
- **OPEN**: whether names that look alike (U+0027 and U+02BC, Latin and Cyrillic) should collide. Today they do not (AD-28).

## Permission matrix

Every session route is `unauthenticated` without a session and `forbidden` with a temporary PIN, whatever the role and the age of the PIN. `profiles.create` and `devicePass.release` do not look at the session.

| Action                                                         | On                            | `member`    | `family_admin` | `clan_admin` | Recent PIN |
| -------------------------------------------------------------- | ----------------------------- | ----------- | -------------- | ------------ | ---------- |
| `devicePass.release`                                           | –                             | Yes         | Yes            | Yes          | No         |
| `profiles.create`                                              | With a valid pass             | Yes         | Yes            | Yes          | No         |
| `me.updateProfile`, `me.verifyPin`, `me.changePin`             | Oneself                       | Yes         | Yes            | Yes          | No         |
| `clan.rename`, `families.create`                               | The Clan                      | `forbidden` | `forbidden`    | Yes          | Yes        |
| `families.listForAdmin`                                        | The Clan                      | `forbidden` | `forbidden`    | Yes          | No         |
| `familyCode.issue`, `familyCode.annul`, `familySessions.close` | Any Family                    | `forbidden` | `forbidden`    | Yes          | Yes        |
|                                                                | None with that id             | `forbidden` | `forbidden`    | `not_found`  | –          |
| `familyMembers.list`                                           | Their own Family              | `forbidden` | Yes            | Yes          | No         |
|                                                                | Another Family                | `forbidden` | `forbidden`    | Yes          | No         |
|                                                                | None with that id             | `forbidden` | `not_found`    | `not_found`  | –          |
| `member.setRole`                                               | Any other active Member       | `forbidden` | `forbidden`    | Yes          | Yes        |
|                                                                | Oneself                       | `forbidden` | `forbidden`    | `forbidden`  | –          |
|                                                                | Retired, or none with that id | `forbidden` | `forbidden`    | `not_found`  | –          |

**Who gets which refusal.** In this order: `unauthenticated`, `forbidden` because of the temporary PIN or the role, `not_found`, `forbidden` because of the scope, `pin_required`. So the PIN is only asked for when everything else allows the action.

- An `{id}` that is not a UUID, one that does not exist and a retired Member give the same `not_found`.
- **PINNED**: a family admin can tell a Family that does not exist (`not_found`) from another one (`forbidden`). It follows from the order above; ids cannot be guessed.
- Recent is 10 minutes or less since `pin_verified_at`. Entering, creating a profile, choosing or changing the PIN and `me.verifyPin` set it.
- A denied request renews nothing and changes no row: compare with `snapshot()`.

## What each command changes

| Command                | Effect                                                                                                                                                                                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `devicePass.redeem`    | New in this story: the new pass also copies the rows of `device_pass_members` of the pass in the cookie, whatever its state, with their `last_entered_at`. An active previous pass is released, as before                   |
| `devicePass.release`   | Deletes the session of the cookie; the active pass becomes `released` with `ended_at`. A pass that is `annulled` stays so. The row is never deleted                                                                         |
| `profiles.create`      | Inserts an active `member` with `family_id` and `created_at`, `pin_temporary` 0; adds 1 to the `version` of the Family in the same batch; then the same as login: closes the previous session, opens one, records the entry |
| `me.updateProfile`     | Changes only what it receives. `GET /api/profiles` shows it                                                                                                                                                                 |
| `me.verifyPin`         | `sessions.pin_failed_count` 0 and `pin_verified_at` now                                                                                                                                                                     |
| `me.changePin`         | New `pin_salt` and `pin_hmac`; deletes the other sessions of the Member; the current one as in `verifyPin`. Does not touch the count nor the wait of the profile                                                            |
| `clan.rename`          | `clans.name`, normalised, and its `version`. `Me` shows it at once                                                                                                                                                          |
| `families.create`      | Inserts the Family and its active code                                                                                                                                                                                      |
| `familyCode.issue`     | The active code, if any, becomes `replaced`; inserts another; adds 1 to the Family. The passes stay `active`                                                                                                                |
| `familyCode.annul`     | The code becomes `annulled`; every pass of the Family, the released ones too, becomes `annulled`. `ended_at` stays where there was one. Adds 1 to the Family. Closes no session                                             |
| `familySessions.close` | Deletes every session of the Members of the Family, the clan admin's own too if it is their Family                                                                                                                          |
| `member.setRole`       | Changes the role and deletes all the sessions of that Member in the same batch                                                                                                                                              |

- The failures inside a session are in `sessions.pin_failed_count`. They neither read nor change the count or the wait of the profile. The attempt is counted before the PIN is checked.
- A released or annulled pass is like none in `GET` and `POST /api/profiles` and in login: `unauthenticated` without `details`. A session opened before keeps working.
- **PINNED**: the lists come in the order of the normalised name, Families and Members alike, as in `GET /api/profiles`. Families: 100 at most.

## Races

| Race                                                   | What the loser gets                                                                                                     |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Two profiles for the last place                        | `family_full`; one row more, and the `version` of the Family goes up by 1                                               |
| Two profiles, or two Families, with the same name      | `name_taken`                                                                                                            |
| Replace or annul a code while somebody redeems it      | `family_code_invalid` if the redemption comes later. If it came first, replacing keeps the pass and annulling annuls it |
| Annul while somebody enters or creates a profile       | `unauthenticated` if the entry comes later. If it came first, the session goes on                                       |
| Two «Emitir otro» at once                              | Both answer 200 with a code. Only the last one works                                                                    |
| Two «Anular» at once                                   | `state_changed`                                                                                                         |
| Take the role from somebody whose command is in flight | `unauthenticated`: their session is gone. The command changes nothing                                                   |
| Two changes of the same role at once                   | `state_changed`                                                                                                         |
| Several wrong PINs at once inside a session            | Each one counts. After the fifth, `unauthenticated`                                                                     |

## Security record

One event for each command that commits, in its batch, with ids, type and instant only. A command that is refused or that repeats after a collision adds none.

| `type`                   | Command                | `member_id`        | `family_id`            | `device_pass_id`   |
| ------------------------ | ---------------------- | ------------------ | ---------------------- | ------------------ |
| `family_created`         | `families.create`      | `NULL`             | The new Family         | Of the request     |
| `family_code_issued`     | `familyCode.issue`     | `NULL`             | The Family             | Of the request     |
| `family_code_issued`     | Rescue with a code     | `NULL`             | That of the clan admin | `NULL`             |
| `family_code_annulled`   | `familyCode.annul`     | `NULL`             | The Family             | Of the request     |
| `family_sessions_closed` | `familySessions.close` | `NULL`             | The Family             | Of the request     |
| `member_role_changed`    | `member.setRole`       | Whose role changed | Their Family           | Of the request     |
| `member_joined`          | `profiles.create`      | The new Member     | Their Family           | The pass presented |
| `clan_renamed`           | `clan.rename`          | `NULL`             | `NULL`                 | Of the request     |

- **PINNED**: creating a Family records `family_created` alone, not also `family_code_issued`. AD-31 and «Lotes de cada comando» say one event for each command.
- **PINNED**: `device_pass_id` is the pass with which the session was opened, also when it is no longer valid (the clan admin annulled the code of their own Family).
- The rescue with `issueFamilyCode` records two events, `clan_admin_pin_reset` and `family_code_issued`: ruled in story 1.4, for this story.
- `me.updateProfile`, `me.verifyPin`, `me.changePin`, `devicePass.release` and the lists record nothing. Renaming the Clan to the name that it has records an event.

## Screens

A screen has one level 1 heading. As before, the steps are entries of the browser history without an address and without data; «Atrás» and the back of the browser go to the screen in the second column. The names of the last column are the headings.

| Screen                | Reached from                                                       | Heading                                              |
| --------------------- | ------------------------------------------------------------------ | ---------------------------------------------------- |
| Soy nuevo             | «Soy nuevo» in «Elegir perfil»                                     | «Soy nuevo» (**PINNED**)                             |
| Its PIN               | The name and the avatar are ready                                  | «Elige un PIN nuevo», the screen of CONTRACTS-1.7.md |
| Yo                    | The avatar in the header of Casa, a button named «Yo» (**PINNED**) | «Yo»                                                 |
| Cambiar PIN           | «Cambiar PIN» in Yo                                                | «Escribe tu PIN», then «Elige un PIN nuevo» twice    |
| Clan (administración) | A button of Yo, only for the clan admin                            | The stored name of the Clan, from `clanName` of `Me` |
| PIN to administer     | An action that answered `pin_required`                             | «Escribe tu PIN para seguir»                         |
| Sin permiso           | See OPEN below                                                     | «Aquí no se puede pasar», with a button to «Casa»    |

- **«Elegir perfil»** gains «Soy nuevo» and «Otra familia». **PINNED**: the second is there because the mockup has it there; `EXPERIENCE.md` gives no place. It goes to «Código de Familia», without a dialog.
- **Soy nuevo** ends in Casa, signed in. **PINNED**: the first writing of its PIN and of «Cambiar PIN» has «Atrás»; that of a temporary PIN still has not.
- **Yo** has the avatar, the name, «Cambiar PIN», «Menos movimiento» and «Salir», which leaves the header of Casa. «Mi Familia» comes with story 1.3, whose folder it is: in this story a family admin sees nothing more than a member.
- **Cambiar PIN.** **PINNED**: the current PIN is checked as soon as it is written, with `me.verifyPin`, so a wrong one says «Prueba otra vez» on «Escribe tu PIN», never with the attempts left. A weak or different new PIN does not ask for the current one again. It ends in Yo.
- **PIN to administer.** The right PIN goes on with the action without another tap. A wrong one says «Prueba otra vez», without the attempts left. «Atrás», and the back of the browser, return to the screen without doing the action.
- **The fifth wrong PIN** inside a session, a change of role and «cerrar sesiones» lead to «Escribe tu PIN» of the same profile, **without** «Ha pasado mucho tiempo».
- An expired session returns, after the PIN, to the screen where it was noticed (E01-REQ-36), not always to Casa.
- **Codes.** A Family without an active code has «Emitir código»; with one, «Código activo», «Emitir otro» and «Anular». A new code is seen once with «Copiar» and «Solo se ve ahora»; when the screen is left or loaded again, only «Código activo».
- **«Anular»** opens a dialog (`role="dialog"` or `alertdialog`) with one sentence and the safe button focused. Esc and the safe button close it without a request, and the focus goes back to «Anular».
- **«Menos movimiento»** sends no request and survives a reload. **PINNED**: it is in `localStorage` under `less-motion` with the value `true`, and it is a switch or a checkbox with that name. With it, or with `prefers-reduced-motion`, no element has a running animation or a transition.
- Names of 24 characters without spaces go to more lines and are never cut, at 320 px with text at 200 % too. A name inside a sentence is isolated from its direction (`<bdi>` or `dir="auto"`).
- The offline band, the disabled style, the focus ring, 48 px targets and the PIN pad that does not move are those of the earlier stories, on every new screen.

The texts that `EXPERIENCE.md` fixes are in `LABELS` (`e2e/support/labels.ts`), after «Story 1.2».

## Texts that are missing

**OPEN**. No document gives these texts, so neither track may invent them. Until the product owner answers, find the control by its role and its place, or leave the test out.

- Soy nuevo: the label of the name, the name of the group of avatars and of each avatar, the button to go on; the messages for a name that is not valid, `name_taken` and `family_full`. «Ese nombre ya está. Pon otro.» and «No caben más en la familia» exist, but only for a reactivation.
- Yo: the buttons to change and save the name and the avatar, their messages, and the name of the button to Clan (administración): the diagram says «Clan».
- Clan (administración): change and save the name of the Clan; create a Family, with its field and `name_taken`; close the sessions of a Family; name and dismiss a family admin; how each role is said.
- The sentence and both buttons of the dialog of «Anular».

## Other open questions

- **OPEN**: how a person «opens a route without permission» (E01-REQ-103). The screens have no address, only the clan admin sees the button, and whoever loses a role loses the session. As designed, the screen appears only if the server answers `forbidden` to Clan (administración): give that answer with `page.route`. Do not go to an invented URL.
- **OPEN**: whether «Emitir otro», closing the sessions of a Family and changing a role need a confirmation. «Interaction Primitives» lists administration among what is confirmed, but only «Anular» has a requirement.
- **OPEN**: what «Reintentar» shows when the first `profiles.create` had arrived and its answer was lost. The second one answers `name_taken`, for the profile that the same person just created.

## Tests of earlier stories that step 3b breaks

They pass at the contracts commit. The test track changes them:

| Where                                                                         | Why                                     |
| ----------------------------------------------------------------------------- | --------------------------------------- |
| `entry/all-routes.test.ts`, `anonymous` of `/api/device-pass/release`         | 500 `internal` now, `[200]` then        |
| `pin-session/security-log.test.ts`, «a rescue that also issues a Family code» | It records `family_code_issued` too     |
| `e2e/specs/entry.spec.ts` and `entry-notices.spec.ts`, every use of `signOut` | «Salir» moves from Casa to Yo           |
| `e2e/support/pin-session.ts`, comment of `comeBackToTheApp`                   | Casa will have more to tap than «Salir» |
| README of this folder, «Deferred to a later story»                            | The rows that say 1.2                   |

Already changed in the contracts commit: `entry/all-routes.test.ts` has the 13 routes, and `entry-notices/expired-session.test.ts` and `pin-session/session-lifetime.test.ts` send `exampleBody(path)`, because the schema comes before the session.

## Slice B – administration

Where this section differs from the sections above, it holds: the rulings of the build settled after them what «Texts that are missing» and «Other open questions» leave open about Clan (administración), its confirmations included. The strings are in `LABELS` (`e2e/support/labels.ts`), after «Story 1.2, administration».

### What each test defends

| Requirement           | API tests (`families/`)                                                          | Browser tests (`e2e/specs/clan-admin.spec.ts`)                             |
| --------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| E01-REQ-15, 45        | `admin-authorisation` (every role and Family), `admin-members`                   | A member and a family admin have no way in; a command answered `forbidden` |
| E01-REQ-24            | `admin-authorisation` (temporary PIN)                                            | –                                                                          |
| E01-REQ-37            | `admin-members` (sessions deleted), `admin-races` (actor guard)                  | The session of the named Member closes                                     |
| E01-REQ-42            | `admin-families` (create, HMAC only, first code), `admin-races` (same name)      | Code once and «Copiar», name taken                                         |
| E01-REQ-43            | `admin-families` (replace, passes stay), `admin-races`                           | «Emitir otro» asks and keeps the devices                                   |
| E01-REQ-44            | `admin-families` (annul, passes), `admin-races` (redeem, enter, create)          | Devices go back to the code screen                                         |
| E01-REQ-46            | `admin-families` (close sessions)                                                | «Cerrar sesiones» asks, Members go to the PIN                              |
| E01-REQ-53            | `admin-members`, `admin-authorisation`, `admin-races`                            | Name and dismiss, the name of each role                                    |
| E01-REQ-62, 102       | `admin-authorisation` (10 minutes, then `me.verifyPin`)                          | Prompt, right and wrong PIN, «Atrás», fifth failure                        |
| E01-REQ-93            | `admin-authorisation`, `unimplemented-routes`, `entry/all-routes`                | –                                                                          |
| E01-REQ-101           | –                                                                                | «Anular» dialog with the safe button focused                               |
| E01-REQ-103           | –                                                                                | «Aquí no se puede pasar», history left by the clan admin                   |
| E01-REQ-104, 159, 160 | –                                                                                | Reduced motion and offline on the new screens                              |
| E01-REQ-132           | `admin-families` (history inherited after annulling)                             | –                                                                          |
| E01-REQ-133           | `admin-families` (list without codes, 100 at most)                               | «Código activo», no code after leaving                                     |
| E01-REQ-146           | `admin-record` (each event, atomic, rescue, console), `pin-session/security-log` | –                                                                          |
| E01-REQ-164, 167      | `admin-clan-name`                                                                | Stored name as heading, long names at 320 px                               |
| E01-REQ-166, 168      | `admin-clan-name`, `admin-families`                                              | Rename, invalid name                                                       |

The rescue with `issueFamilyCode` records `clan_admin_pin_reset` and `family_code_issued`, both without a pass: `pin-session/security-log.test.ts` changed for it.

### Settled at the convergence

By «Accepted from the slice B implementation» of the rulings of the build, and tested in `clan-admin.spec`:

- The fifth wrong PIN on the prompt to administer goes to «Elegir perfil» and nowhere else. A session that expired on the prompt goes to the PIN of the same profile and, from there, back to Clan (administración).
- The roles read «Miembro», «Administrador de Familia» and «Administrador del Clan».
- Tapping the name of a Family unfolds its Members. Its code and session buttons are always visible.
- `state_changed` (a code already annulled, a role already changed) shows «Hecho», and the lists are read again.
- «Hecho» follows «Copiar».

### Assumed by the browser tests

No document draws Clan (administración). `e2e/support/clan-admin.ts` expects a Family to be one list item with its name and controls, and a Member another inside it. A dialog has exactly two buttons. «Hecho» follows «Anular», «Cerrar sesiones», «Hacer administrador» and «Quitar administrador».

### Open in slice B

- **Confirmations.** `EXPERIENCE.md`, «Acción destructiva», names only annulling among the actions of this story. The tests follow the rulings: also «Emitir otro», «Cerrar sesiones» and «Quitar administrador».
- Whether the clan admin's own row offers a role button (the server answers `forbidden`). Not asserted.
- Where «Atrás» leads from the code shown once. Only that the code is gone.
- What a screen says on `conflict`, and what it shows when the answer to «Crear» or «Emitir» is lost. Not tested.
