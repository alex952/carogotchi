# Contracts for both tracks – story 2.5

What the two tracks of story 2.5 share: «Retirar y reactivar congela y restaura a los Carogotchis», E02-REQ-112 to 122. It adds to [CONTRACTS-1.3.md](./CONTRACTS-1.3.md), which still holds in full for the Member, their sessions and their PIN, and to [CONTRACTS-2.2.md](./CONTRACTS-2.2.md), [CONTRACTS-2.3.md](./CONTRACTS-2.3.md) and [CONTRACTS-2.4.md](./CONTRACTS-2.4.md). The rules are in [CONTRACTS-2.1.md](../../../packages/rules/test/CONTRACTS-2.1.md) and the design in `arch-epic-cuidar-un-carogotchi.md` (AD-42, AD-46, AD-47, example F) and AD-20 of the spine. The test track does not read `src`.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that both tracks agree. It was decided during the build and the product owner has yet to review it.

There is no migration, no new route, schema, policy row, error code, security event, type of fact or text. `PENDING` stays empty. The contract commit has the signatures of `retirementStatements` and `reactivationStatements`, which add nothing yet, and tells a handler whether its attempt is the last one.

## Where things are

| Need                                         | Import                                                                                               |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Retiring and reactivating by the routes      | `retireMember`, `retired`, `reactivateMember` from `../support/retirement`                           |
| Somebody of each role                        | `seedRoles`, `signInAs` from `../support/families`                                                   |
| A clock that the test moves                  | `newBrowser({ clock })` with `TestClock` from `../support/clock`; share the `app` of both            |
| Carogotchis in any state, and the calls      | `seedBaby`, `seedReadyEgg`, `seedGrownBaby`, `facts`, `takeCare`… from `../support/carogotchis`      |
| A Member retired before this story           | `seedMember(familyId, { retired: true, retiredAt })` from `../support/seed`, and a seeded Carogotchi |
| The periods of a Member                      | `retirementsOf` from `../support/families`                                                           |
| Another command between a read and its batch | `hookedStore`, with `once: false` for every attempt, from `../support/store-hooks`                   |

API tests go in `apps/api/test/care-retirement/`, which Vitest already includes, and browser tests in `e2e/specs/care-retirement.spec.ts`, with a Family of their own: «Olivo Trece» is free.

After 10 days the recent PIN of the administrator is stale: sign them in again. Whoever comes back has a temporary PIN and is `forbidden` until they choose theirs, so read their Carogotchis as another Member, with `GET /api/members/{id}/carogotchis`.

## What makes it frozen

Three things, and none of them depends on the list of Carogotchis that the retirement read:

1. **Nobody writes.** Every command of the game has the guard `memberActive` of the owner in its batch: `adopt`, `care`, `hatch` and `evolve` because whoever acts is the owner, and `rename` for both. It holds already. Once the retirement commits, no Carogotchi of the Member is created or changed until they come back.
2. **Nobody reads.** Every route resolves only the Carogotchis of an active owner.
3. **Coming back settles first.** For every Carogotchi that the Member has then: `advance` to `retired_at` and, after it, `rebase` by `Δ`. `advance` changes nothing in one that was already there, so it is the same for one saved by the retirement and for one that it never saw.

So an egg adopted between the read of the retirement and its batch is frozen like the others. The retirement still has no `versionIs` of the Member, as ruled in story 1.3.

## `member.retire`

To the batch of story 1.3 it adds, for **every** Carogotchi of the Member, without a limit:

| Part      | Value                                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------ |
| Guard     | `versionIs` of the version that was read in this attempt                                                           |
| Statement | The state that `advance` gives at `retired_at`, and `version + 1`, also when no whole minute has passed (PINNED)   |
| Facts     | The pending `became_sad` and `became_sick`, at their exact minute, without an author, `recorded_at` = `retired_at` |

- `retired_at` is the `now` of the request, the same in every attempt. The seconds left over stay: `last_updated_at` moves only by whole minutes.
- A Carogotchi whose `last_updated_at` is later than `retired_at`, because a care won the race, keeps its state.
- Name, stage, `warmth`, `last_warmed_at`, `hatched_at`, `evolved_at`, grants, receipts and `daily_usage` are not touched. It is not a command of the day of anybody.
- **The last attempt (PINNED, D-E02-27).** If the first two attempts collide, the third sends the batch of story 1.3 and nothing of the Carogotchis. Otherwise a Member could stop their retirement by caring between attempts. What was left unsaved is settled when they come back. So the answer is `conflict` only in the cases in which story 1.3 already gave it.
- **A Carogotchi that cannot be read or advanced**, such as one of a species that the content does not know, does not stop the retirement either: it sends the batch of story 1.3 and nothing of any Carogotchi. The log of that request has `status` 200 and `code` `internal`, and nothing else about it. An error of the store that can be repeated still repeats the attempt, and one of the batch itself is still an error. Decidido por el orquestador; pendiente de revisión del responsable de producto.

## `member.reactivate`

`Δ = max(0, now - retired_at)`, with the `retired_at` of the open period. To the batch of story 1.3 it adds, for every Carogotchi of the Member:

| Part      | Value                                                                                                                                      |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Guard     | `versionIs` of the version that was read                                                                                                   |
| Statement | `rebase(advance(state, retired_at), Δ)`: `last_updated_at`, `sad_since` and `last_warmed_at` move by `Δ`; `version + 1`, also with `Δ` = 0 |
| Facts     | None if the retirement saved it. If not, its pending changes, at their exact minute and never after `retired_at`; `recorded_at` = `now`    |

- If one of them still cannot be read or advanced, the answer is `internal` and nothing changes: the Member stays retired, with their Carogotchis as they were, until it can be. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- A Member retired before this story, whose Carogotchis were never saved, comes back in the same way (PINNED, D-E02-28). That is why no migration is needed.
- `created_at`, `hatched_at` and `evolved_at` do not move: they are history. Neither do the facts already saved.
- The order of the refusals is that of story 1.3: `state_changed`, `family_full`, `name_taken`. A refused reactivation leaves the Carogotchis as they were, `version` included.
- Example F: 7200 in the four, retired at `L + 90 s`, is saved as 7197/7198/7197/7198 at `L + 60 s`. Reactivated 10 days later and read 30 s after that, it is 7194/7196/7194/7196 with `growth_minutes` 2 if a command then saves it.
- An egg with its warmth full still has `hatchReady`, and a baby that could grow, `evolveReady`.
- `canAdopt` is what it was: false for whoever had adopted.
- Retiring and reactivating again adds each `Δ`. Two at the same instant change only the `version`.

## While the owner is retired

| Request                                                         | The retired Member                                       | Anybody else, administrators included |
| --------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------- |
| `GET /api/carogotchis`, `adopt`                                 | `unauthenticated`                                        | Theirs, as always                     |
| `care`, `hatch`, `evolve`, `rename` of that one                 | `unauthenticated`                                        | `not_found`                           |
| `GET /api/members/{id}/carogotchis`                             | `unauthenticated`                                        | `not_found`                           |
| A command that they had already sent, with its same `commandId` | `unauthenticated`: the receipt is read after the session | –                                     |

- `not_found` goes before the owner, the reach and the recent PIN, and has no `details`: it is the answer to an id that never existed.
- `listCarogotchisOf` gives an empty list and `readCarogotchi`, `null`.
- Nothing of it is written, whatever is asked and however much time passes.
- Which Carogotchis they have is not told in «Miembros retirados» either.
- `listCarogotchisForMetrics`, the exception of E02-REQ-115, belongs to story 2.6. It must advance those of a retired Member to `retired_at` at most, and not trust that they are saved there.

## Races

| Between the read and the batch                                      | Expected                                                                                                      |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| A care, a `hatch`, an `evolve` or a rename wins over the retirement | Both are applied: the retirement repeats and saves the new state. The facts of both, once each                |
| The same in every attempt of the retirement                         | 200, retired in the third. The Carogotchi stays as the last command left it, and comes back settled           |
| The retirement wins over a care, `hatch`, `evolve` or own rename    | `unauthenticated` and nothing saved: no fact, use of the day or receipt                                       |
| The retirement wins over the rename of an administrator             | `not_found`, and no event `carogotchi_renamed`                                                                |
| An adoption wins over the retirement                                | Both are applied: one egg, frozen. Its state does not change while they are away, and comes back moved by `Δ` |
| The retirement wins over an adoption                                | `unauthenticated`: no egg, grant, fact or use. Once back, `canAdopt` is true                                  |
| Two retirements, or two reactivations                               | One 200 and one `state_changed`. The state is saved, or moved, once                                           |
| The Member saves their profile between every attempt                | 200, as in story 1.3                                                                                          |
| Whoever acts loses their role or is retired                         | `unauthenticated`, and no Carogotchi changes                                                                  |
| A reactivation, and a read of another Member                        | `not_found` or the moved state, never one in between                                                          |

An adoption that wins is dated some milliseconds after `retired_at`, and so may be its facts. No change of wellbeing is dated within the retirement.

## Screens

No screen and no text changes (PINNED, D-E02-29): `retireQuestion` and `reactivateQuestion` say nothing about Carogotchis, and `LABELS` has nothing new. The layout is that of stories 1.3 and 2.4. What there is to see:

- In «Mi Familia» and in Clan (administración) the card of the Member leaves the list with its «Sus Carogotchis», and comes back with it.
- An open card reads its «Sus Carogotchis» again only once the list of Members says that they are still there: nothing asks for those of whoever has just been retired.
- The open Casa of whoever is retired goes to «Elegir perfil», as in story 1.3, and no longer shows the Carogotchi.
- Whoever comes back enters with the temporary PIN, chooses theirs and finds in Casa the same Carogotchi, with the name, the stage and the meters that it had, and not the nest.

## Browser tests

`@ci`, and no other: retiring and reactivating by the screens, after which the Member finds their Carogotchi as it was, with the retirement dated days earlier in D1. No browser test controls the clock: to age a retirement, move `retired_at` and the instants of the Carogotchi back by the same amount.

## What changes of earlier stories

- The retirement of somebody with a Carogotchi writes in `carogotchis` and may write in `activity`. That of somebody without one is the same batch as before.
- The epic design says that an adoption makes a retirement fail its `versionIs` of the Member. It has none since story 1.3: «What makes it frozen» replaces that sentence.

## Not testable here

- A real batch at the same instant on a deployed D1: the local one is a single process.

## Requirement → test

`api/` is `apps/api/test/care-retirement/`; `web` is `e2e/specs/care-retirement.spec.ts`.

| E02-REQ | Tests                                                                                                                                                                           |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 112     | `api/retire`; `api/unsettled` (cannot be read or advanced); `api/return` (first step of example F); `api/races` (profile saves); `api/refusals-and-logs` (no names)             |
| 113     | `api/retire` (50 and more); `api/races` (a command wins, two of the same, an old version); `api/return` (one instant)                                                           |
| 114     | `api/while-retired` (time passes); `api/races` (adoption, read); `api/refusals-and-logs` (refusals); web (card)                                                                 |
| 115     | `api/while-retired` (the two seams, «Miembros retirados», their own list); web (card)                                                                                           |
| 116     | `api/while-retired` (each role, stale PIN, back again); `api/races` (rename of an administrator, read); web (open Casa)                                                         |
| 117     | `api/while-retired` (the retired Member, repeated `commandId`); `api/races` (the retirement wins, whoever acts is gone)                                                         |
| 118     | `api/return` (example F, both variants, Δ 0, twice, retired before); `api/unsettled` (settled later, or `internal`); `api/races` (adoption); `api/refusals-and-logs`; web `@ci` |
| 119     | `api/return` (like one that never left, facts, retired before); `api/races` (settled on return, read); web `@ci`, web (egg)                                                     |
| 120     | `api/return` (ready); web (egg)                                                                                                                                                 |
| 121     | `api/races` (a care and a command of each kind in both orders, at once, before every attempt)                                                                                   |
| 122     | `api/return` («example F through the routes»); `api/races` («before every one»)                                                                                                 |

`listCarogotchisForMetrics`, the exception of E02-REQ-115, is tested with story 2.6.

## What these tests take for granted

No document says it in so many words.

- If the `versionIs` of a Carogotchi fails in the three attempts of a reactivation, it answers `conflict` and the Member stays retired, as any guard does. Only a test can get there: nobody writes a Carogotchi of a retired Member.
- The facts that the two batches save have the owner and their Family in the same columns as those of a command.
