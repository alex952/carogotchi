# Contracts for the three tracks – story 5.1

What the tracks of story 5.1 share: «Cada Miembro reúne varios Carogotchis y elige cuáles están en casa», E05-REQ-01 to 24 and 77 to 79. The design is `arch-epic-coleccion-y-carodex.md` (AD-70, AD-71, AD-75 to AD-77), the shapes are in its `contract.yaml`, the texts in `EXPERIENCE.md` and the anatomy in `DESIGN.md`. The decisions D-E05-01 to D-E05-46 of the epic hold here. The contracts of earlier stories, [CONTRACTS-2.2.md](./CONTRACTS-2.2.md) to [CONTRACTS-4.2.md](./CONTRACTS-4.2.md), still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` or `packages/rules/src` beyond what this file names.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree. It was decided during the build and the product owner has yet to review it.

Nobody can get a second Carogotchi until 5.2: every test seeds them. Of 5.2 and not of this story: eggs that wait, `pendingEggs`, «Huevos esperando», the gift mark on «Todos», `claim`, `already_claimed`, streaks, the prize and the other Species. Of 5.3: the Carodex and **every change of the figures of the metrics**.

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track           | Files                                                                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API + rules** | `packages/rules/src/**`, `packages/content/src/**`, `packages/contracts/src/**`, `apps/api/src/**`, each with its `*.unit.test.ts`                                   |
| **Web**         | `apps/web/**`                                                                                                                                                        |
| **Tests**       | `packages/rules/test/**`, `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                       |
| **Nobody**      | `apps/api/migrations/**`, `apps/api/vitest.config.ts`, every `package.json`, `pnpm-lock.yaml`, and what the next table calls complete: a change to them is escalated |

## What this commit has

| Complete: it only changes by escalation                                                            | Without logic: the body throws `not implemented`          |
| -------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `0010_carogotchi_rest.sql`; `homeMax` in `clan.json` and its schema                                | `rest`, `comeHome` (`packages/rules/src/care.ts`)         |
| `restedAt` in `CareState`, null in a new egg; its column read and written by `care/carogotchis.ts` | `rest`, `comeHome` (`apps/api/src/features/care/home.ts`) |
| The schemas of `contracts/src/carogotchi.ts`: `resting`, `homeMax`, the reasons, the two requests  |                                                           |
| The guards `carogotchisAtHomeBelow` and `nonEggAtHomeAtLeast`, with their SQL                      |                                                           |
| The two routes with their action, and `Resource.resting`, which `loadVisibleCarogotchi` fills      |                                                           |
| `care/command-parts.ts`: what the commands share, taken out of `commands.ts` without a change      |                                                           |
| `rest` and `comeHome` of `apps/web/src/features/home/home-api.ts`                                  |                                                           |
| `LABELS`, `givePets`, `seedAdult`, `seedResting`, `seedInOrder`, `sendToRest`, `bringHome`         |                                                           |

**Present in the types and not obeyed yet**, all of it for the API track:

- `advance` goes past `restedAt`, `rebase` does not move it, and no rule answers `resting`.
- `ownerOnly` and `ownerOrAdministrator` do not look at `Resource.resting`.
- The lists still have the order of E02, a limit of 50 and the resting ones for everybody.
- Retiring still saves those that rest.

The two routes answer `internal`, so they are in `PENDING` of `families/unimplemented-routes.test.ts`. The test track empties that list; it is red there until the merge.

## Data

```sql
ALTER TABLE carogotchis ADD COLUMN resting INTEGER NOT NULL DEFAULT 0 CHECK (resting IN (0, 1));
ALTER TABLE carogotchis ADD COLUMN rested_at INTEGER CHECK ((resting = 1) = (rested_at IS NOT NULL));
CREATE INDEX carogotchis_member_home ON carogotchis (member_id, resting, created_at, id);
```

In code there is one field, `restedAt: number | null`; `resting` is whether it has a value. Only `rest`, `come-home` and the reactivation (`rested_at` only) change them.

## Rules

```ts
rest(state, now, species, care):
  | { ok: true; state: CareState; transitions: Transition[] }
  | { ok: false; reason: 'not_adult' | 'resting' }
comeHome(state, now): { ok: true; state: CareState } | { ok: false; reason: 'not_resting' }
```

- **`advance`** goes up to `min(now, restedAt)`. Nobody else has to remember it.
- **`rest`** takes a state as it was saved and does its own `advance`. `not_adult` is checked first and then `resting`. It sets `restedAt = now` and changes neither the sleep nor the wellbeing: a sad, sick or sleeping adult can rest and comes back the same (D-E05-32).
- **`comeHome`** is `rebase` by `max(0, now − restedAt)` and `restedAt = null`. It has no transitions.
- **`rebase`** also moves `restedAt`, when it has a value.
- **`applyCare`** and **`availableActions`** answer `resting` for the seven actions, before any other `CareRefusal`; only `wrong_item` goes before. **`hatch`** and **`evolve`** answer `resting` before `not_egg`, `not_baby` and `not_ready`.
- The rules know nothing of how many there are at home.

The examples A1 to A3, B1 to B4, C and D of the design are the cases, figure by figure.

## Routes

| Route                                  | Action                | Body            | Answer                          |
| -------------------------------------- | --------------------- | --------------- | ------------------------------- |
| `POST /api/carogotchis/{id}/rest`      | `carogotchi.rest`     | `{ commandId }` | 200 `{ serverNow, carogotchi }` |
| `POST /api/carogotchis/{id}/come-home` | `carogotchi.comeHome` | `{ commandId }` | 200 `{ serverNow, carogotchi }` |

Both are idempotent: the same `commandId` gets the saved answer, and with another body or route `validation_failed` with `fields: ["commandId"]`. An unknown key is `validation_failed`. A refusal saves no receipt.

`carogotchi` is the view of the owner, with `actions`. While it rests: `resting: true`, the state of `rested_at`, the seven actions `resting`, and `serverNow` is the real one.

### Who is refused, in this order

| Who asks, and about which                                  | Answer                   |
| ---------------------------------------------------------- | ------------------------ |
| Without a session                                          | `unauthenticated`        |
| With a temporary PIN                                       | `forbidden`              |
| An id that does not exist, is malformed or is of a retired | `not_found`              |
| That of another, resting, whatever the role of who asks    | `not_found`              |
| That of another, at home, whatever the role                | `forbidden`              |
| Their own                                                  | What the command answers |

The fourth row holds for **every** route with a Carogotchi: `care`, `hatch`, `evolve`, `rest`, `come-home` and `rename`. In `rename` it goes before the role and the recent PIN, so an administrator cannot tell that it exists (D-E05-20).

### Why a command is refused: `state_changed`, first reason that applies

| Command              | Order                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------- |
| `rest`               | `not_adult`, `resting`, `last_at_home`, and then `daily_limit_reached`                                        |
| `come-home`          | `not_resting`, `home_full`, and then `daily_limit_reached`                                                    |
| `care`               | Item not valid (`validation_failed`), `no_item`, `resting`, the reasons of E02, and then the limit of the day |
| `hatch` and `evolve` | `resting`, the reasons of E02, and then the limit of the day                                                  |

- **`last_at_home`**: fewer than 2 of the Member at home that are **not eggs**. An egg does not count as the one that stays.
- **`home_full`**: `homeMax` or more of the Member at home, **eggs included**.
- An egg or a baby answers `not_adult`, also when it is the only one.

### The batch

| Part       | `rest`                                                                                                   | `come-home`                                                                          |
| ---------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Guards     | `memberActive`, `versionIs` of the Carogotchi, `nonEggAtHomeAtLeast { min: 2 }`, `usageBelow`            | `memberActive`, `versionIs`, `carogotchisAtHomeBelow { max: homeMax }`, `usageBelow` |
| Statements | The Carogotchi with `version + 1`; `members.version + 1` (`bumpMember`); the use of the day; the receipt | The same                                                                             |
| Facts      | The pending transitions up to `now`, and nothing about resting                                           | None                                                                                 |

- `commit` of `command-parts.ts` puts `memberActive`, the use and the receipt. The guards are evaluated before the statements: `min` is 2 because the one that leaves is still counted.
- Both count as one of the 400 commands of the day. Neither is a care: no `care.performed`, no item.
- `rename` of one that rests: only its owner, saves the name and `version + 1` and never its state (E05-REQ-79).

### Reading

- **`GET /api/carogotchis`**: `{ serverNow, memberId, canAdopt, carogotchis, homeMax }`. Those at home and then those that rest, each group by `created_at` and `id`. 200 at most: the newest that rest are left out.
- **`GET /api/members/{id}/carogotchis`**: to another Member, only those at home; to oneself, all, in the same order and also without `actions`. 200 at most.
- `listCarogotchisOf(store, memberId, now)` and `readCarogotchi(store, id, now)` of `care/queries.ts` keep their signature and are for others: they leave out who rests, and `readCarogotchi` gives `null` (PINNED: E06 reads through them). How the route tells the owner apart is for the API track.
- No read writes.

### Retiring and coming back

- Retiring writes and guards only those at home. One that rests keeps its row and its `version`.
- Reactivating moves all of them: for one that rests, `last_updated_at`, `rested_at` and the other instants of its state move by the time away, with `version + 1`.
- After both, coming home gives the same stats as without the retirement (E05-REQ-24).

### Metrics

The figures do not change in this story. That `advance` stops at `restedAt` is enough for E05-REQ-05: whoever rests gets no new sickness. Cutting a sickness that was already saved, and the denominator, are of 5.3.

### Two commands at once

| Between the read and the batch                              | Expected                                                                  |
| ----------------------------------------------------------- | ------------------------------------------------------------------------- |
| 10 `come-home` of 10 that rest, with one place              | Exactly one 200 and nine `home_full`; 3 at home                           |
| Another `rest`, with two that are not eggs at home          | One 200 and one `last_at_home`                                            |
| A care of the same one, before a `rest`                     | Both are applied: the `rest` repeats and keeps the effect of the care     |
| A `rest`, before a care of the same one                     | The care repeats and answers `resting`; nothing of it is saved            |
| The same `come-home` with another `commandId`               | `not_resting`                                                             |
| The same `commandId`                                        | The answer saved                                                          |
| The owner is retired                                        | `unauthenticated` and nothing saved                                       |
| A `rest` or `come-home`, before the batch of the retirement | The retirement goes through; after coming back the state is the right one |
| An administrator renames one that goes to rest              | `not_found`, and the name does not change                                 |

Local D1 runs one batch at a time, so no race shows that `bumpMember` is missing: assert that `members.version` goes up by exactly 1.

## Web

### What `Entry` keeps

The id of the chosen Carogotchi and whose it is, in memory only. Casa and Mochila receive it. A choice of another Member, or of one that is not in the list, does not count.

- **Without a choice**, the first one at home when Casa opens. From then on the one on the screen stays, chosen or not (ruling 2). A reload goes back to the first.
- **Mochila**: «Usar» is with the chosen one (D-E05-46), and `useQuestion` has its name. If it rests, the sheet of the item says `isResting` and nothing is sent.
- **If the chosen one goes to rest from this device**, or that was there without a choice, Casa shows the first one at home. Bringing one home does not change the one on the screen (ruling 2).
- **If another device sends it to rest**, it stays on the screen, chosen or not, until the person chooses another: frozen, badge «Z», no key marked, and the keys unavailable and saying `isResting` as a message of the page. Its name is not a button then, since no screen of E05 renames one that rests, and touching the drawing plays nothing (PINNED). Its alternative text ends in «está descansando» (PINNED). In the strip none is pressed.

After every `rest` and `come-home`, accepted or refused, the web reads `GET /api/carogotchis` again with `X-Refresh: auto`. The order is always that of the server.

### The strip

- **When.** Only with two or more Carogotchis **in total**, those that rest included (D-E05-27). With one at home and one resting it shows, with a single thumbnail. With only one, or none, Casa is exactly as before this story. 5.2 adds the egg that waits.
- **Where.** Inside `device-frame`, between the header and `pet-screen`.
- **What.** A list named `myPets` with those at home, and after it, outside the list, the button `allPets`, always in view.
- **Each one** is a button with `aria-pressed`, named as the alternative text of the drawing: «Musgo, adulto, está triste», «Huevo, calor 2 de 5». The drawing ×2 does not move (PINNED); under it, the name or «Huevo». Badge of 24 px: `badge-sad`, `badge-sick`, `badge-sleep` or `badge-egg`; none when it is well. The order never changes because of the state.
- **Choosing** takes away the message that was said and a «Reintentar» on offer, and announces no meter (PINNED).
- **With a command on its way**, neither the thumbnails nor «Todos» do anything, as the keys (PINNED). Offline both work.

### Layout

- **At 360×740 nothing scrolls** (`scrollHeight` 740) and the four meters and the five keys are whole, over the tab bar. Measured on 2026-12-29 before the build: without the strip `device-frame` takes 600 px and everything just fits.
- **So with the strip**, and only with it, `pet-screen` stops being square: its height is that of its scene plus its border, 200 px for a scene ×6 of 192 px. The scene keeps its scale. The strip is 96 px high with normal text. With them `device-frame` takes 596 px.
- At 320 px the strip scrolls inside, with «Todos» in view, and the page has no sideways scroll. The pressed one is in view on opening Casa.
- With text at 200 % names go to two lines and are not cut; the page may scroll down.
- Every button is at least 48×48 px; a thumbnail, at least 76×96 px.

### The sheet «Todos»

A `Sheet` titled `myPets`, opened by «Todos». It opens with the focus on «Cerrar», and gives it back to «Todos». Back and Esc close it.

- Two groups, each a list named by its heading: `atHome(count, max)` and `resting`. The second is not there when it is empty.
- Each row: the drawing ×2, still and hidden from a screen reader, its name or «Huevo», and one button. Those that rest have the badge «Z».
- **«A descansar»**, named `sendToRest(name)`, in each one at home. In an egg («A descansar: Huevo») and in a baby it is `aria-disabled`, takes the touch, says `onlyAdultsRest` and sends nothing. For the last one that is not an egg it looks ready, and the server refuses.
- **«A casa»**, named `bringHome(name)`, in each one that rests. It does not ask. It looks ready also with the house full, and the server refuses. It takes no touch in the first 400 ms of the sheet (D-E05-31).
- **What is said is read inside the sheet** (D-E05-45), in a live region of its own, and never as a message of the page. Those of the page wait while the sheet is open.

| What happened                               | What is read                                                 | Focus                                                   |
| ------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------- |
| It has gone to rest                         | `nowResting(name)`                                           | `bringHome(name)`                                       |
| It has come home                            | `nowAtHome(name)`                                            | `sendToRest(name)`                                      |
| `not_adult`, `resting`, `last_at_home`      | `onlyAdultsRest`, `isResting`, `oneHasToStay`                | The button that was touched, or «Cerrar» if it has gone |
| `not_resting`, `home_full`                  | `alreadyAtHome`, `homeFull`                                  | The same                                                |
| A reason that this web does not know        | «Ha cambiado. Mira otra vez»                                 | The same (ruling 7)                                     |
| `not_found`                                 | «Ha cambiado. Mira otra vez»                                 | «Cerrar»                                                |
| `daily_limit_reached`                       | «Por hoy ya está. Vuelve mañana»                             | The button that was touched                             |
| 10 s without an answer, a fault, `conflict` | `actionFailed` and `retry`, which sends the same `commandId` | `retry`                                                 |

`forbidden` and `unauthenticated` leave the screen as in the rest of Casa. While an answer is on its way its button is sunken and the others are disabled. The sheet stays open after everything.

### The question

`ConfirmDialog` with `restQuestion(name)`, `restWarning`, `confirmRest` and `no`. The focus is on «No», which is the main button. It takes the place of the sheet, as the question of Mochila does. «No», Esc and back go back to the sheet with the focus on `sendToRest(name)`. Until the answer comes, `confirmRest` is sunken, «No» is disabled and nothing closes it. Then the sheet is back with what the table says. Neither button takes a touch in its first 400 ms (ruling 13).

### Texts of the keys

`REFUSALS` of `changed-text.ts` gains `resting` for the seven actions: `isResting`.

## Tests to write

### Rules, `packages/rules/test/`

`rest.test.ts`: the examples of the design; both refusals and their order; `comeHome` of one at home and with `now` before `restedAt`; no input is changed. `properties.test.ts`: random states may rest; `advance` never passes `restedAt`; any split of the time gives the same; resting and coming home shifts everything by the time rested, with 0, 1 or 2 retirements in between. `care-actions.test.ts` and `item-effects.test.ts`: `resting` first, and `wrong_item` before it.

### API, `apps/api/test/collection/`

| File                      | What it has                                                                                                                 | E05-REQ        |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `schema.test.ts`          | The columns, both `CHECK`, the index, rows of before                                                                        | 01             |
| `rest.test.ts`            | 3800 in the four stats; the exact batch; the facts of time; the order of the refusals; receipts; the limit of the day       | 03, 04, 22     |
| `come-home.test.ts`       | 3680 an hour later; `not_resting`, `home_full` with eggs; receipts; the limit                                               | 02, 08, 09, 10 |
| `while-resting.test.ts`   | The seven actions, `hatch`, `evolve` and an item answer `resting` and save nothing; reads days later are the same; renaming | 05, 06, 79     |
| `visibility.test.ts`      | The table «Who is refused» for each route and role; both lists, their order and their limit of 200                          | 07, 12, 15     |
| `rest-races.test.ts`      | The table «Two commands at once»                                                                                            | 13, 14, 77     |
| `rest-retirement.test.ts` | Retiring and coming back with one that rests; its row and version; two retirements                                          | 11, 24         |

### Browser, `e2e/specs/collection.spec.ts`

The Family «Olivo Veintiuno», with the code `2121HMES21`, «Noa 21» and «Gil 21» and the PIN `4071`, all in `e2e/support/collection.ts`. The steps go in that file too.

| Test                                                                                                                                              | Tag        | E05-REQ    |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------- |
| **«mandar a descansar y traer a casa»**: from the strip to «Todos», the question, the row in «Descansando», «A casa», and the meters as they were | `@ci`      | 23, 08     |
| At 360×740 with the strip: no scroll, every meter and key whole over the bar, sizes of the strip                                                  | `@desktop` | 16         |
| With one Carogotchi, neither strip nor «Todos», and `pet-screen` square                                                                           | `@desktop` | 16         |
| 320 px and text at 200 %: the strip scrolls inside, «Todos» in view, nothing cut, no sideways scroll; the rows of the sheet                       | `@desktop` | 16, 18     |
| The whole journey with the keyboard, and the focus of the table above                                                                             | `@desktop` | 18, 19, 20 |
| Forced colours: the pressed thumbnail and the badges are told apart                                                                               | `@desktop` | 16         |
| Choosing changes Casa, survives Mochila and «Yo», and goes back to the first after a reload                                                       | –          | 17         |
| «Usar» in Mochila is with the chosen one                                                                                                          | –          | 17         |
| Names, badges and order of the strip for well, sad, sick, asleep and egg                                                                          | –          | 16         |
| «A descansar» of an egg and of a baby: disabled, says why, sends nothing                                                                          | –          | 78         |
| «No», Esc and back from the question and from the sheet                                                                                           | –          | 19         |
| The five reasons, inside the sheet; `last_at_home` and `home_full` from the real server                                                           | –          | 20         |
| The one on the screen, sent to rest from another device                                                                                           | –          | 20         |
| Slow, failed and «Reintentar» with the same `commandId`; offline                                                                                  | –          | 20         |
| Two quick touches where «Todos» opens send nothing                                                                                                | –          | 18         |
| Two quick touches on «A descansar» of a row send nothing; the keyboard is not held                                                                | –          | 19         |

One `@ci` and no other: `pnpm e2e:ci` goes from 63 to 64.

### Seeds

- API: `seedInOrder(memberId, [seedAdult, seedBaby, seedCarogotchi])` gives them a known order. `seedResting(memberId, restedAt)` has its state saved up to `restedAt`. For one that went to rest in the past, move `TestClock` forward rather than seeding a date before its other instants.
- Browser: `givePets(name, [first, …])`, in the order of arrival. `resting: true` needs `stage: 'adult'`, and `minutesAlone` is then how long it has rested. `givePet` still gives one.

## What changes of earlier stories

| Test                                                                                                            | Who         | Why                                                                         |
| --------------------------------------------------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------- |
| `adoption/list-and-adopt.test.ts`, `commands.unit.test.ts`, `resources.unit.test.ts`, `carogotchi.unit.test.ts` | Done        | `homeMax`, the two columns and `resting` in exact answers                   |
| `metrics.unit.test.ts`, the index of the Carogotchis                                                            | Done        | SQLite now picks `carogotchis_member_home`, which also starts by the Member |
| `growth-names/list.test.ts`, the limit                                                                          | Tests       | From 50 to 200                                                              |
| `families/unimplemented-routes.test.ts`                                                                         | Tests       | `PENDING` is empty again                                                    |
| `policy.unit.test.ts`                                                                                           | API + rules | The two actions, and one that rests for each role                           |

No browser test of an earlier story changes: with one Carogotchi there is no strip. One that breaks is a fault of the web track.

## Ruled when the tracks met

The orchestrator ruled on what the tracks had left open or had read in two ways. Code and tests agree with it.

1. `listCarogotchisOf` keeps its limit of 50 (E02-REQ-75). Only the two routes with a list go up to 200.
2. Bringing a Carogotchi home never changes which one is on the screen: Casa stays on the one that it shows, chosen or not. Decidido por el orquestador; pendiente de revisión del responsable de producto.
3. The one on the screen that another device sends to rest stays there, shown as resting, whether it was chosen or not. One sent to rest from this device gives way to the first one at home. Decidido por el orquestador; pendiente de revisión del responsable de producto.
4. While «A casa» or «A descansar» waits for its answer the sheet cannot be closed: «Cerrar», Esc and back do nothing until it gives up at 10 s. Then «No ha podido ser» and «Reintentar», with the same `commandId`. Decidido por el orquestador; pendiente de revisión del responsable de producto.
5. Without a connection the buttons of the rows of «Todos» are disabled, as every action. The strip and opening «Todos» still work. Decidido por el orquestador; pendiente de revisión del responsable de producto.
6. `rest` with a clock behind the saved state sets `restedAt = now`, and no other instant goes back.
7. A reason that this web does not know says «Ha cambiado. Mira otra vez», reads the list again and leaves the focus as the other refusals do. Decidido por el orquestador; pendiente de revisión del responsable de producto.
8. With text at 200 % a thumbnail may be wider than what the strip shows. Nothing is cut for good, since the strip scrolls to both of its sides, and «Todos» stays within reach. Decidido por el orquestador; pendiente de revisión del responsable de producto.
9. Any message that Casa was saying when «Todos» opens waits behind it and is said when it closes (D-E04-36), plain results such as «Ha comido» included. Decidido por el orquestador; pendiente de revisión del responsable de producto.
10. What is said inside «Todos» hides neither the row that it is about nor the heading of a group: the list scrolls, and the message and «Reintentar» are whole. Decidido por el orquestador; pendiente de revisión del responsable de producto.
11. Casa is the first step of the history. Back closes the question, then the sheet, and never leaves the app before that. Each has an entry of its own, added by the touch that opens it: Chrome skips on the way back an entry that a page adds without a touch.
12. One that rests keeps its pose and its weather, and nothing moves, not even what was playing. A growth or a birth refused with `resting` says «Está descansando». Decidido por el orquestador; pendiente de revisión del responsable de producto.
13. The buttons of the question take no touch for 400 ms after it opens, and look as always: its «A descansar» comes up under the finger that touched the one of the row. The keyboard, Esc and back are not held, so neither button has `aria-disabled` meanwhile, and a test that touches them waits first (`askToRest`). It is the only question of E05 (D-E05-69). Decidido por el orquestador; pendiente de revisión del responsable de producto.
14. For ruling 10, a heading is hidden also when the upper edge of the list cuts it. The list scrolls the least that leaves the row whole and each heading whole or out of sight; under the last row it may keep some room for that until the message goes (`showOverMessage`, `cutHeadings`) (D-E05-70). Decidido por el orquestador; pendiente de revisión del responsable de producto.

Of 10, at 320×480 with text at 200 % the title, one row, the message and «Reintentar» do not fit in the 80 % of the window that a `sheet` may take. There the message and its button are whole, the sheet scrolls and the row can be brought into view.

In 5.1 the «Z» badge said both that one sleeps at home and that one rests. Since 5.2 one that rests has another, the deckchair (D-E05-48): read «Z» above as that one wherever it is about resting. The product owner has also decided that text at 200 % is no longer asked of new work (D-E05-47): see [CONTRACTS-5.2.md](./CONTRACTS-5.2.md).

## Not testable here

- The `ALTER TABLE` with a check between columns on a deployed D1: the first deploy to `preview`.
- Two batches at the same instant on a deployed D1.
- That the back of a real phone follows ruling 11: Playwright moves through the history without what makes Chrome skip an entry.
- What a real screen reader says of the sheet and of the question.
- That three at home is the right number for a child: people, in the first weeks.
