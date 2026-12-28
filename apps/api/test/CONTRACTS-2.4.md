# Contracts for both tracks – story 2.4

What the two tracks of story 2.4 share: «El Carogotchi crece y lleva su nombre», E02-REQ-94 to 111 and 140. It adds to [CONTRACTS-2.2.md](./CONTRACTS-2.2.md) and [CONTRACTS-2.3.md](./CONTRACTS-2.3.md), which still hold except where the last section says so. The rules are in [CONTRACTS-2.1.md](../../../packages/rules/test/CONTRACTS-2.1.md), the design in `arch-epic-cuidar-un-carogotchi.md`, the shapes in its `contract.yaml` and the texts in `EXPERIENCE.md`. «Mi Familia» is in [CONTRACTS-1.3.md](./CONTRACTS-1.3.md). The test track does not read `src`.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that both tracks agree. It was decided during the build and the product owner has yet to review it.

There is no migration: `growth_minutes`, `evolved_at` and `security_events` exist. The contract commit has the schemas, the policy, the fact `carogotchi.evolved`, the event `carogotchi_renamed` and the three routes, which answer `internal`. The web has its API client and a step «grown» that nothing leads to.

## Where things are

| Need                                                | Import                                                                                                                      |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Schemas of the requests and of the list             | `evolveRequestSchema`, `renameCarogotchiRequestSchema`, `memberCarogotchisSchema` from `@caromagotchi/contracts/carogotchi` |
| Minutes that a baby needs                           | `MINUTES_TO_GROW` from `../support/carogotchis`. No test writes 4320                                                        |
| A baby that is ready                                | `seedGrownBaby(memberId, columns)`, same file                                                                               |
| The three calls                                     | `evolve(browser, id, commandId?)`, `renamePet(browser, id, name?)`, `listPetsOf(browser, memberId)`, same file              |
| Somebody of each role, with a recent or a stale PIN | `seedRoles`, `signInAs(browser, member, codeId, 'stale')` from `../support/families`                                        |
| Naming and dismissing an administrator              | `setRole` from `../support/admin`                                                                                           |
| Retiring somebody with the real command             | `retiredByAdmin(world, memberId)` from `../support/retirement`                                                              |
| The security record                                 | `expectEvents` from `../support/families`, `securityEvents` from `../support/pin-session`                                   |
| Another command between a read and its batch        | `hookedStore` from `../support/store-hooks`                                                                                 |
| Browser: a baby that is ready, or almost            | `givePet(name, { name, growthMinutes })` and `MINUTES_TO_GROW` from `e2e/support/database.ts`                               |

API tests go in `apps/api/test/growth-names/`, which Vitest already includes, and browser tests in `e2e/specs/growth-names.spec.ts`, with a Family of their own: «Olivo Once» is free.

## Routes

| Method and path                     | Action                   | Request                         | Answer                         |
| ----------------------------------- | ------------------------ | ------------------------------- | ------------------------------ |
| `POST /api/carogotchis/{id}/evolve` | `carogotchi.evolve`      | `evolveRequestSchema`           | 200 `carogotchiResponseSchema` |
| `POST /api/carogotchis/{id}/rename` | `carogotchi.rename`      | `renameCarogotchiRequestSchema` | 200 `carogotchiResponseSchema` |
| `GET /api/members/{id}/carogotchis` | `memberCarogotchis.list` | –                               | 200 `memberCarogotchisSchema`  |

`evolve` has a receipt and `rename` has none. Requests are strict.

`rename` sends in `memberId` the profile that the screen shows, as `adopt` does: whoever acts, and not the owner. If the session is of another by then, it answers `forbidden` and saves nothing, not even the event: two tabs of one browser share the session. Decidido por el orquestador; pendiente de revisión del responsable de producto.

### Who may

| Action                   | Member                     | Family admin                                                 | Clan admin | Recent PIN               |
| ------------------------ | -------------------------- | ------------------------------------------------------------ | ---------- | ------------------------ |
| `carogotchi.evolve`      | Their own                  | Their own                                                    | Their own  | No                       |
| `carogotchi.rename`      | Their own                  | Their own and those of their Family, administrators included | Any        | Only for that of another |
| `memberCarogotchis.list` | Those of any active Member | The same                                                     | The same   | No                       |

The order of the refusals is session, temporary PIN (`forbidden`), existence (`not_found`), owner or reach (`forbidden`), recent PIN (`pin_required`) and, for `rename`, the `memberId` of the screen (`forbidden`), before the stage and the name are looked at. An unknown or malformed id and that of a retired Member, or of their Carogotchi, are `not_found` for everybody, also for who could never rename it. An administrator needs no recent PIN for their own Carogotchi.

### `evolve`

It advances the state to `now` and then judges it: `not_baby` for an egg or an adult, `not_ready` for a baby without `evolveReady`, and the daily limit last. Sad, sick or asleep it is accepted (D-E02-21, confirmed): growth only counts while it is well, so the moment of growing needs no other condition.

| Saved                  | Value                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------ |
| `carogotchis`          | `stage` `adult`, `evolved_at` = `now`, the advanced state, `version + 1`                   |
| Not touched            | The four stats, the sleep and the wellbeing that `advance` gives; `name`; `growth_minutes` |
| `daily_usage`, receipt | As in `hatch`                                                                              |
| Facts, in order        | The pending transitions without an author, `carogotchi.evolved` with `{}` and no `origin`  |

The minutes before it have the rates of a baby and those after it, the rates `adult`. The seconds left over count for the first adult minute (PINNED: `last_updated_at` only moves by whole minutes).

### `rename`

| Case                                                     | Expected                                                                                              |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Another name                                             | `name` and `version + 1`; one use of the day of whoever acts. No other column, no fact and no receipt |
| Time has passed                                          | The answer is advanced in memory; `last_updated_at` and the pending transitions stay as they were     |
| The name that it already has, once normalised            | 200 with the same `version`; nothing is saved, not even a use or an event                             |
| The same with the 400 commands of the day                | Also 200 (PINNED: it is not a command that is saved, and the limit is the last check)                 |
| Only capital letters or accents change                   | It is another name (PINNED)                                                                           |
| The name of another Carogotchi, of the same owner or not | Accepted (PINNED: no document asks for different names)                                               |
| An egg                                                   | `state_changed` with `egg`                                                                            |
| 0 or 13 characters, or one that is not allowed           | `validation_failed` with `['name']`                                                                   |
| That of another, by an administrator                     | The same, without `actions`, and the event `carogotchi_renamed` in the same batch                     |
| 400 commands of whoever acts                             | `daily_limit_reached` and nothing saved. The limit of the owner does not count for an administrator   |

`carogotchi_renamed` has the owner in `member_id`, the Family of the owner in `family_id`, the pass of the request in `device_pass_id` and `now`. It has no name and no id of the Carogotchi or of who acts. Renaming one's own leaves no event, whatever one's role.

### `memberCarogotchis.list`

From the oldest to the newest and 50 at most, each as it is at `serverNow` and never with `actions`, also when a Member asks for their own. An active Member without any: 200 and an empty list. It writes nothing.

## Races

| N.º of the design | Between the read and the batch                     | Expected                                                                          |
| ----------------- | -------------------------------------------------- | --------------------------------------------------------------------------------- |
| 2                 | The same `evolve`, delivered twice                 | One effect, one fact and two equal answers                                        |
| 6                 | Another `hatch`, or another `evolve`               | `not_egg`, `not_baby`; one fact                                                   |
| 7                 | A care, and a rename by an administrator           | Both are applied, whichever goes first                                            |
| 14                | A care, and an `evolve`                            | Both, or the care reads its reason on the adult                                   |
| –                 | An `evolve`, and a rename by either                | Both: an adult with the new name, `version + 2`                                   |
| –                 | Two different names                                | The last one saved stays; `version + 2`                                           |
| 8                 | The administrator loses their role                 | `unauthenticated` and nothing saved: their sessions are gone                      |
| 15                | The owner is retired, and an administrator renames | `not_found` and nothing saved, not even the event                                 |
| 15                | The owner is retired, and renames or evolves       | `unauthenticated` and nothing saved (PINNED: as in race 5, their session is gone) |
| –                 | The use of whoever acts goes from 399 to 400       | `daily_limit_reached` and nothing saved                                           |

## Screens

Names and texts are those of `LABELS`.

**Header of Casa.** With a baby or an adult, the name is a button named like it, after «Yo» and before the drawing in the focus order. It opens the sheet. `egg` and the name of the Member stay as plain text.

**«Cambiar nombre».** A modal dialog named `renamePet` with the button `close`, the textbox `petName` with the current name written and the button `save`.

| Case                                | What is seen                                                                                                                     |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Confirmed                           | It closes and `saved` is read, also in the administration (PINNED: there the other actions say `done`). The new name is in sight |
| `close`, Esc or back of the browser | It closes without sending anything and the focus goes back to what opened it. While it is sent, none of them works (PINNED)      |
| A name that is not valid            | `invalidName`, with the sheet open and nothing sent                                                                              |
| It fails, or takes 10 s             | `actionFailed` and `retry`, with the sheet open and what was written                                                             |
| Daily limit                         | `dailyLimit`, with the sheet open and without `retry`                                                                            |

It is the `sheet` of `DESIGN.md`. Decidido por el orquestador; pendiente de revisión del responsable de producto:

- It is at the bottom of the window, as wide as the column of the app and 80 % of the height at most. Its title and `close`, and `save`, stay in sight, and what is between them scrolls. Only a window too low for the three scrolls the whole sheet.
- It comes up in 200 ms, in steps, and at once with less motion.
- At 320 px with text at 200 % the title and the name grow only as far as the title fits in a line and twelve letters of the usual widths fit in the field, which is as wide as the sheet. Twelve of the widest do not fit, and the field scrolls.

**«¡Está creciendo!»**, `growing`, is the main button of Casa with `evolveReady`, whatever its state. It goes under the meters and above the keys, like «¡Va a nacer!» (PINNED: the focus order of EXPERIENCE.md says so, and its row «Evolución lista» says above the meters). Everything else works the same.

- It stays sunken until the answer, and no key sends meanwhile. Failure, `retry`, the daily limit and no connection: as in the other commands, without leaving Casa.
- `state_changed`: Casa reads again and says `alreadyGrown` for `not_baby` and `hasChanged` for `not_ready`.
- Confirmed, a full screen with the `h1` `grown(name)`, the drawing and one button, `okay`. The images, of 300 ms each, once: the baby, the baby one pixel up, the baby and the adult, which stays. With less motion: the baby for 300 ms and the adult (PINNED, as in hatching).
- The title is on top, the drawing in the middle and `okay` at the bottom, at the same height as `ready` when hatching, whose field is above it. With large text the page scrolls. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- `okay` works from the start (PINNED). It and the back of the browser go to Casa, with the adult; forward does not open the screen again (PINNED). There is no «Atrás» button: the documents only name `okay`.
- The drawing is named `petAlt(name, 'cría' | 'adulto', state)` with the state that it has.

**«Sus Carogotchis».** In the card of a Member, in «Mi Familia» and in Clan (administración): a heading `theirPets` and a list with one row for each: its drawing, its name or `egg` and, except for an egg, the button `renamePet`, described by the name of the Carogotchi. Without any, `noPetYet`.

- A family admin also sees it in the card of another administrator of their Family, under `resetByClanAdmin`, which is still the only thing said there about the Member: they may rename the Carogotchis, and not the Member.
- One's own row does not open, so it has no list: one's own name is changed in Casa (PINNED: UXQ-145).
- It is read when the card opens: `loading`, and `actionFailed` with `retry`. If the Member has been retired meanwhile, the list of Members is read again. After `retry` the focus is on `theirPets`, and never on a message that is left empty. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- Saving asks for the PIN if it is not recent (`confirmPin`) and then saves by itself. Going back from the PIN returns to the sheet with what was written, and saves nothing.
- `not_found` or `forbidden` about that Carogotchi, still being an administrator: `actionFailed` without `retry`, and the lists are read again, as in story 1.3.

- When the `memberId` is not that of the session, Casa finds out again whose session it is, and the administration screens do what they do with any `forbidden` about a Carogotchi.

## Browser tests

`@ci`, and no other: the refusal of a family admin who renames a Carogotchi of another Family, through the API (E02-REQ-110); and growing from a seeded baby to the adult in Casa (E02-REQ-111).

`renamePet` and `renameClan` have the same text, so in Clan (administración) look for it inside the row.

## What changes of earlier stories

- The name in the header of Casa is a button: a test that looks for it as text still finds it.
- The card of a Member in story 1.3 has the new list, and that of another administrator is no longer only a sentence.
- `families/unimplemented-routes.test.ts` has the three routes in `PENDING`: whoever gives one its logic takes it out.

## Not testable here

- That the growth reads well, and that the adult looks grown: a person judges it.
- What a real screen reader says, and a real phone, Safari included.
