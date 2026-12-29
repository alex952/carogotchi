# Contracts for the three tracks – story 4.2

What the tracks of story 4.2 share: «Cada Miembro usa sus Objetos con sus Carogotchis», E04-REQ-30 to 57 and 61. The design is `arch-epic-objetos-y-mochila.md` (AD-60 to AD-65), the shapes are in its `contract.yaml`, the texts in `EXPERIENCE.md` and the look in `DESIGN.md`. The decisions D-E04-26 to D-E04-39 of the epic hold here. [CONTRACTS-4.1.md](./CONTRACTS-4.1.md) still holds, «Ruled when the tracks met» included, except for «What changes of story 4.1». The test track does not read `apps/*/src` or `packages/rules/src` beyond what this file names.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree. The product owner has yet to review it.

There is no migration and no new route. «Regalar» is of E06.

## Ruled when the tracks met

Each of these is «Decidido por el orquestador; pendiente de revisión del responsable de producto».

- **«No» in the question works from the start.** A double touch on «Usar» that lands on it closes the question and spends nothing. Only «Usar» and the options of the care sheet wait 400 ms.
- **A reason that is said again** counts as said again when its text arrives again, in the same element or in a new one.
- **A use from the session of another Member** takes the old screen away, and if nobody can tell whose session it is, «Reintentar» shows, as when adopting.
- **When the session ends**, `Entry` forgets the Carogotchis. After the PIN, «Usar» in Mochila reads them first, and Casa opens with its first read.
- **A `ConfirmDialog` that the browser closes by itself**, with nothing waiting for an answer, is a «No». This holds for every dialog of the game.
- **«Reintentar» in Mochila** stays when a tile is touched, until another use is sent, as in Casa.
- **«No ha podido ser»** is not there while a sheet is open, «Cambiar nombre» included, and comes back when it closes. Its «Reintentar» stays.
- **«Usar» in a sheet opened during a «Reintentar»** is disabled until the answer, which does not close that sheet.
- **«Usar» without any Carogotchi known**: if that read answers `unauthenticated`, the PIN; if it answers `forbidden` or is of another Member, whoever has the session.
- **After «Reintentar» in Mochila** the focus goes to the tile of the item. Without it, to the first tile left, or to «Ir a Casa». Never to a message.
- **`not_found` in a use**: «Ha cambiado. Mira otra vez», without «Reintentar», and the Carogotchis are read again.
- **`keepBackpack`** of `Entry` looks at the Member of the answer, and not at the one who asked.

## Fixed after QA and review

Each of these is «Decidido por el orquestador; pendiente de revisión del responsable de producto» (D-E04-40 to D-E04-47 of the epic). Their tests are in `e2e/specs/use-items-defects.spec.ts`.

- **«Reintentar» is whole over the tab bar** after a failed care or use; where the message and the button do not both fit, it is the button.
- **The tab bar takes no tap for 400 ms** after a choice in the care sheet, a closed confirmation, or «Cambiar nombre» of Casa closing on a saved or a refused name. The keyboard is never held and «Cerrar» is not a choice.
- **A win answered after the give-up of 10 s**, with Casa open, puts the dot on at once, and «Reintentar» tells it once.
- **A late answer of the Member before** does not change the dot of the one who is here.
- **A sheet gives the focus back to what was activated**, also in WebKit: `Sheet` takes it as `opener`.
- **After «Reintentar» of a care** the focus goes to the key that sent it.
- **Only «¿Usar …?»** scrolls its focused «No» into view. The other questions open at their start.
- **A sheet opened as the one before it closes** stays open.

The WebKit test runs only where WebKit is installed: CI installs Chromium alone.

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track           | Files                                                                                                                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **API + rules** | `packages/rules/src/**` and `apps/api/src/**`, each with its `*.unit.test.ts`                                                                                                                                                                                            |
| **Web**         | `apps/web/src/**`                                                                                                                                                                                                                                                        |
| **Tests**       | `packages/rules/test/**`, `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                                                                                                                           |
| **Nobody**      | `packages/contracts/**`, `packages/content/**`, `apps/api/migrations/**`, `apps/web/art/**`, `apps/web/public/**`, `docs/art/**`, `apps/api/vitest.config.ts`, every `package.json`, `pnpm-lock.yaml`, `.github/**` and `_bmad-output/**`: a change to them is escalated |

## What this commit has

| Complete: it only changes by escalation                                                                          | Without logic: it throws `not implemented`                                               |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `itemId` in `careRequestSchema`, `no_item`, `itemActionSchema`, the payloads of `item.used` and `care.performed` | `applyCare` with `ctx.item` (`packages/rules/src/care.ts`)                               |
| The types `ItemUse`, `CareResult` with `wrong_item`, and `ItemQuantityAtLeast`                                   | The guard in `d1-store.ts`                                                               |
| `takeCare` turns `wrong_item` into `validation_failed`                                                           | `spend`, `quantityOf` (`features/items/items.ts`); `takeCare` with `itemId`: a 500 today |
| `ConfirmDialog` with `main` and `busy` (its 400 ms are of the web track); `useSettled(ms)` and `DOUBLE_TOUCH_MS` | `actionOf`, `heldOf`, `questionOf` (`features/backpack/items.ts`)                        |
| The new props of `HomeScreen` and `BackpackScreen`, already given by `Entry`; nobody reads them yet              | `CareSheet` (`features/home/care-sheet.tsx`)                                             |
| `LABELS`, `takeCareWith` (`support/items.ts`), `guards.itemQuantityAtLeast` (`support/seams.ts`)                 |                                                                                          |

## Contracts

**Request.** `{ commandId, action, itemId? }`, strict. `itemId` matches `^[a-z][a-z0-9-]{0,31}$`. `null`, an empty text or another shape is 422 `validation_failed` with `fields: ["itemId"]`; `quantity`, `effect` or any other key is `validation_failed` too.

**Response.** `careResponseSchema` does not change. `granted` is only what was won: what was spent is not in it. The quantity that is left is not sent (D-E04-33): the web reads `GET /api/items` again.

**Refusals**, in this order. None spends, gives, leaves a fact or a receipt, or counts for the limit.

| Order | When                                                                                                            | Answer                                                                                    |
| ----- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 1     | The body has another shape. As in every route, before looking at the session                                    | 422 `validation_failed`                                                                   |
| 2     | No session; temporary PIN or the Carogotchi of another; none, or of somebody retired                            | 401 `unauthenticated`; 403 `forbidden`; 404 `not_found`                                   |
| 3     | The `commandId` was already used: with the same body, or with another `itemId`, or with and without it          | 200, the answer saved; 422 `validation_failed` with `fields: ["commandId"]`               |
| 4     | The item does not exist, is retired or is not for that action; any item with `warm`, `clean`, `sleep` or `wake` | 422 `validation_failed` with `fields: ["itemId"]`                                         |
| 5     | None left, also if only another Member has it                                                                   | 409 `state_changed`, `reason: "no_item"`                                                  |
| 6     | A reason of the game                                                                                            | 409 `state_changed` with `egg`, `asleep`, `sick`, `not_sick`, `not_needed` or `too_tired` |
| 7     | 400 commands today                                                                                              | 409 `daily_limit_reached`                                                                 |
| 8     | Three attempts that collide                                                                                     | 409 `conflict`                                                                            |

So an item that does not exist, on the Carogotchi of another, is `forbidden`; a `baya` with `feed` on an egg is `no_item` without any and `egg` with one; a `baya` with `warm` on that egg is `validation_failed`.

**Facts.** `item.used` has `{ itemId, action }` and `care.performed` gains `itemId`, absent without an item and never `null`. The columns of `item.used` are those of `item.granted`: the Member and their Family as actor and owner, the Carogotchi, no `origin`, `occurred_at` = `max(now, last_updated_at)`, `recorded_at` = `now`.

## Rules

```ts
type ItemUse =
  | { kind: 'food'; effect: { food: number; happiness?: number } }
  | { kind: 'toy'; effect: { happiness: number; energyCost: number } }
  | { kind: 'medicine'; effect: { healFloor: number } };

applyCare(state, action, { by: 'owner', now, item? }, species, care)
  // { ok: true, state, transitions } | { ok: false, reason: CareRefusal | 'wrong_item' }
```

- `wrong_item` goes **before every other reason**: `food` is only for `feed`, `toy` for `play` and `medicine` for `heal`. After it, the reasons and their order are those of E02.
- **The availability is that of the basic care**, whatever the item (D-E04-09). `availableActions` does not change.
- The effect **replaces** the basic one, never adds to it. All of it stops at 7200. What is not in the table does not change.
- Without `ctx.item`, or with it `undefined`, every result is that of E02. The state received is not changed.
- `applyCare` does not check the figures of the item: the content has.

| Item       | Goes with | Effect                             | Instead of                   |
| ---------- | --------- | ---------------------------------- | ---------------------------- |
| `baya`     | `feed`    | Food +4320                         | Food +2880                   |
| `galleta`  | `feed`    | Food +2880, happiness +1440        | The same                     |
| `sopa`     | `feed`    | Food +7200                         | The same                     |
| `pelota`   | `play`    | Happiness +4320, energy −720       | Happiness +2880, energy −720 |
| `peonza`   | `play`    | Happiness +2880, energy as it was  | The same                     |
| `cometa`   | `play`    | Happiness +7200, energy −720       | The same                     |
| `tirita`   | `heal`    | The four stats up to 4320 at least | Up to 2880 at least          |
| `jarabe`   | `heal`    | Up to 5760 at least                | The same                     |
| `infusion` | `heal`    | Up to 7200                         | The same                     |

| Case                                           | Result                                                                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| A medicine when it is not sick, sad included   | `not_sick`                                                                                                   |
| A medicine when it is sick                     | `well`, `carogotchi.recovered`; a stat over the floor stays as it was; if it was asleep, it goes on sleeping |
| Food or a toy when it is asleep                | `asleep`                                                                                                     |
| Food when it is sick                           | Accepted, as in E02: the stats go up and it is still sick                                                    |
| A toy when it is sick                          | `sick`                                                                                                       |
| Food with the meter of Comida at 5 (over 5760) | `not_needed`, also a `galleta` with Alegría low                                                              |
| A toy with energy of 2160 or less              | `too_tired`, also the `peonza`, which costs nothing                                                          |
| Any on an egg                                  | `egg`                                                                                                        |

The numeric examples 1 to 10 of «Ejemplos numéricos» of the design are tests. The wellbeing after `feed` and `play` is settled once, with all the stats already raised: a `galleta` that takes both food and happiness out of low leaves it `well`.

## API

### `spend`, `quantityOf` and the guard

```ts
spend(memberId, itemId): { guard: Guard; statement: Statement }
quantityOf(store, memberId, itemId): Promise<number>     // 0 without a stack
// guard: { name: 'itemQuantityAtLeast', memberId, itemId, min: 1 }
```

```sql
-- statement
UPDATE item_stacks SET quantity = quantity - 1, version = version + 1 WHERE member_id = ? AND item_id = ?
-- the guard, inside `holds`
item_stacks WHERE member_id = ? AND item_id = ? AND quantity >= ?
```

- Without a row the guard does not hold, also with `min` 0 (PINNED).
- **A stack that runs out stays with 0** and is not deleted; `version` goes on. `GET /api/items` already leaves it out, and a later win adds to that row.
- `spend` is the only code that takes units away, and does not know about cares: E06 puts it in its own batch.
- A guard that fails is a `RetryableStoreError`, as all of them. The new attempt reads the stack again and answers `no_item` if there are none: the guard itself never reaches the caller.

### `takeCare` with an item

1. Read the Carogotchi of the version that was authorised, and advance it.
2. Find the item in the content, not retired. Judge with `applyCare` and `ctx.item`. `wrong_item` or no such item: `validation_failed`.
3. `quantityOf`: with 0, `no_item`, **before** telling the reason of the rule.
4. The reason of the rule, if there is one.
5. `dueItemGrants`, the limit and the batch, as in 4.1.

How the code gets that order of answers is up to the track. At most two reads more than in E02: the stack, only with `itemId`, and the keys of the grants.

### The batch, in order

| Part       | With `itemId`                                                                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Guards     | `memberActive` of the owner, `versionIs` of the Carogotchi, `itemQuantityAtLeast`, `usageBelow`                                                                    |
| Statements | The Carogotchi; **the spend**; for each grant, its row of `grants` and its stack; the use of the day; the receipt                                                  |
| Facts      | The pending transitions; `care.performed` with `itemId`; the transitions of the action; **`item.used`**; `item.granted` of `care_day` and of `play_day` (D-E04-38) |

Without `itemId` the batch is that of 4.1, word for word. A care with an item is **one** command of the day, and it is the care of the day and the play of the day: it can win, also the same item that it spends. With one `baya` that wins a `baya`: quantity 1 and `version` +2. With none it is `no_item`, even if it would win one: the unit has to be there before.

### Two commands at once

| Between the read and the batch                                                       | Expected                                                                   |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| The last unit is spent, on the same or on another Carogotchi                         | `no_item`, also if that care filled the meter. One `item.used`, quantity 0 |
| One of two or more units is spent on another Carogotchi                              | Both are applied: quantity −2                                              |
| Another command wins the same item                                                   | Both are applied, in any order: with 1, it ends with 1                     |
| Another care fills the meter, and there are units left                               | `not_needed`, and the item is kept                                         |
| Another care wins the item of the day                                                | 200 with `granted` empty, one unit spent                                   |
| The same `commandId`, also at once                                                   | The answer saved. One unit, one `item.used`, one use of the day            |
| The owner is retired                                                                 | `unauthenticated`; the stack, the Carogotchi and the facts as they were    |
| The use of the day goes from 399 to 400                                              | `daily_limit_reached` and nothing spent                                    |
| The stack is empty in the batch of each of three attempts, and is there in each read | `conflict` and nothing saved                                               |

The replay answers the same body also when none is left, on another day and after the item has been retired from the content.

## Web

### Helpers

`features/backpack/items.ts`: `actionOf(item)` by its `kind`; `heldOf(list, action?)`, the items of a list that this web knows, in the order of the list, which Mochila uses too in place of its own; `questionOf(item, name)`. No item is named in code (E04-REQ-04).

`changedText` gives `no_item` as «Ya no te queda», whatever the action.

### What Casa knows of the backpack (D-E04-32)

- It reads the list when it opens, also with an egg or with nothing, and when the person or the connection comes back. Always with `X-Refresh: auto`: the read of the Carogotchis, beside it, already keeps the session alive. Not each 60 s.
- It reads it again after any answer **or failure** of a care with an item, and after any answer that has won something.
- A read that fails, `unauthenticated` and `forbidden` included, or that is of another Member, changes nothing and says nothing: the read of the Carogotchis is what says that the session is over.
- `items` is the list that `Entry` keeps, so one read by Mochila counts. An old one also counts as read (PINNED): the server decides.

### Which keys open a sheet

| Key                                 | Its action is `ok` and there is some item for it | Otherwise                                                  |
| ----------------------------------- | ------------------------------------------------ | ---------------------------------------------------------- |
| «Comer», «Jugar» and «Curar»        | The sheet opens. Nothing is sent                 | As before: the basic care, or the reason if it is not `ok` |
| «Baño», «Dormir», «Arriba», «Calor» | Never                                            | As before                                                  |

«Otherwise» includes no list yet, a first read that failed and a list with only items that this web does not know. While a command is on its way no key does anything, and no sheet opens.

### The care sheet

`CareSheet`, a `Sheet` titled «¿Qué le das?», «¿Con qué jugáis?» or «¿Con qué lo curas?».

- **Options**, one under another, `button-secondary`, 64 px high at least and as wide as the sheet. First **the free one**, always: `tab-home` ×2 and «Comida de casa», «Jugar sin nada» or «Cuidados de casa». Then each item in the order of the list: its drawing ×2, its name and `quantity-badge` on the right. The effect is not said.
- **Names:** the free one as it is read; an item, `itemTile`, «Baya, tienes 3», with the rest hidden from a screen reader.
- **One touch chooses, sends and closes.** There is no question. The free one sends no `itemId`. The answer, the animation, the messages and «Reintentar» are those of the key, which stays sunken until the answer.
- **A double touch spends nothing** (D-E04-34): for `DOUBLE_TOUCH_MS`, 400 ms from when it opens, no option takes a touch or a key, the free one included. They have `aria-disabled="true"` meanwhile and **look as always**. «Cerrar» works from the start.
- **While it is open** (D-E04-37): the quantities follow the list; an item without units goes away; without any, the free option stays and the sheet does not close. If on choosing the action is not `ok` any more, it closes, says the reason and sends nothing.
- **Opening it** takes away the result that was said, as a touch on a key does. A «Reintentar» stays, until something is chosen. The time of a win does not pass while it is open, and no message is seen or heard behind it.
- **Closing:** «Cerrar», Esc and back close it without sending anything. Back does not leave Casa.
- **Focus:** opens on the free option. On closing in any way it goes to the key.
- **Offline** the options are disabled, and look so; «Cerrar» works.

### «Usar» in the sheet of an item

- `button-primary`, as wide as the sheet, under what the item is for and always in sight: only what is over it scrolls. It takes the focus when the sheet opens (4.1 had it on «Cerrar»). The order is «Cerrar», «Usar». Its look does not tell whether it can be used now.
- **With whom** (D-E04-35): with `pets.carogotchis[0]`, the one that Casa shows. It is always one of the Member. Mochila reads the Carogotchis when it opens and when the person comes back, with `X-Refresh: auto`, by the rule of `keepNewest`, and gives them to `onPets`. A read that fails says nothing.
- **Nothing known yet** (Mochila opened after writing the PIN, before any read): touching «Usar» reads them, with «Usar» sunken; if it fails, «No ha podido ser» in the sheet, and «Usar» can be touched again (PINNED).

| With, in this order      | «Usar» does                                                                            |
| ------------------------ | -------------------------------------------------------------------------------------- |
| No Carogotchi, or an egg | «Todavía no puede usarlo»                                                              |
| The action is not `ok`   | The reason of the key: `refusalText`, or «Ha cambiado. Mira otra vez» if there is none |
| The action is `ok`       | The question                                                                           |

So asleep: food and toys say «Está dormido», and a medicine asks if it is sick or says «Está sano». The first two rows send nothing and the sheet stays open. **The reason is read inside the sheet** (D-E04-36), over «Usar», in a live region of its own that is there from the start, and stays until «Usar» is touched again or the sheet closes. Said twice, it is announced twice.

### The question

`ConfirmDialog` with `questionOf`, «¿Usar la baya con Musgo?», `yes` «Usar», `no` «No» and `main="yes"`. No other dialog of the game changes.

- It takes the place of the sheet, which hides (`hidden`) and keeps what it had. The focus is on «No».
- «Usar» takes no touch for its first `DOUBLE_TOUCH_MS`, as the options of the care sheet do, and looks as always.
- «No», Esc and back return to the sheet, with the focus on «Usar».
- **While it waits** (D-E04-29): «Usar» sunken, «No» disabled; Esc, back and the browser that closes it by force do not close it (`onHold`). A second touch sends nothing.
- If the item runs out or the action stops being `ok` in a read meanwhile, nothing changes: the server decides.

### What comes of a use

From Mochila, any answer or failure closes the dialog and the sheet, stays in Mochila (UXQ-73) and is said there, once the dialog has been closed for 100 ms, as in `RenameSheet`. After each one the list and the Carogotchis are read again.

| What comes                                         | In Casa, from the care sheet                                                                                  | In Mochila                                                                                                      |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 200                                                | The animation of the action. «¡Ya está bien!» with «Curar». With less motion, also «Ha comido» or «Ha jugado» | «Ha comido», «Ha jugado» or «¡Ya está bien!», with «✓», always. No animation, neither then nor on going to Casa |
| `no_item`                                          | «Ya no te queda»                                                                                              | The same                                                                                                        |
| Another `state_changed`, or `not_found`            | `changedText`                                                                                                 | The same                                                                                                        |
| `validation_failed` (D-E04-39)                     | «Ha cambiado. Mira otra vez», without «Reintentar»                                                            | The same                                                                                                        |
| `daily_limit_reached`                              | «Por hoy ya está. Vuelve mañana»                                                                              | The same                                                                                                        |
| No answer in 10 s, network, `conflict`, `internal` | «No ha podido ser» and «Reintentar»                                                                           | The same. During the new attempt, «Un momento…»                                                                 |
| `unauthenticated`; `forbidden`                     | As today: the PIN; whoever has the session now                                                                | The same                                                                                                        |

- «Reintentar» sends the same `commandId`, `action` and `itemId`: it never spends two.
- Offline: «Usar» disabled in the sheet and in the dialog, «No» and «Cerrar» work. Nothing is queued.
- `rate_limited` is said as today, by `FailureToast`.

### Messages

- **Casa:** the queue of 4.1 as it is. A use says what its key says, through `say`, and then come the wins.
- **Mochila** has a queue of its own, with the same functions: the result first, then «¡Has ganado …!» for each one, 3 s each. A result with nothing behind stays until a tile, «Usar» or «Reintentar» is touched, or on leaving. The time does not pass while a sheet or the dialog is open.
- A win from Mochila calls `onWon`: `Entry` turns no dot on while Mochila is open and asks for the list again.
- The messages of Mochila go in a `Notice` under the list, over the bar, and cover no tile. That of the first read stays where it is.
- An answer that comes when nobody waits for it follows the rule of 4.1 (D-E04-27).

### Focus

| After                             | It goes to                                                                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Any choice or close in Casa       | The key                                                                                                                        |
| Closing the sheet of an item      | Its tile                                                                                                                       |
| «No», Esc or back in the question | «Usar» of the sheet                                                                                                            |
| Any result in Mochila             | The tile of the item. If it runs out, when the list says so: the next tile, or the one before, or «Ir a Casa» (`useKeptFocus`) |

No message moves the focus.

### Layout and motion

- At 320 px and with text at 200 %: the options, «Usar» and the question fit without sideways scroll; no word is cut or broken; the options grow with the text; each control is 48 px or more on both sides, and the options and the keys 64 px high. The sheet is 80 % of the window at most and scrolls inside, with its title and «Cerrar» always in sight, and «Usar» too in that of an item, also at 740×360. In a window that is too low the whole sheet scrolls, as in 4.1.
- With 9 items in the list, no care sheet has more than 4 options.
- The care sheet comes up as `Sheet` does. With less motion, by either way, it opens at once.
- With forced colours, «Usar» and «No» are still told apart by their words, and what is disabled by its dashed border.

### For the web track

- `Button` needs a way to take no touch and look as always (for the 400 ms). The CSS of `[aria-disabled="true"]` is in two rules of `styles.css`; take care not to raise their specificity over those of `button-pressed` and `button-primary`.
- The results («Ha comido»…) are in `home-screen.tsx`: one source for both screens.
- `BackpackScreen` starts from `pets` as Casa does from `known`: `Entry` keeps them in a ref, and a new one does not paint it again.

## Texts

All are in `LABELS` in this commit: `careSheets`, `freeCare`, `use`, `useQuestion`, `cannotUseYet` and `noneLeft`; the rest are of earlier stories (`itemTile`, `no`, `close`, `results`, `healed`, `hasChanged`, `dailyLimit`, `actionFailed`, `retry`, `loading`).

## What changes of story 4.1

| Test                                                                                      | Who   | Why                                                                                                               |
| ----------------------------------------------------------------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------- |
| `items/refusals-and-receipts.test.ts`, the case «the item to win» of «a care that sends…» | Done  | `itemId` is now part of the request: it spends, and does not win. `quantity`, `effect` and `granted` stay refused |
| `carogotchi.unit.test.ts`, the payloads                                                   | Done  | `item.used`                                                                                                       |
| `backpack.spec.ts`, «gana un Objeto y lo ve en la Mochila» (`@ci`)                        | Tests | It becomes that of E04-REQ-55                                                                                     |
| `backpack.spec.ts`, «Casa does not read it; entering renews the session…»                 | Tests | Casa reads it, always with `X-Refresh: auto`. Entering Mochila still renews                                       |
| `backpack.spec.ts`, «what each of the nine is for, how many there are, and no «Usar»»     | Tests | Two buttons, «Cerrar» and «Usar». Still nothing about «Regalar»                                                   |
| `backpack.spec.ts`, «opens with the focus on «Cerrar»…»                                   | Tests | On «Usar»                                                                                                         |
| Browser tests that count the requests of Casa, or that cut `/api/**`                      | Tests | There is one more read when Casa opens and when the person comes back                                             |
| Browser tests that touch «Comer», «Jugar» or «Curar» with an item for it                  | Tests | The sheet opens. `givePet` leaves no stack, so only those that win, adopt through the screens or call `giveItems` |

## Tests to write

`items/` is `apps/api/test/items/`. Names of files are fixed.

| E04-REQ        | File                                                                                                                                                                                                            |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 32 to 36, 53   | `packages/rules/test/item-effects.test.ts`: examples 1 to 10, the nine items from the content, the table of cases, and that without an item nothing changes                                                     |
| 30, 31, 38, 42 | `items/use-refusals.test.ts`: each row of «Refusals» and that a row goes before the next ones; a retired item by replacing `@caromagotchi/content/data`, in a file of its own, `items/use-retired-item.test.ts` |
| 32 to 37, 41   | `items/use.test.ts`: the effect of each item as saved and as answered; quantity, `version`, facts and their columns; each refusal leaves everything as it was; one use of the day                               |
| 39, 40         | `items/spend.test.ts`: the guard and the statement, on their own and in another batch; 0 is kept; the order of the batch of a use                                                                               |
| 42, 43, 54     | `items/use-races.test.ts`: each row of «Two commands at once», with `support/store-hooks.ts`                                                                                                                    |
| 44 to 52, 61   | `e2e/specs/use-items.spec.ts`, with its steps in `e2e/support/use-items.ts`                                                                                                                                     |
| 55, 56         | `e2e/specs/backpack.spec.ts`, both `@ci`                                                                                                                                                                        |
| 57             | A person, on `preview`                                                                                                                                                                                          |

`only-by-playing.test.ts` needs no change: its walk leaves the care out.

**`use-items.spec.ts`** has the Family «Olivo Veinte», with the code `2020SPND20`, the Members «Noa 20» and «Gil 20» and the PIN `4071`, created and removed in each test. Nothing in it has `@ci`. No name of an item is written: they are read from `items.json`. Besides the tables of «Web»: the double touch on a key and on «Usar», with the clock stopped (an option is ready after 400 ms of the page); one read of the list in flight or failed; the list that changes with the sheet open; a use that wins, in both screens; «Reintentar» after a lost answer, with one unit spent in `item_stacks`; Mochila opened after the PIN without having seen Casa; the profile that changes; the keyboard; 320 px and text at 200 %, 740×360; less motion by both ways.

**The two `@ci`:**

1. E04-REQ-55, «gana un Objeto, lo usa y ve su efecto», in the place of that of 4.1, whose checks it keeps (the message, the dot, the tile in Mochila). A baby with `canWin`, happiness 2000, energy 7200 and no stacks. The first «Jugar» acts at once and always wins a toy; happiness goes to 4 segments. **Wait for the list that Casa reads after the win**, or the second touch acts without a sheet. The second «Jugar» opens «¿Con qué jugáis?», with «Jugar sin nada» first; the toy leaves Alegría at 5, and `item_stacks` has one unit less.
2. E04-REQ-56, «el cuidado con un Objeto de otro Miembro o sin unidades se rechaza por la API»: with an item that only «Gil 19» has, `no_item`; without any unit, `no_item`; on the Carogotchi of «Gil 19», `forbidden`; and nothing has changed in either stack.

The subset goes from 57 to **58** on `mobile`, and `pnpm e2e:ci` from 62 to **63** with the desktop ones. The limit of `README.md` is 60.

## Where the documents and the code disagree (PINNED)

| What                                                                                          | Which holds                                                                                                                |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| The design had the facts of a use in two orders                                               | `item.used` after those of E02 (D-E04-38). The design is corrected                                                         |
| `EXPERIENCE.md` paints a `toast` over an open sheet                                           | The reasons of «Usar» are inside the sheet, and any other message waits (D-E04-36): what is behind a modal dialog is inert |
| `EXPERIENCE.md` closes the sheet or the dialog on a failure; `RenameSheet` keeps its own open | `EXPERIENCE.md`: «Reintentar» is on the page                                                                               |
| The epic puts all the browser tests in `backpack.spec.ts`, which already has 1800 lines       | The two `@ci` there and the rest in `use-items.spec.ts`. The epic is corrected                                             |
| The design judges the stock before the rule, and the kind of the item is a reason of the rule | The order of the answers, in «Refusals»                                                                                    |
| The design reads the Carogotchis only in Casa                                                 | Mochila reads them too (D-E04-35): it can open without Casa having been seen                                               |

## Not testable here

- E04-REQ-57: on a real phone, that an item is won, used and its effect seen.
- What a real screen reader says when a sheet closes and a message comes.
- Two batches at the same instant on a deployed D1, and the rows and CPU of AD-65.
