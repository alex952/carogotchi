# Contracts for the three tracks – story 6.3

What the tracks of story 6.3 share: «Los Miembros se envían Regalos y Emotes», E06-REQ-62 to 88 and 91. The design is `arch-epic-visitar-y-ayudar.md` (AD-91 to AD-99), the shapes are in its `contract.yaml`, the texts in `EXPERIENCE.md` and the anatomy in `DESIGN.md`. The decisions D-E06-01 to D-E06-96 of the epic hold here. The contracts of earlier stories, up to [CONTRACTS-6.2.md](./CONTRACTS-6.2.md) with its rulings, still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` or `packages/rules/src` beyond what this file names.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree. It was decided during the build and the product owner has yet to review it.
- The rules go on from those of 6.2, **R65** to **R132**, so that a number names one rule in the whole epic.

Of E08 and not of this story: that the owner is told who gave or sent anything. Of E07: «Cita». Text at 200 % is not a requirement (D-E06-26).

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track           | Files                                                                                                                                                                                                |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API + rules** | `packages/rules/src/**`, `packages/content/src/**`, `packages/contracts/src/**`, `apps/api/src/**`, each with its `*.unit.test.ts`                                                                   |
| **Web**         | `apps/web/**`                                                                                                                                                                                        |
| **Tests**       | `packages/rules/test/**`, `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                                                       |
| **Nobody**      | `apps/api/migrations/**`, `apps/api/vitest.config.ts`, every `package.json`, `pnpm-lock.yaml`, `docs/art/hoja-de-contacto.png` and what the next table calls complete: a change to them is escalated |

In practice: the API writes `applyCare` in `rules/src/care.ts`, `features/care/relative.ts` and `features/social/{gift,emote}.ts`. The web writes `features/visit/**`, `features/backpack/{item-sheet,backpack-screen,items}`, `features/entry/entry.tsx`, `scene/look.ts`, `app/button.tsx` and `app/styles.css`.

## What this commit has

| Complete: it only changes by escalation                                                                                                                                    | Without logic: the body throws `not implemented`                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| The requests and answers of a gift and an Emote, `emoteIdSchema`, their two payloads and `by` `gift` in `recovered`                                                        | `applyCare` with `ctx.item` of a `relative` (`packages/rules/src/care.ts`)    |
| `HelpCtx`, `GiftCtx` and the third signature of `applyCare`                                                                                                                | `planRelativeCare` with `{ item }` (`apps/api/src/features/care/relative.ts`) |
| `emotes.json`, its schema, `emotes.ts` and `node/emotes.test.ts`                                                                                                           | `lookAtRelative` (the same file)                                              |
| The two routes, their actions and their rows in the policy, `CALLS`, `exampleBody` and `inv7.test.ts`                                                                      | `gift` and `emote` (`apps/api/src/features/social/{gift,emote}.ts`)           |
| `sendGift` and `sendEmote` of `visit-api.ts`                                                                                                                               |                                                                               |
| The `LABELS` of story 6.3, `GIFT` and `EMOTE` of `e2e/support/social.ts`, the steps of story 6.3 in `support/social.ts` of the API and the start of `gifts-emotes.spec.ts` |                                                                               |

Both routes answer `internal`, so they are in `PENDING`, which is now in `support/pending.ts`: `unimplemented-routes.test.ts` is red there until the test track empties it at the merge, and `inv7.test.ts` leaves those two out of its walk **until then and by itself**. Nothing else is left red.

**There is no migration**: `0012_social.sql` covers this story. A gift writes `item_stacks`, `daily_usage`, `carogotchis` and `activity`, and an Emote the last three without `carogotchis`; none needs a column or an index more. There is no new error code, guard, reason or security event, and `limits.json` has had both limits since 6.1.

## Rules

```ts
applyCare(state, action: 'feed' | 'heal', ctx: { by: 'relative'; now; item: ItemUse }, species, care): CareResult
```

- **R65.** For a state already advanced to `now`. Food goes with `feed` and medicine with `heal`. Any other pair, and a toy with either, is `wrong_item`, before any other reason. No caller does it: it is a fault of the program.
- **R66. Food** (E06-REQ-63, 66): the first of `resting`, `egg`, `asleep` and `not_needed`. `not_needed` is said with Comida at the cap of R127 or over it, **also of one that is sick**, unlike a help (D-E06-11). It adds the `effect` of the item, up to that cap, `happiness` included.
- **R67.** Food neither adds to `sickHelpCount` nor heals: one that is sick stays sick with its count. On one that is not, the wellbeing is worked out at once, as after a help (R4).
- **R68. Medicine** (E06-REQ-64, 66): the first of `resting`, `egg` and `not_sick`. Asleep or awake; it does not wake it up. Every stat below `healFloor` goes up to it, `well`, `sadSince` null, the count at 0 and one transition `carogotchi.recovered` with `by: 'gift'` and `occurredAt` of `max(now, lastUpdatedAt)`.
- **R69.** With an item, a relative gets the same state as an owner with the same item and state, except for the cap of R127 on food. Only `by` changes.

The figures are the nine of example F of the design, which the rules must give one by one: 1, 2 and 4 to 7, and 9; 3 and 8 are also of the API, for the toy. With R127, 5 starts from 5759 of Comida and ends in 5760/0/6000/0.

## Routes

| Route                              | Action             | Request, strict                    | Answer, 200                                                     |
| ---------------------------------- | ------------------ | ---------------------------------- | --------------------------------------------------------------- |
| `POST /api/carogotchis/{id}/gift`  | `carogotchi.gift`  | `{ commandId, memberId, itemId }`  | `{ serverNow, carogotchi, transitions, interactions, applied }` |
| `POST /api/carogotchis/{id}/emote` | `carogotchi.emote` | `{ commandId, memberId, emoteId }` | `{ serverNow, interactions }`                                   |

Both have a receipt.

- **R70. What a gift does** (D-E06-04). The item always leaves the backpack of who gives. It never comes back.

| Item           | Where it goes                                                                     | `applied` | `carogotchi` in the answer                                              | `transitions`                                  |
| -------------- | --------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- | ---------------------------------------------- |
| Food, medicine | It acts on the Carogotchi at once. Its owner gets no item                         | `true`    | As it is left, `version` + 1                                            | The pending ones, then `recovered` if it heals |
| Toy            | One more in the backpack of its owner. The Carogotchi is not touched (E06-REQ-65) | `false`   | As it is at `now`, worked out in memory, with the `version` that it had | Always empty (D-E06-71)                        |

- **R71.** `interactions` are the uses of who gives or sends: `used` is what was read before the batch, plus 1, and `help.kinds` is of the Carogotchi as it is left (R11). The answer does not say how many of the item are left.
- **R72. An Emote** changes nothing of the Carogotchi, and is not kept anywhere but in `activity` (E06-REQ-73). There are six, in a closed list; there is no text in any field (INV-4, E06-REQ-74 and 75).
- **R73.** `lookAtRelative` gives `social` what the toy and the Emote need: the view, `helps` and what the fact shares (D-E06-70). It saves nothing. As in `readJudged`, one that has changed since the permission starts the attempt again.

### Who may give and send, and to whom

- **R74.** The table of R12, for every role and with no exception for an administrator (E06-REQ-77, AD-98):

| Who asks, and for which                                                                | Gift                                    | Emote                        |
| -------------------------------------------------------------------------------------- | --------------------------------------- | ---------------------------- |
| Without a session, or with only a pass                                                 | `unauthenticated`                       | `unauthenticated`            |
| With a temporary PIN                                                                   | `forbidden`                             | `forbidden`                  |
| One of their own, at home or resting                                                   | `forbidden`                             | `forbidden`                  |
| One of another Member, of the same Family or of another                                | By the item (R75)                       | Allowed                      |
| An egg of another                                                                      | `state_changed`, `egg`, with every item | Allowed                      |
| One of another that is asleep                                                          | By the item (R75)                       | Allowed                      |
| One of another that rests, or of a retired Member                                      | `not_found`                             | `not_found`                  |
| An id that does not exist or is not a UUID, or of a Species without content (D-E06-84) | `not_found`                             | `not_found`                  |
| Any that is allowed, with the `memberId` of somebody else                              | `forbidden`, nothing is done            | `forbidden`, nothing is done |

- **R75. Which item fits:**

| The Carogotchi of another                 | Food         | Medicine   | Toy      |
| ----------------------------------------- | ------------ | ---------- | -------- |
| An egg                                    | `egg`        | `egg`      | `egg`    |
| Awake, Comida under 5760, `well` or `sad` | Accepted     | `not_sick` | Accepted |
| Awake, Comida from 5760, `well` or `sad`  | `not_needed` | `not_sick` | Accepted |
| Awake and `sick`, Comida under 5760       | Accepted     | Accepted   | Accepted |
| Awake and `sick`, Comida from 5760        | `not_needed` | Accepted   | Accepted |
| Asleep and not `sick`                     | `asleep`     | `not_sick` | Accepted |
| Asleep and `sick`                         | `asleep`     | Accepted   | Accepted |

- **R76.** `memberId` is a check and never who acts: the item that is spent, the use and the Family come from the session (D-E06-12).

### In what order it refuses

- **R77. A gift**: `Origin`; the body (`validation_failed` with the field, or with the key too many, **before** the session); the session; the temporary PIN; whether there is such a one; whose it is; the receipt; `memberId`; an item that the content does not have or that is retired (`validation_failed`, `["itemId"]`, also if there are units of it); no units, `no_item`; the reason of R75; the limit of the day (E06-REQ-43, 66 to 68, 70).
- **R78. An Emote**: the same up to `memberId`; one that is retired (`validation_failed`, `["emoteId"]`); the limit of the day. An `emoteId` out of the list, or any text, is refused with the body, before the session.
- **R79.** `daily_limit_reached` comes without `details`, and only for what would have been accepted otherwise.
- **R80.** A refusal saves nothing: no item spent, no use, no receipt, no fact and not even the transitions that were pending (D-E06-08). It only renews the session.

### The limits of the day

- **R81.** For each Member and Clan day, whoever they are for: 1 gift, whatever the item, and 5 Emotes, whichever they are: `limits.gift` and `limits.emote`, in `daily_usage` with `usage_type` `gift` and `emote` (D-E06-01).
- **R82.** The three limits of `social` do not count for one another, nor for the 400 commands, in either direction. The Clan day is that of R19, with example G of the design.
- **R83.** They are read last, and `usageBelow` says it again inside the batch.
- **R84.** Neither counts for the streak or wins an item or an egg, for either of the two (D-E06-38). Both make the Family of who acts active in OKR-1, which already counts them.

### The items

- **R85.** `social` never writes `item_stacks`: it asks `items` for `quantityOf`, `spend` and `grantStatements`, none of which changes. A stack that runs out stays with 0. A gift of a toy to an owner without a stack of it creates it with 1.
- **R86.** Both stacks move by a relative step, so what the owner does with theirs at the same time is not lost.
- **R87.** A gift has no row in `grants` and no `item.granted` nor `item.used` (AD-93). The item does not count as won.

### What it saves

- **R88.** One batch, through `save` with the use of `consumeDaily`:

| Part                      | Food or medicine                                                                                                       | Toy                                                             | Emote                                             |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------- |
| Guards, in this order     | `memberActive` of who gives, `memberActive` of the owner, `versionIs`, `itemQuantityAtLeast`, `usageBelow` (`gift`, 1) | The same without `versionIs`                                    | `memberActive` of both, `usageBelow` (`emote`, 5) |
| Statements, in this order | The spend; the Carogotchi, with `version + 1`; the use, plus 1; the receipt                                            | The spend; one more for the owner; the use, plus 1; the receipt | The use, plus 1; the receipt                      |
| Facts, in this order      | The pending transitions, without an author; `interaction.gift`; `recovered`, if it heals, whose author is who gives    | `interaction.gift`                                              | `interaction.emote`                               |

- **R89.** `interaction.gift` has payload `{ itemId, applied }` and `interaction.emote`, `{ emoteId }`. Both have who acts and their Family as actor, the owner and theirs as owner, the Carogotchi and `occurredAt` of `max(now, last_updated_at)`, with the `last_updated_at` of the row that was read (E06-REQ-72 and 76). There is never a `care.performed`.
- **R90.** `recovered`: payload `{ by: 'gift' }`, in the same batch, with the id of every transition.

### What the owner sees, and when

- **R91.** Nobody is told who has given or sent anything, in any answer, until E08 (D-E06-37 and 82):

| What was done  | What its owner sees, on the next read                 | Until E08                                       |
| -------------- | ----------------------------------------------------- | ----------------------------------------------- |
| Food, medicine | The Carogotchi as it is left                          | Not who, nor that it was a gift, as with a help |
| Toy            | One more in Mochila, without the news mark on the tab | Not who, nor that somebody gave it              |
| Emote          | **Nothing at all**                                    | Not even that there was one                     |

- **R92.** There is no difference with a help in privacy: only `activity` knows who, with ids. The log has the route without its id, and no name, `commandId`, `itemId`, `emoteId` nor body (AD-16).

### Twice, and at once

- **R93.** The same `commandId` with the same body gives the answer saved: one unit, one use and one effect (E06-REQ-78). With another `itemId`, `emoteId`, `memberId` or Carogotchi, `validation_failed` with `["commandId"]`. It is the same when no unit is left, on another day and after the item has been retired from the content.
- **R94.** The permission goes before the receipt: if it cannot be seen any more, the retry says `not_found`, although the gift was made (D-E06-14).
- **R95.** Three attempts, and then `conflict`, which has saved nothing and is repeated with the same `commandId`.

| Rule     | Race                                                                       | What decides                                              | Answers                                                                                                                                 |
| -------- | -------------------------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **R96**  | The last unit, given from two devices                                      | `itemQuantityAtLeast`; the second reads 0                 | 200 and `no_item`, which goes before the reason and the limit                                                                           |
| **R97**  | The last unit, given while who gives spends it on one of their own         | The same                                                  | 200 for the first and `no_item` for the other. If the care wins, the gift of the day is not spent                                       |
| **R98**  | Several gifts of one Member at once, to different ones, with units for all | `usageBelow`                                              | Exactly one 200; the rest, `daily_limit_reached`; one unit less                                                                         |
| **R99**  | The same `commandId` ten times at once                                     | The key of the receipt                                    | The same answer; one unit, one use, one fact                                                                                            |
| **R100** | Two medicines from two people                                              | `versionIs`                                               | One heals. The other, `not_sick`, and keeps its item and its gift of the day                                                            |
| **R101** | A medicine and the third help                                              | `versionIs`                                               | If the help wins, `not_sick` and the medicine is kept. If the medicine wins, the help is a normal one, or `not_needed`. One `recovered` |
| **R102** | Food, while its owner feeds it or another helps                            | `versionIs`                                               | 200 on the new state, or `not_needed`, and the item is kept                                                                             |
| **R103** | A toy, while its owner spends or wins the same one                         | Relative steps                                            | Both are applied                                                                                                                        |
| **R104** | 10 Emotes of one Member at once                                            | `usageBelow`                                              | Exactly 5 times 200 and 5 `daily_limit_reached`; `count` 5                                                                              |
| **R105** | The owner is retired before the batch, also in its last attempt            | `memberActive` of the owner                               | `not_found`, nothing saved, for the three batches                                                                                       |
| **R106** | Who acts is retired before the batch                                       | `memberActive` of who acts                                | `unauthenticated`, nothing saved                                                                                                        |
| **R107** | It goes to rest before the batch                                           | `versionIs` for food and medicine; nothing for the others | `not_found` for food and medicine. A toy and an Emote are **accepted** (race 16 of the design)                                          |
| **R108** | It hatches meanwhile                                                       | Nothing for an Emote                                      | An Emote is accepted. A gift judged on the egg is `egg`, and there is no batch to start again                                           |

### Nobody changes that of another (INV-7)

- **R109.** `gift` joins the closed list of R40, with food and medicine. `emote` is of those that leave the row identical, and so is `gift` with a toy, which only adds one to the stack of the owner. No other route adds to the stack of another Member. E07 adds `date`.

## Metrics

- **R110.** Nothing changes in the code: `okr3CrossFamily` has counted `interaction.gift` since 6.2 (R42), toys included, and neither Emotes nor gifts within a Family. The tests now do it with real gifts and not only with seeded facts (E06-REQ-87).

## Seeds and time

**API.** `seedStack` and `stacksOf` for the items, `seedUsage(memberId, n, at, 'gift' | 'emote')` for a spent limit, and `sendGift`, `gifted`, `sendEmote`, `emoted`, `giftFacts` and `emoteFacts` of `support/social.ts`. `exampleBody` has both. `store-hooks.ts` interleaves, with nothing new. For a retired item or Emote, replace `@caromagotchi/content/data` in a file of its own, as `items/use-retired-item.test.ts`.

**Browser.** `giveItems` for a backpack, `givePets` for what is visited, `giveUses(name, 'gift' | 'emote', n)` for uses already spent. The Families are those of `e2e/support/social.ts`. No name of an item is written: they are read from `items.json`. No test moves the clock of the server.

## Web

The two rows «Regalo» and «Emote» of 6.1 become two buttons, in the same place: two columns, or one if they do not fit; in an egg, «Emote» alone and as wide as the screen (E06-REQ-79).

- **R111. The buttons**: `button-secondary`, 64 px high at least, with `GIFT_ICON` or `EMOTE_ICON` ×2, the word and its squares under it, **inside** the button.

| State of a button                                             | How it looks                                                                 | Its name for a screen reader | Touching it                                                                        |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------- |
| There are uses left                                           | As a button, with its squares                                                | `sendButton(word, left)`     | Opens its sheet. «Regalo» also with one asleep, and with nothing that can be given |
| No uses left                                                  | Not available, with `MOON` ×1 and `tomorrow` **in the place of the squares** | `sendButton(word, 0)`        | `comeBackTomorrow`, without a sheet                                                |
| Something waits for its answer, whichever of the five sent it | The one that sent it, sunken                                                 | The same                     | Nothing, not even its reason (D-E06-72)                                            |
| Without a connection                                          | Disabled, with the band                                                      | The same                     | Nothing                                                                            |

- The squares are hidden from a screen reader, and `usesLeft` is no longer heard for these two: the name says it. «Ayudas de hoy» does not change.
- **R112. One place and one `retry`** (D-E06-72 and 73). What is said of the five is where R64 has it: over «Regalo» or, in an egg, over «Emote». Opening a sheet takes away what was said, except `giftSent` with `cured` still to come (R123), but not a `retry` on offer: that goes away when anything is sent, and when a button that cannot be used says why (R54).

### «Elige un regalo» (E06-REQ-80 and 81)

- **R113.** A `Sheet` titled `giftSheet`, with «Cerrar» and a list: one row for each item of who visits, in the order of Mochila, 64 px high at least, with its drawing ×2, its name and `quantity-badge`. `heldOf` leaves out what this web does not know.

| The item | Can be given                                                               | Otherwise, its reason                                            |
| -------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Food     | Awake, `meters.food` under 5 and `help.kinds.feed` not `not_needed` (R127) | `isAsleep` first, and then `notHungry`, also of one that is sick |
| Medicine | `wellbeing` is `sick`, asleep or not                                       | `isHealthy`                                                      |
| Toy      | Always                                                                     | –                                                                |

- It comes from the view, and never from `help.kinds` alone, which says `ok` of one that is sick and full. One that is sick with exactly 5760 is offered food, and the server refuses it.
- One that cannot be given stays in its place with the look of what is not available, its reason under its name, and `giftOff(itemTile, reason)` as its name. Touching it says the reason in a live region of the sheet, which stays open, and sends nothing. That region is at the end of the sheet and out of what scrolls, so it is always in sight and moves no row (PINNED). Said twice, it is announced twice.
- **What it reads** (D-E06-78): `GET /api/items`, each time that it opens. What `Entry` already knew is shown meanwhile, and then a read that fails says nothing. With nothing known, boxes with the shape of the rows and «Un momento…» for the screen reader only; after 10 s, or if it fails, `actionFailed` and `retry` inside the sheet, without `nothingToGive`. With another `memberId` or `forbidden`, the web starts again; `unauthenticated`, the PIN.
- With no item, `nothingToGive`.
- A refresh changes the rows in their place and closes nothing (D-E06-81).

### The question (E06-REQ-82)

- **R114.** Touching a row that can be given opens `ConfirmDialog` with `giftQuestion`, `yes` `give`, `no` «No», `main="yes"`. The focus is on «No». `give` takes no touch for its first 400 ms, as «¿Usar …?» does. «No», Esc and back return to the sheet, with the focus on that row. While it waits, `give` is sunken, «No» disabled and nothing closes it (`onHold`). A refresh does not change what was asked.
- If a refresh says `not_found` meanwhile, it waits until the gift is answered, and then Clan and `gone` (D-E06-25).

### «Envía un emote» (E06-REQ-83)

- **R115.** A `Sheet` titled `emoteSheet`, with «Cerrar» and a list of six buttons in three columns, 64 px high at least, each with its icon ×3 over its name, which can take two lines. The names come from `content/emotes`, without those that are retired. **One touch sends and closes**, without waiting for the answer (D-E06-74): «Emote» stays sunken. For the first 400 ms no option takes a touch, and it looks as always; the keyboard does not wait. There is no field to write in.

### What comes of it (E06-REQ-84 and 85)

- **R116.** Any answer to a gift, a failure or 10 s without one closes the question and the sheet first (D-E06-75). Then, on the page:

| What comes                                            | A gift                                                                                                             | An Emote                                        |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| 200                                                   | `giftSent`; the squares go down; it plays. Mochila is read again                                                   | `emoteSent`; the squares go down. Nothing plays |
| 200, food                                             | `feed` is played                                                                                                   | –                                               |
| 200, medicine                                         | `heal` is played. `giftSent` for 3 s, and then `cured`, which stays (D-E06-76)                                     | –                                               |
| 200, toy                                              | The layer `gift` for 2 s, over the state as it is, also with less motion                                           | –                                               |
| `no_item`                                             | `noneLeft`, and Mochila is read again                                                                              | –                                               |
| `not_needed`, `asleep`, `egg`                         | `notHungry`, `isAsleep`, `isEgg`, and the visit is read again                                                      | –                                               |
| `not_sick`                                            | `isHealthy` or, if the screen showed it `sick` when it was sent, `alreadyCured`, whatever the read says (D-E06-77) | –                                               |
| Another reason, or `validation_failed`                | `hasChanged`, without `retry` (D-E06-79)                                                                           | The same                                        |
| `daily_limit_reached`                                 | `comeBackTomorrow`, and the visit is read again                                                                    | The same                                        |
| `not_found`                                           | Clan, with `gone`. Mochila is read again                                                                           | Clan, with `gone`                               |
| `forbidden`; `unauthenticated`                        | The web starts again, and says nothing; the PIN                                                                    | The same                                        |
| `rate_limited`                                        | The card of R62, with `retry`                                                                                      | The same                                        |
| `conflict`, any other failure, 10 s without an answer | `actionFailed` and `retry`. Mochila is read again: it may have been done                                           | `actionFailed` and `retry`                      |

- `retry` sends the same request, `commandId` included. The question does not come back: the button is sunken until the answer.
- The rules of an answer that is late or old are those of 6.2 (R51, R57, R59, D-E06-39). An answer to a gift always makes Mochila be read again, also when nobody waits for it and with the visit closed. An Emote brings no Carogotchi: it takes the place of `interactions` and `serverNow`, unless its `serverNow` is lower than the one shown (PINNED).
- What is said stays until the next action (R58), except `giftSent` with `cured` behind it. No time passes while a sheet is open.
- **R117. Double touch, focus and layout.** «Regalo» and «Emote» wait the 400 ms of R50 and R56 too, and all five and the bar wait when «Envía un emote» closes because one was touched (D-E06-80). «Cerrar», «No» and a reason do not start the wait.

| When                                           | The focus goes to                                                                                                                           |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| «Elige un regalo» opens                        | The first row that can be given, or «Cerrar» if there is none or nothing is known yet. A read that comes in later does not move it (PINNED) |
| «Envía un emote» opens                         | «Hola»                                                                                                                                      |
| Either closes in any way, and after any answer | Its button, which is still there without uses                                                                                               |
| `retry` is on offer, and is touched            | Its button (R53)                                                                                                                            |

- The order is «Atrás», pet, «Dar comida», «Limpiar», «Animar», `retry` if it is there, «Regalo», «Emote», bar. Everything works with Tab, Enter and Space, and Esc closes what is on top.
- At 360×740, 320×480 and 1280×800 there is no scroll sideways, no word is cut and each control is 48 px at least. Both sheets scroll inside, with their title and «Cerrar» in sight, and the two buttons of the question can be reached. With forced colours a row that cannot be given and a spent button can be told apart by their dashed border, and a full square from an empty one.
- Without a connection the rows, the six Emotes, `give` and the `retry` inside the sheet are disabled; «Cerrar» and «No» work.

### «Regalar» in Mochila (E06-REQ-91)

- **R118.** In the sheet of every item, under «Usar», `give` as `button-secondary` and as wide as the sheet. Touching it sends nothing and spends nothing: in its place come `visitToGive` and `goToClan` as `button-primary`, with the focus on it, and «Usar» becomes `button-secondary`. It stays so until the sheet closes, and works without a connection (D-E06-83). `goToClan` closes the sheet and opens the tab «Clan», in the place of Mochila. The sheet still opens with the focus on «Usar», and the order is «Cerrar», «Usar», `give`.

**For the tests** (PINNED): the two buttons are found by their name, and have `data-interaction` with `gift` or `emote`, for when it changes. `data-limit` stays on the element that has the squares, now inside its button, and is not there without uses. A row that cannot be given has `aria-disabled` and can be touched.

### Texts

All of them are in `LABELS`, «Story 6.3», each with its section of `EXPERIENCE.md`.

| Label                        | Text                                                                   |
| ---------------------------- | ---------------------------------------------------------------------- |
| `sendButton`                 | «Regalo, queda 1 hoy», «Emote, quedan 5 hoy», «Regalo: vuelve mañana»  |
| `giftSheet`, `nothingToGive` | Elige un regalo, No tienes nada que regalar                            |
| `giftOff`                    | «Baya, tienes 3. No tiene hambre»                                      |
| `giftQuestion`, `give`       | «¿Regalar la baya a Musgo?», Regalar                                   |
| `giftSent`, `emoteSent`      | Regalo enviado, Emote enviado                                          |
| `emoteSheet`, `emotes`       | Envía un emote; Hola, Corazón, ¡Ánimo!, Risa, ¡Bien!, Te echo de menos |
| `visitToGive`, `goToClan`    | Visita a alguien para regalar, Ir al Clan                              |

`isHealthy`, `isAsleep`, `notHungry`, `isEgg`, `noneLeft`, `hasChanged`, `cured`, `alreadyCured`, `comeBackTomorrow`, `tomorrow`, `itemTile`, `no`, `close`, `actionFailed`, `retry`, `gone`, `giftRow` and `emoteRow` are those of before.

## Tests to write

### Rules, `packages/rules/test/gift.test.ts`

Example F, one by one; R65 with every pair; R69 against the owner with random states and the nine items; the count in 0, 1 and 2 after food; both sides of the fifth segment, sick and not; asleep; that nothing that an owner or a help does has changed.

### API, `apps/api/test/social/` unless it says otherwise

| File                           | What it has                                                                                                                                                                                                                                                | E06-REQ              |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `gift-access.test.ts`          | R74 for both routes, with every role and both Families; `memberId` of another; the body before the session; any text as an Emote                                                                                                                           | 75, 77               |
| `gift.test.ts`                 | R75 cell by cell; the answer and the batch of food, medicine and a toy, with every column and in its order; pending transitions with each of the three; the backpack of both; no `grants`, `item.used` nor `item.granted`; what the owner reads afterwards | 62 to 67, 69, 71, 72 |
| `gift-limit.test.ts`           | The second gift of the day, with a `baya` that fits; the sixth Emote; example G; the order of R77 and R78, each reason against all that go after it; the limits apart; a refusal spends nothing                                                            | 67, 68, 70, 76       |
| `emote.test.ts`                | The six; an egg and one asleep; the answer and the batch; the row of the Carogotchi identical, also with pending transitions                                                                                                                               | 73 to 76             |
| `retired-gift.test.ts`         | A retired item with units, and a retired Emote                                                                                                                                                                                                             | 68, 75               |
| `gift-races.test.ts`           | R93 to R108                                                                                                                                                                                                                                                | 71, 78, 87           |
| `inv7.test.ts`                 | R109: the two rows are written, and come in once `PENDING` is empty. Add the toy, which changes no Carogotchi and only the stack of the owner, and the medicine                                                                                            | 87                   |
| `metrics/cross-family.test.ts` | R110, with gifts and Emotes made through the API                                                                                                                                                                                                           | 87                   |

**Mutations worth trying** once it is built: without `memberActive` of the owner, in each of the three batches; without `itemQuantityAtLeast`; without `usageBelow`; the limit before the reason, and the reason before `no_item`; food accepted by one that is sick and full; food that adds to the count; `recovered` with the owner as author; a toy that raises the `version`; the stack of who has the `memberId` and not of the session.

### Browser, `e2e/specs/gifts-emotes.spec.ts`

| Test                                                                                                                                                       | Tag        | E06-REQ    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------- |
| **A medicine given to a sick one of another Family heals it and spends the item**                                                                          | `@ci`      | 84, 88     |
| At 360×740, 320×480 and 1280×800: the two buttons with uses and without them, an egg, both sheets with nine items, the question                            | `@desktop` | 79 to 83   |
| With the keyboard: the order, both sheets, the question, Esc, and the focus after each one                                                                 | `@desktop` | 79, 82, 83 |
| Forced colours: a spent button, a row that can be given and one that cannot                                                                                | `@desktop` | 79, 80     |
| The icons of the two buttons and of the six, against `DESIGN.md`                                                                                           | –          | 86         |
| Which rows can be given, by R113: awake, full, asleep, sick, sick and full; each reason, twice                                                             | –          | 80         |
| The backpack empty, slow, failed and `retry`, and known from before                                                                                        | –          | 80, 81     |
| The question of each of the nine; «No», Esc and back; two quick touches send nothing                                                                       | –          | 82         |
| Food, medicine and a toy: request, squares, what is played, messages in their order; with less motion too                                                  | –          | 84         |
| The six Emotes: one touch, one request; the first 400 ms; the keyboard does not wait                                                                       | –          | 83, 84     |
| Without uses: the moon, «Mañana», no sheet; the limit spent on another device with the sheet open                                                          | –          | 79         |
| `no_item`, each reason with the state changed under the question, `alreadyCured`, an item that the server does not know                                    | –          | 84, 85     |
| `conflict`, 10 s, an answer that is lost, for both: `retry` with the same `commandId`, one unit and one use                                                | –          | 84         |
| One at a time; one `retry` for the five; opening a sheet with `retry` on offer                                                                             | –          | 79         |
| The owner retired with the question open and while a gift waits; another profile; the session that ends; the visit closed before the answer; no connection | –          | 79, 84     |
| A refresh with each sheet open: the rows change, the focus does not move                                                                                   | –          | 80         |
| Its owner sees the toy without a news mark, and nothing of who gave it nor of an Emote                                                                     | –          | 84         |
| «Regalar» in Mochila: text, focus, «Ir al Clan», back, no request and no unit less, also without a connection                                              | –          | 91         |

`pnpm e2e:ci` goes from 67 to **68** (D-E06-33).

## What changes of earlier stories

It was checked on 2026-12-30 with a whole implementation of the API, since thrown away: with what is marked «Done» in place, **no earlier test of the API failed** with it. The list of browser specs and that of `node/art` come from reading them.

| Test                                                                                                                                                                                                                                    | Who   | Why                                                                                                    |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------ |
| `entry/all-routes.test.ts`, `policy.unit.test.ts`, `examples.ts`, `carogotchi.unit.test.ts` of the contracts                                                                                                                            | Done  | Two routes, their rows and two payloads                                                                |
| `inv7.test.ts`                                                                                                                                                                                                                          | Done  | Two rows, the closed list and what who gives needs to have                                             |
| `families/unimplemented-routes.test.ts`                                                                                                                                                                                                 | Tests | `PENDING`, in `support/pending.ts`, is empty again                                                     |
| `node/art/gift.test.ts`, «no screen paints it…»                                                                                                                                                                                         | Tests | `scene/look.ts` names the layer: the list has two files. It turns red with the web, not with the API   |
| `expectUses` of `e2e/support/social.ts`                                                                                                                                                                                                 | Tests | For `gift` and `emote`: the name of the button in the place of `usesLeft`, and no squares without uses |
| `clan.spec.ts`: `expectOnlyToLookAt`, the head of a sick baby, an egg, «one that is ready to grow offers nothing…», which touches the rows, «with all of them spent…» (five moons), the sizes and «the whole journey with the keyboard» | Tests | Two buttons more, side by side, that open a sheet                                                      |
| `visit.spec.ts`: «nothing says how many are left…», the layout at the three sizes and the order with the keyboard                                                                                                                       | Tests | The same                                                                                               |
| `backpack.spec.ts`: «what each of the nine is for…» and «opens with the focus on «Usar»…»                                                                                                                                               | Tests | Three buttons in the sheet of an item                                                                  |
| `use-items.spec.ts`: the sizes of the sheet of an item                                                                                                                                                                                  | Tests | «Regalar» is under «Usar»                                                                              |

One that breaks and is not here is a fault of the track that broke it.

## Where the documents disagree (PINNED)

| What                                                                                                                        | Which holds                                           |
| --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| E06-REQ-71 has the pending transitions in the batch of every gift; the design and `contract.yaml` leave a toy without them  | The design (D-E06-71)                                 |
| `EXPERIENCE.md` closes the sheet of Emotes with the touch; D-E06-25 closes a sheet with the answer                          | `EXPERIENCE.md`, for the Emote alone (D-E06-74)       |
| «El estado cambió» of `EXPERIENCE.md` says «¡Ya está curado!» of any `state_changed`; «Regalo rechazado» only of `not_sick` | «Regalo rechazado» (D-E06-77)                         |
| The epic and the story put the browser tests in `visit.spec.ts`, which has 1700 lines                                       | A file of its own, `gifts-emotes.spec.ts`, as 4.2 did |

## Requirement → who builds it and who tests it

«Browser» is `e2e/specs/gifts-emotes.spec.ts`, whose tests carry the number of their requirement.

| E06-REQ | Rules                     | Built by                         | Tested in                                                                                                         |
| ------- | ------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| 62      | R70, R71, R77             | API                              | `gift.test.ts`, `interactions.unit.test.ts` of the contracts                                                      |
| 63, 64  | R65 to R70                | API                              | `rules/test/gift.test.ts`, `gift.test.ts`                                                                         |
| 65, 66  | R70, R73, R75             | API                              | `rules/test/gift.test.ts`, `gift.test.ts`                                                                         |
| 67, 68  | R77                       | API                              | `gift-limit.test.ts`, `retired-gift.test.ts`                                                                      |
| 69      | R85 to R88                | API                              | `gift.test.ts`, `gift-races.test.ts`                                                                              |
| 70      | R79 to R83                | API                              | `gift-limit.test.ts`                                                                                              |
| 71, 72  | R87 to R90                | API                              | `gift.test.ts`, `gift-races.test.ts`                                                                              |
| 73      | R71 to R73                | API                              | `emote.test.ts`                                                                                                   |
| 74      | R72                       | Done                             | `data.unit.test.ts` of the content, `node/emotes.test.ts`                                                         |
| 75      | R72, R78                  | API                              | `gift-access.test.ts`, `retired-gift.test.ts`, `interactions.unit.test.ts` of the contracts                       |
| 76      | R78, R81 to R83, R88, R89 | API                              | `emote.test.ts`, `gift-limit.test.ts`                                                                             |
| 77      | R74, R76                  | API                              | `gift-access.test.ts`, `policy.unit.test.ts` of `http`                                                            |
| 78      | R93 to R95, R99           | API                              | `gift-races.test.ts`                                                                                              |
| 79      | R111, R112, R117          | Web                              | Browser                                                                                                           |
| 80, 81  | R113                      | Web                              | Browser                                                                                                           |
| 82      | R114                      | Web                              | Browser                                                                                                           |
| 83      | R115                      | Web                              | Browser                                                                                                           |
| 84, 85  | R91, R116                 | Web                              | Browser                                                                                                           |
| 86      | R111, R115                | Web; the maps are done since 6.1 | Browser, `node/art/visit-icons.test.ts`, `node/emotes.test.ts`                                                    |
| 87      | R93 to R110               | Tests                            | `gift-races.test.ts`, `gift-limit.test.ts`, `gift-access.test.ts`, `inv7.test.ts`, `metrics/cross-family.test.ts` |
| 88      | R116                      | Tests                            | Browser (`@ci`)                                                                                                   |
| 91      | R118                      | Web                              | Browser                                                                                                           |

## Not testable here

- Gifts and Emotes at the same instant on a deployed D1: local D1 is one process, and the exact counts of R98 and R104 are those of D1.
- The CPU of both commands and the rows that they write (AD-97).
- Both sheets on a real phone, with Safari and with Chrome, and the back of the system: `docs/process/pasos-humanos.md`, «Épica E06», step 4.
- What a real screen reader says of the two sheets and of a row that cannot be given: step 5.
- Whether 1 gift and 5 Emotes a day turn out well, and whether a family misses seeing an Emote before E08: step 8.

## Ruled while the tests were written

By the orchestrator, on 2026-12-30:

- **R107** depends on the moment. A toy and an Emote are accepted if it goes to rest after the command has read it. Between the permission and that read, the answer is `not_found`, by R73. Both moments are tested.
- **R97** holds once the items of the day have been won. Otherwise the care can win the same item again, and then both are accepted.
- **R65**: a toy with `play` is `wrong_item` too.

`node/portability.test.ts` took «Envía un emote» for the type `Env`, because `\b` ends a word at an accent. It looks for whole words now, and forbids the same names as before.

## Ruled when the tracks met

By the orchestrator, on 2026-12-30:

- **R119.** The question of a gift is over «Elige un regalo», which is still seen behind it and cannot be reached by touch, by keyboard or by a screen reader. While the gift waits, neither of them closes, however many times Esc is pressed. (D-E06-85). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R120.** A touch on the pet while a cure, food or the box of a toy plays does not count until nothing plays, as in R58 and in Casa: it takes no message away and starts nothing. (D-E06-86). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R121.** If a refresh says `not_found` while a gift waits, then once the gift is answered, accepted or not, fails or is given up after 10 s, the screen goes to Clan with `gone`. Neither `giftSent` nor `retry` is seen. (D-E06-87). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R122.** After `no_item` Mochila is read again. The visit does not have to be. (D-E06-88). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R123.** A sheet opened within the 3 s of `giftSent` with `cured` to come takes neither away. The time stops; once the sheet closes, `giftSent` has what was left of its 3 s, and then `cured` comes and stays. To send anything, an Emote included, a button that cannot be used and a touch on the pet still take both away. (D-E06-89). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R124.** `goToClan` in Mochila takes neither a touch nor a key for its first 400 ms, and looks as always, with the same `settling` as `use` of «¿Usar …?». (D-E06-90). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R125.** In a window of 740×360, or of 320×640 with text at 200 %, what does not fit in the sheet of an item is reached by scrolling it. The tests of E04 at those sizes scroll to each part first, and there are no new ones at 200 %. (D-E06-91). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R126.** What each track decided on its own stands: a toy with `play` of a relative is `wrong_item`, the gift sheet shows the backpack that was known while it reads, and `nextUse` is the only place that checks a limit of the day. (D-E06-92). Decidido por el orquestador; pendiente de revisión del responsable de producto.

| Rule       | Tested in                                                                                             |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| R119, R121 | `gifts-emotes.spec.ts`, «the question»                                                                |
| R120, R123 | `gifts-emotes.spec.ts`, «what comes of a gift»                                                        |
| R122       | `gifts-emotes.spec.ts`, «a gift that is refused»                                                      |
| R124       | `gifts-emotes.spec.ts`, ««Regalar» in Mochila»                                                        |
| R125       | `backpack.spec.ts` and `use-items.spec.ts`, the layout of the sheet of an item                        |
| R126       | `rules/test/gift.test.ts`; `gifts-emotes.spec.ts`, «the backpack of who visits»; `gift-limit.test.ts` |

## Ruled after the review and the QA of the epic

By the orchestrator, on 2026-12-30:

- **R127. What a relative does never fills a meter.** A help, and food that is given, raise a stat at most to the highest value that is not full, `(meters of statMax - 1) * segment`, which is 5760 with the content: there the care of its owner is still accepted. (D-E06-93). Decidido por el orquestador; pendiente de revisión del responsable de producto.
  - At 5760 or over, a help and food are `not_needed`, in the same place of the order as before. Its owner is refused from 5761, as always.
  - One that is `sick` and awake still accepts every help, and it counts. With its stat at 5760 or over, the help adds nothing and lowers nothing.
  - The `happiness` of an item stops there too. If it is already over, it stays, and the food is accepted for its Comida.
  - The third help heals as in R6, and a medicine as in R68, up to its `healFloor`. Neither is held to the cap: an `infusion` still leaves all four at 7200.
  - There is no new figure in `care.json`: the cap is worked out from the rule of the full meter, so that the two cannot come apart.
  - After any helps and gifted food, for each of the three stats, the care of its owner of that kind is not `not_needed`, unless its owner has filled it.
- **R128. What is said of a gift or an Emote moves neither button out of sight.** Once it is said, after `Notice` has brought it into view, the page scrolls until the button that it is about is whole over the bar, with its squares or «Mañana». That also holds for a reason that is said without sending, for `retry` and for a help. What comes in over the button and the scroll make up for each other, so no other control comes under the finger. As the visit opens, at 360×740 and 1280×800, both buttons are whole over the bar, with a header of up to two lines: in a window of 560 px of height or more `pet-screen` gives the room, down to the height of its scene. An egg and a lower window stay as they were. (D-E06-94). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R129. Clan takes no touch for 400 ms from when it comes from a visit**, by «Atrás», the back of the browser or because it is gone, and neither does the bar. It is `holdTabs` and `dropHeld`: the keyboard does not wait, and it looks as always. (D-E06-95). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R130. The repeat of a key that is held activates no `Button`**, in the whole web: one press is one activation, also if the focus goes to another button while the key is down. A new press never waits (R50, R115). (D-E06-96). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R131. Nothing of the pet comes over the band without a connection.** `pet-screen` keeps to itself the order in which its layers and its `badge` are painted.
- **R132. With forced colours on a dark page**, the line of the icons of «Atrás» and «Reintentar» and of the three helps takes the colour of the text of its button. On a light one, and without forced colours, they keep `ink`.

| Rule | Tested in                                                                                                                                                                                                  |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R127 | `rules/test/{helps,relative,gift}.test.ts`, with the property in `relative.test.ts`; `help.test.ts`, «what a relative does never fills a meter»; `gift.test.ts`; `gifts-emotes.spec.ts`, «Elige un regalo» |
| R128 | `visit-defects.spec.ts`, «what is said of a gift or an Emote»                                                                                                                                              |
| R129 | `visit-defects.spec.ts`, «two quick touches on «Atrás»»                                                                                                                                                    |
| R130 | `visit-defects.spec.ts`, «a key that is held»                                                                                                                                                              |
| R131 | `visit-defects.spec.ts`, «the band without a connection»                                                                                                                                                   |
| R132 | `visit-defects.spec.ts`, «forced colours»                                                                                                                                                                  |
