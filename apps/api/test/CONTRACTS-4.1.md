# Contracts for the three tracks – story 4.1

What the tracks of story 4.1 share: «Cada Miembro gana Objetos al cuidar y los guarda en su Mochila», E04-REQ-01 to 29 and 58 to 60. The design is `arch-epic-objetos-y-mochila.md` (AD-60 to AD-65), the shapes are in its `contract.yaml`, the texts in `EXPERIENCE.md` and the drawings in `DESIGN.md`, «Objetos y Mochila (E04)». The decisions D-E04-11 to D-E04-26 of the epic hold here. [CONTRACTS-2.2.md](./CONTRACTS-2.2.md) to [CONTRACTS-2.6.md](./CONTRACTS-2.6.md) and [CONTRACTS-3.1.md](./CONTRACTS-3.1.md) to [CONTRACTS-3.4.md](./CONTRACTS-3.4.md) still hold except for «What changes of earlier stories». The test track does not read `apps/*/src`, `packages/rules/src` or `apps/web/scripts` beyond what this file names.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree. It was decided during the build and the product owner has yet to review it.

Nothing can be used yet: `itemId` in a care, `no_item`, `item.used`, `itemQuantityAtLeast`, `spend`, «Usar» and the care sheets of Casa are of story 4.2.

## Ruled when the tracks met

Each of these is «Decidido por el orquestador; pendiente de revisión del responsable de producto».

- **Whose list it is.** `GET /api/items` carries `memberId` (D-E04-26). The web drops a list of another Member, and has no fallback for an answer without it, which is a fault.
- **An item that this web does not know** is not shown. The «?» of `UNKNOWN_ITEM` is for an item of the content without a drawing. A list with only unknown items shows `emptyBackpack`.
- **A win answered while Mochila is open** does not turn the dot on: Mochila reads its list again, with `X-Refresh: auto`. For that, leaving Casa no longer cancels the request of a care or of a growth; its answer moves nothing and is not told. In any other screen that answer turns the dot on, as the rule of the dot says.
- **A tab left open on the session of another Member** offers «Reintentar» in Mochila, as in Casa.
- **The 3 s of a win** do not pass while «Cambiar nombre» is open: they start when the message can be seen.
- **Signing out and in again as the same Member** keeps the dot. It goes off when another Member enters.
- **The name of the tab with news** is exactly «Mochila, hay cosas nuevas», without a space before the comma.
- **`UNKNOWN_ITEM`** is a tied sack with a small tag with «?», and not a box: it must not recall the block of another game.

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track           | Files                                                                                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API + rules** | `packages/rules/src/**`, `packages/content/src/**`, `packages/contracts/src/**`, `apps/api/src/**`, each with its `*.unit.test.ts`                                                                |
| **Web**         | `apps/web/**` and `docs/art/hoja-de-contacto.png`                                                                                                                                                 |
| **Tests**       | `packages/rules/test/**`, `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                                                    |
| **Nobody**      | `apps/api/migrations/**`, `apps/api/vitest.config.ts`, every `package.json`, `pnpm-lock.yaml`, and the schemas and JSON that «What this commit has» calls complete: a change to them is escalated |

Until the merge, some tests are red in one track and not in another: those of the contact sheet in the web track, and the new ones in the test track.

## What this commit has

| Complete: it only changes by escalation                                                                              | Without logic: the body throws `not implemented`                                          |
| -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `0009_item_stacks.sql`                                                                                               | `pick`, `nextSeed` (`packages/rules/src/pick.ts`)                                         |
| `items.json`, `drops.json`, `items-schema.ts`, `items.ts` and `drops`, `items` and `findItem` in `data.ts`           | `dropEntries` (`packages/rules/src/drops.ts`)                                             |
| `contracts/src/items.ts`, `grantingCarogotchiResponseSchema`, `granted` in the care and the fact `item.granted`      | `grantStatements`, `dueItemGrants` (`apps/api/src/features/items/items.ts`)               |
| `GET /api/items`, its policy and `listStacks`                                                                        | `grantedKeys`, `itemGrantKey`, `grantItem` (`apps/api/src/features/grants/grants.ts`)     |
| `item-icon-maps.ts`, `art-legend.ts`, `item-icon.tsx`, `backpack-api.ts`; the parameter `items` of the contact sheet | `say`, `win`, `shown`, `passes`, `next` (`apps/web/src/app/toast-queue.ts`)               |
| `LABELS`, `givePet` with `canWin`, `giveItems`, `apps/api/test/support/items.ts`, `seedItemGrants`                   | `Sheet` (`app/sheet.tsx`), `BackpackScreen`, `effectsOf`, `winsOf` (`features/backpack/`) |

`GET /api/items` has its logic because `families/unimplemented-routes.test.ts` refuses a route without it. Left to the tracks because a stub would break a test that exists: that `care`, `hatch` and `evolve` grant (API), that `RenameSheet` uses `Sheet` (web), the step «Mochila» in `entry.tsx`, the second tab, and `pnpm art:sheet` with the items (web).

## Content

`packages/content/src/items.json` and `drops.json` are those of the design, figure by figure. The web imports `@caromagotchi/content/items` and never `data`, which has the Species and the figures of care.

| Export                               | From            | What it is                                                                          |
| ------------------------------------ | --------------- | ----------------------------------------------------------------------------------- |
| `itemIdSchema`, `itemSchema`, `Item` | `items-schema`  | One item. Strict, also its `effect`, whose shape depends on `kind`                  |
| `itemsSchema`                        | `items-schema`  | The file: 1 to 50 items without repeated ids                                        |
| `dropsSchemaFor(items)`, `Drops`     | `items-schema`  | The four tables, each with something, only with ids of `items` that are not retired |
| `items`, `findItem(id)`              | `items`, `data` | All of them, retired ones included; `undefined` for an id that is not there         |
| `drops`                              | `data`          | `{ careDay, playDay, hatch, evolve }`                                               |

What the tests of the content expect (E04-REQ-01 to 03 and 58):

- The nine items and the four tables, literally as in the requirements, in that order, none retired. The order is that of the backpack.
- `itemsSchema` refuses: an unknown key, also in `effect`; a repeated id; one that is not `^[a-z][a-z0-9-]{0,31}$`; an unknown `kind`; the `effect` of another `kind`; no `retired`; `nameWithArticle` without «un » or «una »; a fraction; `food` of a food or `happiness` of a toy of 2879 or 7201; `happiness` of a food of 0 or 7201; `energyCost` of -1 or 721; `healFloor` of 2879 or 7201; an empty list.
- It accepts the limits: 2880 and 7200, `energyCost` 0 and 720.
- `dropsSchemaFor(items)` refuses: a weight of 0, -1 or 1.5; an id that does not exist or is retired; an empty or missing table; an unknown table or key.
- The least that is allowed is the figure of `care.json` for the action without an item: 2880, 720 and 2880.

**No id in the code** (E04-REQ-04). No production source names an item, comments apart, except the JSON files and `apps/web/src/app/item-icon-maps.ts`, which is data. What an item does comes from its `kind` and its `effect`.

## Rules

```ts
// packages/rules/src/pick.ts
interface Weighted<T> { readonly value: T; readonly weight: number }
pick<T>(entries: readonly Weighted<T>[], seed: number): T
nextSeed(seed: number): number            // an unsigned integer of 32 bits
// packages/rules/src/drops.ts
dropEntries(table: readonly { itemId: string; weight: number }[]): Weighted<string>[]
```

`pick` throws without entries (PINNED); it does not check the weights, which the content has checked. `nextSeed` uses `Math.imul`, which is exact whatever the figures (with this multiplier a plain product still fits in 53 bits). The tables of «Sorteo» of the design are the examples. One seed that gives the same item twice, for one stack of 2: with 86, `careDay` gives `peonza` and `playDay`, with 73, `peonza`.

## Data

```sql
CREATE TABLE item_stacks (
  member_id TEXT NOT NULL REFERENCES members (id),
  item_id TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity >= 0),
  version INTEGER NOT NULL,
  PRIMARY KEY (member_id, item_id)
) STRICT;
```

`TABLES` of `support/database.ts` empties it, so `snapshot()` reads it too, and `gameRows()` has it as `stacks`. `forgetGame` of `e2e/support/database.ts` deletes it.

## The answers

| Schema                             | Answer of         | `granted`                           |
| ---------------------------------- | ----------------- | ----------------------------------- |
| `careResponseSchema`               | `care`            | Optional in the schema, always sent |
| `grantingCarogotchiResponseSchema` | `hatch`, `evolve` | The same                            |
| `carogotchiResponseSchema`         | `adopt`, `rename` | Never sent                          |
| `itemsResponseSchema`              | `GET /api/items`  | –                                   |

`grantedSchema` takes any number of entries and **leaves out**, on reading, those of a `kind` that it does not know. An entry of `kind` `item` without a valid `itemId` is a fault, and the whole answer with it. So a test that asserts what the API sent compares the raw JSON. Absent stays `undefined`: nothing was won.

## API

### `GET /api/items`

In `apps/api/src/http/item-routes.ts`, with the policy `'items.listMine': withSession`. 200 `{ serverNow, memberId, items: [{ itemId, quantity }] }`: the id of the Member of the session, as `GET /api/carogotchis` has it (D-E04-26, «Decidido por el orquestador; pendiente de revisión del responsable de producto»), so that the web can drop a list that belongs to another profile, and the stacks of that Member with `quantity` over 0, of items that exist and are not retired, in the order of the content. `unauthenticated` without a session, `forbidden` with a temporary PIN. It writes nothing but the renewal of the session, and not that with `X-Refresh: auto`. It takes no `id`: nobody reads the backpack of another.

### What is granted

| Command accepted                                   | `reasons`, in this order | `grant_key`                                  | Table                |
| -------------------------------------------------- | ------------------------ | -------------------------------------------- | -------------------- |
| `care`: `warm`, `feed`, `clean`, `sleep` or `heal` | `care_day`               | `care-day:{memberId}:{clanDay}`              | `careDay`            |
| `care`: `play`                                     | `care_day`, `play_day`   | The same and `play-day:{memberId}:{clanDay}` | `careDay`, `playDay` |
| `care`: `wake`                                     | None, and no key is read | –                                            | –                    |
| `hatch`                                            | `hatch`                  | `hatch-item:{carogotchiId}`                  | `hatch`              |
| `evolve`                                           | `evolve`                 | `evolve-item:{carogotchiId}`                 | `evolve`             |

- `clanDay` is that of the `now` of the request, in the key and in the row of `grants`, also in a retry. That of the fact is of its `occurred_at` and can be the next one.
- A key that exists gives nothing and **does not advance the seed**: with the care of the day already won, the first `play` draws with `Call.seed`.
- `hatch` and `evolve` are not the care of the day.
- It is per Member and not per Carogotchi: with two, the second care of the day gives nothing.

### The functions

```ts
// features/grants: the only one that writes `grants`
grantedKeys(store, keys): Promise<ReadonlySet<string>>              // one query
itemGrantKey(reason, { memberId, carogotchiId, clanDay }): string
grantItem({ key, memberId, carogotchiId, itemId, reason, now }): Statement
// features/items: the only one that writes `item_stacks`
grantStatements(memberId, itemId): Statement[]
dueItemGrants(store, { memberId, familyId, carogotchiId, reasons, seed, now, occurredAt }): Promise<{ statements, facts, granted, seed }>
listStacks(store, memberId): Promise<ItemStack[]>
```

`care` imports `items`, which imports `grants` and `activity`, and never the other way. `takeCare`, `hatch` and `evolve` take `seed` from `Call`, as `adopt` does. `grantStatements` is the `INSERT … ON CONFLICT (member_id, item_id) DO UPDATE` of the design, with its columns qualified.

Row of `grants`: a new UUID, `kind` `item`, `content_id` the `itemId`, `reason`, `status` `delivered`, the Carogotchi, `clan_day` of `now`, `created_at` and `delivered_at` `now`, `version` 1.

### The batch, in order

| Part       | `care`                                                                                                                                    | `hatch`                                                       | `evolve`                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------- |
| Guards     | `memberActive` of the owner, `versionIs` of the Carogotchi, `usageBelow`: those of E02. None is added                                     | The same                                                      | The same                  |
| Statements | The Carogotchi; for each grant, its row of `grants` and its stack; the use of the day; the receipt                                        | The same                                                      | The same                  |
| Facts      | The pending transitions, `care.performed`, the transitions of the action and **then** `item.granted` of `care_day` and that of `play_day` | The pending transitions, `carogotchi.hatched`, `item.granted` | With `carogotchi.evolved` |

`commit` of `commands.ts` puts `memberActive`, the use and the receipt in every command of the game: here the owner is who acts. The guard is what stops a command of somebody retired meanwhile, because the `versionIs` of the Carogotchi alone does not (D-E02-27).

`item.granted` has the payload `{ itemId, reason }`, the Member and their Family as actor and as owner, the Carogotchi, no `origin`, `occurred_at` = `max(now, last_updated_at)` as the other facts of the command and `recorded_at` = `now`.

### Order of a care

The rule, then `dueItemGrants`, then the limit of the day, then the batch (PINNED: the design had the limit before the grants, and in the code `useCommand` is the last check). A refusal of any of them saves nothing: no grant, stack, fact, use or receipt.

### Two commands at once

`grants.grant_key` is unique. If another command saves the same key first, D1 refuses the batch, the adapter throws `RetryableStoreError` and `runWithRetry` starts the attempt again, 3 at most, with the same `now` and `seed`. The new attempt reads the key and leaves that item out.

| Between the read and the batch                                     | Expected                                                                                              |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| The first care of the day on another Carogotchi of the same Member | Both are applied. The loser answers 200 with `granted` empty. One grant, one unit, one `item.granted` |
| The first `play` of the day, when this one was to give two         | 200; this one gives neither, since that `play` won both                                               |
| A `feed`, the first care, when this `play` was to give two         | 200 with the toy only, drawn with the seed not advanced                                               |
| The same `commandId`                                               | The answer saved, with its `granted`; one grant                                                       |
| Another `hatch`, or another `evolve`                               | `not_egg`, `not_baby`; one grant                                                                      |
| Two Members who win the same item                                  | One stack each                                                                                        |
| The owner is retired                                               | `unauthenticated` and nothing saved                                                                   |
| The use of the day goes from 399 to 400                            | `daily_limit_reached` and nothing saved, no grant either                                              |

## The ruling on the tests of E02 (D-E04-22)

**The fixture has already won.** `seedCarogotchi` of `support/carogotchis.ts`, and with it `seedBaby`, `seedReadyEgg` and `seedGrownBaby`, leaves the four grants that its Member could win on the Clan day of `TEST_NOW`. The lists of facts of E02 and E03 stay exact and word for word: they go on proving that a care leaves `care.performed` and nothing else, and that a second care of the day gives nothing. To expect the new fact instead would have changed 56 tests, each with an item that depends on the seed, and tied all of them to E04.

It was checked with a throwaway implementation of the grants, not kept: 56 tests failed without the ruling, and with it and the six changes below the 4037 pass, as they do on this commit.

| Test                                                                                     | Change                                                       |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `care/time-and-facts.test.ts`, «56 hours of neglect…», four tests, three of which failed | `seedItemGrants(member, pet, NOW)`: they care on another day |
| `care-retirement/return.test.ts`, «the facts of a care after coming back…»               | The same                                                     |
| `adoption/warm-and-hatch.test.ts`, «five warms fill the meter…»                          | `seedItemGrants` after adopting through the API              |
| `care-retirement/retire.test.ts`, «is not a command of the day…»                         | `grants` is as it was before, instead of empty               |

A test about winning calls `forgetItemGrants(memberId)` of `support/items.ts` after its seeds. The browser tests do the same: `givePet(name, seed)` leaves everything won, and `givePet(name, { …, canWin: true })` does not. An egg adopted through the screens can always win.

## Web

### Tabs

```ts
interface Tab {
  readonly label: string;
  readonly icon: TabIconName;
  /** Something new behind it: paints the dot, and its name adds this, «hay cosas nuevas». */
  readonly news?: string;
  readonly current: boolean;
  readonly onSelect: () => void;
}
```

`Entry` builds the list for both screens, in the order Casa, Mochila, and `Shell` paints it.

- **What it is.** A `<nav>` with two buttons, «Casa» and «Mochila», the current one with `aria-current="page"`. There is no `tablist` and no arrow keys (PINNED: `EXPERIENCE.md` says «Pestañas y segmentos con flechas» in general; these change of screen and of history, so they are navigation). Each has `TabIcon` ×2 over its word. The current one: background `sun`, border and an underline of 4 px.
- **Name with news.** `backpackNews`, «Mochila, hay cosas nuevas». `GiftDot` goes over the top right corner of the icon, hidden from a screen reader, and never moves. Its class is `news-dot`: `node/art/gift.test.ts` lets no source of the web but the manifest have the word «gift» on its own, which is the layer of E06.
- **Where.** In Casa with a pet, an egg or nothing, and in Mochila also while it loads or fails. Not on «Un momento…» of the first read of Casa (PINNED), nor in Yo, the administration, hatching, growing or before entering.
- **Moving.** Mochila is a step of the history on top of Casa, `{ name: 'backpack', me }`. «Casa», «Ir a Casa» and the back of the browser rewind to Casa; there is no «Atrás» button. The current tab does nothing. «Yo» opens from Mochila too, and back returns to Mochila. A session that ended there returns there after the PIN (`RETURNS`, PINNED).
- **Offline** the tabs still work: what was read is still there.
- **With a command on its way** the tabs work, as «Yo» does (PINNED). An answer that nobody waited for is not told: the item is in the backpack all the same.

### Layout

- 64 px high at least, in px, plus its upper border of 4 px of `ink` and the lower safe area. It grows only if the word needs it, with text at 200 %. Background `paper` across the window; the two tabs share in equal parts the width of the app, `--screen-max`, in the middle (PINNED).
- At the bottom of the window with any scroll; the last thing of the page can always be scrolled over it. In a window less than 480 px high it is at the end of the page and scrolls with it. As `.pin-dock`: `sticky`, and `static` under `max-height: 479px`.
- Nothing that is focused or told stays under it: `scroll-padding-bottom` of the page and `--over-bottom` of `.notice` count its height, and the lower safe area is in the bar and not twice.
- At 320 px and with text at 200 % both words fit in a line, each tab is 48 px or more on both sides, and there is no horizontal scroll.

### What `Entry` keeps

In memory only, never in storage:

| What                 | Rule                                                                                                                                                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The list             | `{ memberId, known: ItemsResponse }`. An answer with a lower `serverNow` is dropped. That of another Member is never shown                                                                                                           |
| The dot              | The `memberId` who has won something. On when an answer of a care, a birth or a growth has an item that this web knows; off on opening Mochila, on a change of profile and on a reload. If the first Member comes back, it stays off |
| What Casa opens with | `arrival` is a `ToastQueue`: after hatching, `hello` and then the items; after growing, only the items                                                                                                                               |

The list is read on entering Mochila (`GET /api/items`, which keeps the session alive) and, while it is on the screen, when the person comes back or the connection does (`X-Refresh: auto`). Casa does not read it in this story: nothing there needs it until 4.2, which adds that read (PINNED: the design has it for both).

### One queue of messages in Casa

`apps/web/src/app/toast-queue.ts` is pure, without imports, and the test track may import it.

| Call                  | What it does                                                                                                                       |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `say(queue, message)` | `message` takes the place of `said` and is shown first; without `message`, `said` goes away. `wins` do not change                  |
| `win(queue, wins)`    | Adds them at the end of `wins`                                                                                                     |
| `shown(queue)`        | `said`, or else the first of `wins`, or `undefined`                                                                                |
| `passes(queue)`       | `true` if what is shown is a win, or has a win behind it. `false` for a `said` alone, which stays as today, and for an empty queue |
| `next(queue)`         | Without what is shown                                                                                                              |

- What `passes` is seen for `TOAST_MS`, 3000 ms, and then the next one comes, never two at once. The time starts when it is seen: not in the first 100 ms of the screen, nor while «Un momento…» or `actionFailed` take its place.
- All that Casa says today goes through `say`, and what clears the message today is `say` without one. So a new touch takes away a result and never a win; one that a result interrupts is told again whole (PINNED).
- The result comes first only if there is one. With motion, `feed`, `clean`, `play`, `sleep`, `wake` and `warm` say nothing, so the first win is told with the answer, while the animation plays (PINNED).
- The last win goes away after its 3 s (PINNED: «3 s cada uno»).
- Two wins with the same text are two messages: each is a new element, so that both are announced.
- On leaving Casa what is left is not told. The dot and the backpack say it.
- `won(nameWithArticle)`, with «✓» as the other good news.

### `Sheet`

`apps/web/src/app/sheet.tsx`, with `opener` (added by 4.2, D-E04-44), `title`, `children`, `initialFocus`, `hidden`, `busy` and `onClose`. It has all of what `RenameSheet` does today: modal dialog named by its heading, «Cerrar» that works offline, Esc, the browser that closes it by force, the focus kept inside and given back to what opened it, `come-up` with motion. `RenameSheet` uses it and keeps its own form, its `hidden` (covered or answered) and the 100 ms after closing. **No browser test of `RenameSheet` changes.** `useCover` stays with whoever opens the sheet. `.sheet` scrolls what is between its title and its end.

### Mochila

`features/backpack/backpack-screen.tsx`, with the props that it has in this commit.

- «Yo», as in Casa, and under it the `h1` «Mochila», which is seen. Then the list and the bar, also in the order of the focus.
- **The list** is a list named «Mochila». Each item is a button named `itemTile(name, quantity)`, «Baya, tienes 3», with the drawing ×3 (48 px), the name and the quantity, bold in Atkinson Hyperlegible, hidden from a screen reader. `item-card` and `quantity-badge` of `DESIGN.md`.
- 3 columns at 320 and 360 px and 4 at 420; with text at 200 %, 2 at those three. No name is cut or broken: with large text it may grow only as far as it fits, as other labels do. `repeat(auto-fill, minmax(min(5.5rem, 50% - 4px), 1fr))` gives those figures.
- **Empty**, only once read: `emptyBackpack` and the main button `goHome`.
- **First read:** boxes `mist` with the shape of the tiles and `loading` for a screen reader; from 10 s, `retry`. **If it fails** with nothing to show, `actionFailed` and `retry`, and not the text of empty. With a list, it stays and nothing is said.
- An item that the content of this web does not have is not shown, nor told if it is won (PINNED: a page older than the server). One without a drawing has `UNKNOWN_ITEM`, a tied sack with a tag with «?».

### The sheet of an item

A `Sheet` titled with the name. It opens with the focus on `close` (PINNED: «Usar» has it from 4.2) and gives it back to its tile. Back closes it and stays in Mochila.

- The drawing ×3 with `youHave(n)`, and one row for each effect: the icon of the meter ×2, its word and «+3», heard as `itemRaises('Comida', 3)`. Medicines: the icon of «Curar» and `itemHeals`, without a figure. The segments are `ceil(value / segment)`; food goes before happiness, and what a toy costs is not said.
- **There is no «Usar»**, nor a gap for it.
- If the list is read again meanwhile, `youHave` changes with it; if none is left, the sheet closes.

| Item                           | Rows                  |
| ------------------------------ | --------------------- |
| `baya`                         | Comida +3             |
| `galleta`                      | Comida +2, Alegría +1 |
| `sopa`                         | Comida +5             |
| `pelota`                       | Alegría +3            |
| `peonza`                       | Alegría +2            |
| `cometa`                       | Alegría +5            |
| `tirita`, `jarabe`, `infusion` | Cura                  |

### Icons

- `apps/web/src/app/item-icon-maps.ts`: `ITEM_ICONS`, by id and in the order of the content, and `GIFT_DOT`, letter by letter as in `DESIGN.md`, and `UNKNOWN_ITEM`, which is not there. Data without imports: the contact sheet and the test track load it.
- **The letter `E`.** The maps use the single legend of E03, where `E` is `sea`, the colour of the spinning top. `pixel-art.tsx` does not have that letter and would paint nothing. The map does not change, because the contact sheet knows only that legend: `fromArtLegend` of `app/art-legend.ts` translates `E`, as it does with the letters of the tabs.
- **The contact sheet.** `contactSheet(sources, icons, items = [])` and `writeContactSheet(webDir, icons, items = [])`: `items` have a line of their own at the end, each in the middle of its cell, and without them there is no line. The last line of today has room for 16 cells and already has 8, so they do not fit there. The command gives `[...Object.values(ITEM_ICONS), UNKNOWN_ITEM, GIFT_DOT]`: 11 cells, 32 lines, 2184×4360 px. The web track changes `build-art.ts`, which loads the maps only with `--sheet`, and commits the PNG.
- A person approves them on the sheet (D-E04-19). Until then the story is `built`, not `done`.

## Browser tests

`e2e/specs/backpack.spec.ts`, with its steps in `e2e/support/backpack.ts`. The Family «Olivo Diecinueve», with the code `1919BACK19`, is free, with the Members «Noa 19» and «Gil 19» and the PIN `4071`; it is created and removed in each test. No name of an item is written: they are read from `items.json`, as `database.ts` reads the Species. The draw is not controlled, so a test that wins accepts any entry of its table, and knows which one by the answer or by `item_stacks`.

**One `@ci`, and no other:** «gana un Objeto y lo ve en la Mochila», from a baby with `canWin`: the first «Comer», `won`, the dot, Mochila with one tile and no dot. The subset goes from 56 to **57** on `mobile`, and `pnpm e2e:ci` from 61 to 62 with the desktop ones. Story 4.2 makes it longer until it is that of E04-REQ-55, and adds only that of E04-REQ-56: 58. The limit of `README.md` is 60.

## What changes of earlier stories

| Test                                                                                                            | Who   | Why                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `e2e/specs/adoption.spec.ts`, «has no tab bar, the 16 colour variables…» (E02-REQ-59)                           | Tests | It looks for a `tablist`, so it would still pass and prove nothing. Now: a `navigation` with «Casa», current, and «Mochila»; the rest stays |
| Browser tests that adopt and warm through the screens                                                           | Tests | The first «Calor» and the birth win: `won` comes after 3 s of `hello`. Look for a message, not for the only one                             |
| Browser tests of the focus order of Casa                                                                        | Tests | The two tabs come after the keys                                                                                                            |
| `node/art/contact-sheet.test.ts`: the copy, `expected`, the command and the size of the committed sheet         | Tests | One line more, and `item-icon-maps.ts` in the copy of the repository                                                                        |
| The six of «The ruling on the tests of E02», `all-routes.test.ts` and the payloads of `carogotchi.unit.test.ts` | Done  | In this commit                                                                                                                              |

## Where the documents and the code disagree (PINNED)

| What                                                                                | Which holds                                                                                      |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| The design checks the limit of the day before the grants                            | The code: it is the last check. The design is corrected                                          |
| The design puts what is added after the statements of E02                           | Before the use of the day and the receipt, which `commit` puts last. The design is corrected     |
| The map of the peonza uses `E`, which `pixel-art.tsx` does not know                 | The map: `E` is the letter of `sea` in the single legend, and what lacked it was the translation |
| The epic says that a test checks that there is no bar and that this story breaks it | It does not break: it has to be rewritten all the same                                           |
| `EXPERIENCE.md` gives the sheet of an item the focus on «Usar»                      | On «Cerrar» until 4.2                                                                            |
| `DESIGN.md` gives the icons one legend and `pixel-art.tsx` has another              | Both stay, with `fromArtLegend` between them                                                     |

## Requirement → where it is tested

The test track completes it. Names of files are fixed; `items/` is `apps/api/test/items/` and `node/`, `apps/api/test/node/`.

| E04-REQ            | File                                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 01, 02, 03, 58     | `packages/rules/test/items-content.test.ts`                                                                                                     |
| 04                 | `node/item-ids.test.ts`                                                                                                                         |
| 05, 06, 28         | `packages/rules/test/pick.test.ts`; 06 also in `items/day-grants.test.ts`                                                                       |
| 07, 08             | `items/schema-and-stacks.test.ts`                                                                                                               |
| 09, 10, 11, 13, 16 | `items/day-grants.test.ts`, with the change of day of the design                                                                                |
| 12, 13, 16         | `items/milestones.test.ts`                                                                                                                      |
| 14, 15, 17         | `items/refusals-and-receipts.test.ts`; 14 also in `items/races.test.ts` and `items/batch.test.ts`, which has the order of the batch             |
| 18, 19             | `items/list.test.ts`, with a retired item by replacing `@caromagotchi/content/data`, as `metrics/` does                                         |
| 20                 | `items/only-by-playing.test.ts`: the walk of every route, for each role and the operator, and the log of a request without any `itemId` (AD-64) |
| 21 to 26, 59, 60   | `e2e/specs/backpack.spec.ts`; 21 also in `adoption.spec.ts`; 24 also in `node/toast-queue.test.ts`                                              |
| 27                 | `node/art/item-icons.test.ts` against the maps of `DESIGN.md`, and `node/art/contact-sheet.test.ts`                                             |
| 29                 | The whole of `items/`                                                                                                                           |

In `backpack.spec.ts`, without a tag: the first «Jugar» with two messages one after another and never at once; with less motion, the result first; the dot per Member and after a reload; back, «Ir a Casa» and «Yo» from Mochila; empty, loading, slow and failed; `granted` with three entries, one of an unknown `kind`, and without `granted`; the sheet of each kind, and no «Usar»; the keyboard and the names; the bar at 360×740, at 740×360 and where it is not; 320 px and text at 200 %.

## Not testable here

- That the drawings are original and say what they are: a person, on the contact sheet.
- What a real screen reader says of two messages in a row, and the safe areas of a real phone.
- Two batches at the same instant on a deployed D1, and the rows and CPU of AD-65.
- That two items a day feel right: people, in the first weeks.
