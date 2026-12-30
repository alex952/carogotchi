# Contracts for the three tracks – story 6.2

What the tracks of story 6.2 share: «Un familiar ayuda a un Carogotchi y lo saca de la enfermedad», E06-REQ-27 to 61. The design is `arch-epic-visitar-y-ayudar.md` (AD-90 to AD-98), the shapes are in its `contract.yaml`, the texts in `EXPERIENCE.md` and the anatomy in `DESIGN.md`. The decisions D-E06-01 to D-E06-69 of the epic hold here. The contracts of earlier stories, up to [CONTRACTS-6.1.md](./CONTRACTS-6.1.md) with its rulings, still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` or `packages/rules/src` beyond what this file names.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree. It was decided during the build and the product owner has yet to review it.
- The rules are numbered **R1** to **R64**, so that a test, a commit or an escalation can name one.

Of 6.3 and not of this story: the buttons «Regalo» and «Emote», both sheets, `recovered` by `gift` and any `ctx.item` of a relative. Their two rows of squares stay as 6.1 left them. Text at 200 % is not a requirement (D-E06-26).

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track           | Files                                                                                                                                                                                                |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API + rules** | `packages/rules/src/**`, `packages/content/src/**`, `packages/contracts/src/**`, `apps/api/src/**`, each with its `*.unit.test.ts`                                                                   |
| **Web**         | `apps/web/**`                                                                                                                                                                                        |
| **Tests**       | `packages/rules/test/**`, `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                                                       |
| **Nobody**      | `apps/api/migrations/**`, `apps/api/vitest.config.ts`, every `package.json`, `pnpm-lock.yaml`, `docs/art/hoja-de-contacto.png` and what the next table calls complete: a change to them is escalated |

In practice: the API writes `applyCare` in `rules/src/care.ts`, `features/care/relative.ts`, `features/social/help.ts` and `features/metrics/{metrics,queries,figures}.ts`. The web writes `features/visit/**` and `app/styles.css`.

## What this commit has

| Complete: it only changes by escalation                                                                                        | Without logic: the body throws `not implemented`                    |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| `save`, and `commit` over it, in `care/command-parts.ts`; `transitionFacts` with `People` (step 0, D-E06-19)                   | `applyCare` with `ctx.by` `relative` (`packages/rules/src/care.ts`) |
| `CareState.sickHelpCount`, read and written by every statement of `care/carogotchis.ts`                                        | `planRelativeCare` (`apps/api/src/features/care/relative.ts`)       |
| `OwnerCtx`, `RelativeCtx` and the two signatures of `applyCare`                                                                | `help` (`apps/api/src/features/social/help.ts`)                     |
| `help` of `care.json` and its schema                                                                                           | `okr3CrossFamily` (`apps/api/src/features/metrics/queries.ts`)      |
| `helpRequestSchema`, `helpResponseSchema`, the payload of `interaction.help`, `by` `help` in `recovered`, `okr3` and its alarm |                                                                     |
| The route, its action `carogotchi.help` and its rows in the policy and in `CALLS`                                              |                                                                     |
| `sendHelp` of `visit-api.ts`                                                                                                   |                                                                     |
| The `LABELS` of story 6.2, `HELP` of `e2e/support/social.ts`, `sickHelps` of `PetSeed` and the start of `visit.spec.ts`        |                                                                     |

**Present in the types and not obeyed yet:** «Curar» of the owner does not set `sickHelpCount` to 0, and `okr3.crossFamilyInteractions` and the three figures of `okr3TopMember` are always 0 and `false` (API); there is no button (web).

The route answers `internal`, so it is in `PENDING` of `families/unimplemented-routes.test.ts`. The test track empties that list; it is red there until the merge. Nothing else is left red.

**There is no migration**: `sick_help_count` came whole in `0012_social.sql` (D-E06-42). There is no new error code, guard, reason or security event.

## Rules

```ts
applyCare(state, action: CareAction, ctx: { by: 'owner'; now; item? }, species, care): CareResult
applyCare(state, action: HelpKind, ctx: { by: 'relative'; now; help: HelpKind }, species, care): CareResult
```

- **R1.** For a state already advanced to `now`. `action` and `ctx.help` are the same; if they are not, it throws, because it is a fault of the program (PINNED).
- **R2.** Refusals, the first of `resting`, `egg`, `asleep` and `not_needed`: exactly those of `availableHelps`. `not_needed` is said from the cap of R127 of [CONTRACTS-6.3.md](./CONTRACTS-6.3.md). One that is `sick` and awake accepts every help, also with its meter at 5 (E06-REQ-28 to 30). It never says `sick` nor `too_tired`.
- **R3.** It adds, up to 5760 (R127), `care.help`: `feed` 2880 of `food`, `clean` 4320 of `hygiene`, `cheer` 2880 of `happiness`. No energy is spent or needed (E06-REQ-27).
- **R4.** On one that is not `sick` the wellbeing is worked out at once, as after a care: `sad` with any stat at 1440 or less, `well` otherwise. It leaves no `recovered`, and the count stays at 0 (E06-REQ-35).
- **R5.** On one that is `sick`, the count goes up by 1, whoever helps and on whatever day (E06-REQ-32). There is no window and it does not expire.
- **R6.** With the count at `sickHelpsToRecover`, the same help heals: after adding its effect, every stat below `actions.heal.floor` (2880) goes up to it, `well`, `sadSince` null, the count at 0 and one transition `carogotchi.recovered` with `by: 'help'` and `occurredAt` of `max(now, lastUpdatedAt)` (E06-REQ-33).
- **R7.** «Curar» of the owner, with an item or without it, also sets the count to 0 (E06-REQ-34). Nothing else that an owner does changes it: feeding one that is sick leaves it.
- **R8.** `advance`, `rebase`, `rest` and `comeHome` keep the count, and so do the retirement and the return of the owner (D-E06-21).

The figures are the examples A to E and H of the design, «Ejemplos numéricos», which the rules must give one by one (E06-REQ-58). F and G are of gifts, and of 6.3.

## Route

`POST /api/carogotchis/{id}/help`, action `carogotchi.help`, with receipt.

Request, strict: `{ commandId, memberId, kind: 'feed' | 'clean' | 'cheer' }`. Answer, 200: `{ serverNow, carogotchi, transitions, interactions }`.

- **R9.** `carogotchi` is the view as the help leaves it, never with `actions`. Its `version` is one more.
- **R10.** `transitions` are those that the batch has saved, by `occurredAt`: those that were pending and, if it heals, `recovered`. Most of the time, none.
- **R11.** `interactions` are the uses of who helps. `help.used` is what was read before the batch, plus 1, so with two helps at once it can fall short (A-E06-11). `help.kinds` is `availableHelps` of the Carogotchi **as it is left** (PINNED). `gift` and `emote` do not change.

### Who may help whom

- **R12.** The table is that of the visit, for every role and with no exception for an administrator (E06-REQ-38, AD-98):

| Who asks, and for which                                                     | Answer                       |
| --------------------------------------------------------------------------- | ---------------------------- |
| Without a session, or with only a pass                                      | `unauthenticated`            |
| With a temporary PIN                                                        | `forbidden`                  |
| One of their own, at home or resting                                        | `forbidden`                  |
| One of another Member, **of the same Family or of another**                 | Allowed                      |
| An egg of another                                                           | `state_changed`, `egg`       |
| One of another that is asleep                                               | `state_changed`, `asleep`    |
| One of another that rests                                                   | `not_found`                  |
| One of a retired Member                                                     | `not_found`                  |
| An id that does not exist or is not a UUID, or of a Species without content | `not_found` (D-E06-54)       |
| Any that is allowed, with the `memberId` of somebody else                   | `forbidden`, nothing is done |

- **R13.** No Carogotchi ever dies, so there is no such case (INV-5). Having none of one's own does not stop anybody from helping.
- **R14.** `memberId` is a check and never who acts: the actor, the uses and the Family come from the session (D-E06-12).

### In what order it refuses

- **R15.** `Origin`; the body (`validation_failed` with the field, also for `kind` `play` or a key too many, **before** the session); the session; the temporary PIN; whether there is such a one; whose it is; the receipt; `memberId`; the reason of the rules; the limit of the day (E06-REQ-37 and 43).
- **R16.** With no uses left and a help that does not fit, the answer is the reason of the rules. `daily_limit_reached` comes without `details`, and only for a help that would have been accepted (E06-REQ-40).
- **R17.** A refusal saves nothing: no use, no receipt, no fact and not even the transitions that were pending (E06-REQ-42). It only renews the session.

### The limit of the day

- **R18.** 3 for each Member and Clan day, shared by the three kinds and by all the Carogotchis: `limits.help`, in `daily_usage` with `usage_type` `help` (D-E06-01).
- **R19.** The Clan day is `clanDay` of the `now` of the request. At 22:59:59 UTC in winter it is still today in Madrid, and at 23:00:00 it is tomorrow, with three more. What was accepted before midnight stays on its day.
- **R20.** It is read after the rules have accepted, and `usageBelow` says it again inside the batch.
- **R21.** A help neither looks at nor counts in the 400 commands of the day, in either direction (E06-REQ-41). It does not count for the streak and wins no item or egg, for either of the two (D-E06-38).

### What it saves

- **R22.** One batch, through `save` with the use of `consumeDaily`:

| Part       | In this order                                                                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Guards     | `memberActive` of who helps, `memberActive` of the owner, `versionIs` of the Carogotchi, `usageBelow` (`help`, 3)                             |
| Statements | The Carogotchi, with `sick_help_count` and `version + 1`; the use, plus 1; the receipt                                                        |
| Facts      | The transitions that were pending, without an author; `interaction.help`; `carogotchi.recovered`, if it heals, whose author is who has helped |

- **R23.** `interaction.help`: payload `{ kind }`, who helps and their Family as actor, the owner and theirs as owner, the Carogotchi and `occurredAt` of `max(now, last_updated_at)`. There is never a `care.performed` nor an `item.used` (E06-REQ-45).
- **R24.** `recovered`: payload `{ by: 'help' }`, the same actor and owner, in the same batch. Its id is that of every transition (E06-REQ-46).
- **R25.** `planRelativeCare` gives `social` all that the batch and the answer need, in the shape of `RelativeCare` (D-E06-53). It does not look at the limit, and guards no Member.
- **R26.** Nobody tells the owner who has helped, in any answer, until E08 (D-E06-37). The log has the route without its id, and no name, `commandId` nor body (AD-16).

### Twice, and at once

- **R27.** The same `commandId` with the same body gives the answer saved, with its `serverNow` and its `interactions` of then: one use and one effect (E06-REQ-47). With another `kind`, `memberId` or Carogotchi, `validation_failed` with `["commandId"]`.
- **R28.** The permission goes before the receipt: if the Carogotchi has gone to rest or its owner is retired meanwhile, the retry says `not_found`, although the help was done (D-E06-14).
- **R29.** Three attempts, and then `conflict`. A `conflict` has saved nothing, and is repeated with the same `commandId`.

| Rule    | Race                                                               | What decides                                                      | Answers                                                                                                                                                                                                                                                                                                              |
| ------- | ------------------------------------------------------------------ | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **R30** | Two help the same one, or one helps while its owner cares for it   | `versionIs`; the one that loses decides again                     | 200, or `state_changed` with the new reason                                                                                                                                                                                                                                                                          |
| **R31** | 10 helps of one Member at once, to 10 Carogotchis that accept them | `usageBelow`                                                      | Exactly 3 times 200 and 7 `daily_limit_reached`; `count` 3                                                                                                                                                                                                                                                           |
| **R32** | The same 10 to one that is sick                                    | `versionIs` and `usageBelow`                                      | Exactly 3 times 200 and one `recovered`, and the rest `daily_limit_reached`, `conflict` or, once the third has healed it, a reason of the rules, which goes before the limit (R16; ruled by the orchestrator while the tests were written). Each `conflict` repeated: `daily_limit_reached` or a reason of the rules |
| **R33** | The same `commandId` twice                                         | The key of the receipt                                            | The same answer twice; one use                                                                                                                                                                                                                                                                                       |
| **R34** | The third help from two people                                     | `versionIs`                                                       | One heals. The other is a normal help on one that is well (example E), or `not_needed`. One `recovered`                                                                                                                                                                                                              |
| **R35** | The owner is retired before the batch, also in its last attempt    | `memberActive` of the owner: `versionIs` is not enough (D-E02-27) | `not_found`, nothing saved                                                                                                                                                                                                                                                                                           |
| **R36** | Who helps is retired before the batch                              | `memberActive` of who helps                                       | `unauthenticated`, nothing saved                                                                                                                                                                                                                                                                                     |
| **R37** | It goes to rest before the batch                                   | `versionIs`, and then the permission                              | `not_found`, nothing saved                                                                                                                                                                                                                                                                                           |
| **R38** | It hatches meanwhile                                               | `versionIs`                                                       | 200 on the baby, or `egg` if it was judged before                                                                                                                                                                                                                                                                    |
| **R39** | The first two uses of a day, without a row yet                     | `ON CONFLICT`                                                     | Both count                                                                                                                                                                                                                                                                                                           |

### Nobody changes that of another (E06-REQ-39, INV-7)

- **R40.** After this story, the only `POST` that change the row of a Carogotchi of another are `help`, `rename` by an administrator (only `name` and `version`) and the retirement or the return of its owner. 6.3 adds `gift`, and E07 `date`. `visit` leaves it identical. The list is closed: a new route without its row in the test makes it fail. The recipe is in the design, «Prueba de recorrido de INV-7», with its control: what the others cannot do, the owner then does.

## Metrics

- **R41.** A closed week gains `okr3: { crossFamilyInteractions, members }` and `counters.okr3TopMember: { topCount, total, alarm }`. Without a closed week the answer does not change. No screen shows it.
- **R42.** `okr3CrossFamily` counts, by author, the facts `interaction.help` and `interaction.gift` whose `clan_day` is one of the seven of the week and whose Family of the author is not that of the owner, as both were saved. Those of somebody retired since count. Emotes, visits and helps within a Family do not (E06-REQ-50).
- **R43.** `crossFamilyInteractions` and `total` are the sum; `topCount`, the highest; `members`, the same as in `okr2`. With nobody, 0, 0 and `false`. `alarm` is `total >= 5 && topCount * 5 > total * 2`: 2 of 5 is not, 3 of 6 is, and neither is 2 of 4 (E06-REQ-51).
- It is one query more for each week, with a `LIMIT`, which the SQL of the design does not write: `readWhole` adds it, and `metrics/access.test.ts` asks for one in every read of `activity`.

## Seeds and time

**API.** `seedCarogotchi` and the others take `sick_help_count`; `seedUsage(memberId, 3, at, 'help')` for a spent limit; `exampleBody` has a help, whose `memberId` has to be that of who calls. The seams export `okr3CrossFamily`. `store-hooks.ts` interleaves, with nothing new.

**Browser.** `givePets` with `sickHelps`, 0 to 2, only in one that is sick. `giveUses(name, 'help', n)` for squares already spent. The Families are those of `e2e/support/social.ts`. No test moves the clock of the server.

## Web

The screen is that of 6.1, with a row of three buttons under «Ayudas de hoy» and over the rows «Regalo» and «Emote». In an egg there is none, nor the heading.

- **R44. The buttons** (E06-REQ-52): «Dar comida», «Limpiar» and «Animar», in that order, `button-secondary` with the icon of `HELP_ICONS` ×2 over its word, 64 px high at least, in three columns, or in one if a word does not fit in two lines. One touch sends, without a question.

| State of a button                        | How it looks                                            | Its name for a screen reader          | Touching it                                                                            |
| ---------------------------------------- | ------------------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------- |
| `kinds` says `ok` and there are uses     | As a button                                             | `helpButton(help, left)`              | Sends                                                                                  |
| `kinds` says a reason and there are uses | Not available, with `aria-disabled`, and can be touched | The same, with the uses that are left | Says the reason (R47), and sends nothing                                               |
| No uses left, whatever `kinds` says      | Not available, with `MOON` ×1 and `tomorrow`            | `helpButton(help, 0)`                 | Says `comeBackTomorrow`, and sends nothing (E06-REQ-53). Never `dailyLimit` (D-E06-32) |
| What it sent has no answer yet           | Sunken                                                  | The same                              | Nothing, and neither do the other two                                                  |
| Without a connection                     | Disabled, with the band                                 | The same                              | Nothing                                                                                |

- **R45. What is accepted** (E06-REQ-55), only once the server has answered: the squares go down, the drawing plays and a `toast` says it. There is a `toast` also when the drawing moves, unlike in Casa. If `transitions` has a `recovered` `by` `help`, it is this help that has healed, and only `cured` is said (D-E06-55).

| Kind     | What `PetScene` plays | `toast`        |
| -------- | --------------------- | -------------- |
| `feed`   | `feed`                | `helped.feed`  |
| `clean`  | `clean`               | `helped.clean` |
| `cheer`  | `play`                | `helped.cheer` |
| It heals | `heal`                | `cured`        |

- **R46.** After the first and the second help to one that is sick, nothing says how many are left (D-E06-36).
- **R47. What is refused** (E06-REQ-56), said both without sending, from `kinds`, and when the server refuses. With `state_changed`, the visit is read again and then it is said:

| Reason       | `feed`      | `clean`        | `cheer`        |
| ------------ | ----------- | -------------- | -------------- |
| `not_needed` | `notHungry` | `alreadyClean` | `alreadyHappy` |
| `asleep`     | `isAsleep`  | `isAsleep`     | `isAsleep`     |
| `egg`        | `isEgg`     | `isEgg`        | `isEgg`        |

- **R48. Somebody was first** (E06-REQ-57): if the screen showed it `sick` when the help was sent, the server refuses it with `state_changed` and, read again, it is not `sick` any more, `alreadyCured` in the place of the reason. If it is still sick, or cannot be read again, the reason (D-E06-55).
- **R49. The other answers**: `daily_limit_reached`, `comeBackTomorrow` and the visit is read again. `not_found`, back to Clan with `gone`, as in 6.1. `forbidden`, the web starts again, and says nothing. `unauthenticated`, the PIN. `conflict`, any other failure or 10 s without an answer: `actionFailed` and `retry`, which sends the same request, `commandId` included, and leaves the focus on its button. Sending another help takes the `retry` away (PINNED), and so does touching one that cannot be sent (R54).
- **R50. Double touch** (D-E06-34, D-E06-56): the three buttons take no touch for 400 ms from when they are usable again after any answer. It is `holdTabs` and `dropHeld`, so the bar waits too. The keyboard never waits.
- **R51. What is kept**: an answer takes the place of `carogotchi`, `interactions` and `serverNow`, and leaves the owner. It obeys the rule of the reads: one with a lower `version` or, with the same one, a lower `serverNow` changes nothing on the screen, though its result is said (PINNED). An answer that comes with the visit closed says nothing (D-E06-39). The web works out neither uses nor midnight: a new day comes with the next read.
- **R52. Focus and layout**: «Atrás», pet, «Dar comida», «Limpiar», «Animar», bar. An answer or a refresh does not move the focus. At 360×740, 320×480 and 1280×800 there is no scroll sideways, and what is not available can be told apart with forced colours. With less motion, the first frame of the layer for 2 s, and the `toast`.

**For the tests** (PINNED): each button is found by its name, and has `data-help` with its kind. The row keeps `data-limit="help"`, with the squares, and the buttons are outside it.

### Texts

All of them are in `LABELS`, «Story 6.2», each with its section of `EXPERIENCE.md`.

| Label                          | Text                                                                                                |
| ------------------------------ | --------------------------------------------------------------------------------------------------- |
| `helps`                        | Dar comida, Limpiar, Animar                                                                         |
| `helpButton`                   | «Ayudar: dar comida, quedan 2 hoy», «Ayudar: limpiar, queda 1 hoy», «Ayudar: animar, vuelve mañana» |
| `tomorrow`, `comeBackTomorrow` | Mañana, Vuelve mañana                                                                               |
| `helped`                       | «Musgo ha comido», «Musgo está más limpio», «Musgo se anima»                                        |
| `cured`, `alreadyCured`        | «¡Musgo ya está bien!», ¡Ya está curado!                                                            |
| `alreadyHappy`, `isEgg`        | Ya está contento, Es un huevo                                                                       |

`notHungry`, `alreadyClean`, `isAsleep`, `actionFailed`, `retry`, `gone` and `helpsToday` are those of before.

## Tests to write

### Rules, `packages/rules/test/relative.test.ts`

Examples A to E and H; each kind on both sides of its meter; R2 against `availableHelps` with random states; the count in 1, 2 and 3; R7 with each medicine; R8; that no energy changes; that nothing that an owner does has changed.

### API, `apps/api/test/social/` unless it says otherwise

| File                           | What it has                                                                                                                                                                       | E06-REQ            |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| `help-access.test.ts`          | R12 with every role and both Families; `memberId` of another; the body before the session; helping one's own or that of a retired Member is refused                               | 36 to 38, 60       |
| `help.test.ts`                 | The answer and the batch, with every column and in its order; three helps that heal; two people on two days; the count after «Curar», and falling sick again; pending transitions | 28 to 36, 44 to 46 |
| `help-limit.test.ts`           | The fourth of the day, and nothing changes; both sides of midnight in Madrid; the order of the refusals; 400 commands spent, in both directions; a refusal spends nothing         | 40 to 43, 60       |
| `help-races.test.ts`           | R27 to R39                                                                                                                                                                        | 47 to 49, 59       |
| `inv7.test.ts`                 | R40                                                                                                                                                                               | 39                 |
| `metrics/cross-family.test.ts` | R41 to R43: within a Family, between two, Emotes, a gift, somebody retired in the middle of the week, 2 of 4, 2 of 5, 3 of 5, 3 of 6, the days on both sides of the week          | 50, 51             |

**Mutations worth trying** once it is built: without `memberActive` of the owner, or of who helps; without `usageBelow`; the limit before the reason of the rules; `sickHelpCount` not set to 0 by the owner; `recovered` with the owner as author; `kinds` of before the help; `>=` in the place of `>` in the alarm.

### Browser, `e2e/specs/visit.spec.ts`

| Test                                                                                                                                                           | Tag        | E06-REQ    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------- |
| **Somebody of another Family helps a sick one in 0/0/0/0 three times and heals it, without any session of its owner**                                          | `@ci`      | 55, 60     |
| At 360×740, 320×480 and 1280×800, with uses and without them                                                                                                   | `@desktop` | 52, 53     |
| With the keyboard: the order, helping, a reason, and the focus after `retry`                                                                                   | `@desktop` | 52, 56     |
| Forced colours: a button that can be used, one that cannot and one that is spent                                                                               | `@desktop` | 52, 53     |
| Each kind: its request, squares, name, what is played and its `toast`; with less motion too                                                                    | –          | 52, 54, 55 |
| Without uses: the moon and «Mañana» on the three, also on one that is asleep; touching sends nothing                                                           | –          | 53         |
| Each reason without sending, and from the server with the state changed under the screen; an egg has no section                                                | –          | 52, 56     |
| Healed by another meanwhile, and by its owner: `alreadyCured`; and accepted on one that another has healed: the normal text                                    | –          | 57         |
| `conflict`, no answer in 10 s, an answer that is lost: `retry` with the same `commandId`, and one use                                                          | –          | 56         |
| The limit spent on another device; the owner retired; another profile in another tab; the session that ends; the visit closed before the answer; no connection | –          | 53, 56     |
| Two quick touches send one help; the keyboard does not wait                                                                                                    | –          | 52         |
| Its owner sees the new state on opening Casa, and nothing of who did it                                                                                        | –          | 55         |

`pnpm e2e:ci` goes from 66 to **67** (D-E06-33). 6.3 adds the other one.

## What changes of earlier stories

It was checked on 2026-12-30 with a whole implementation of the API, since thrown away. With what is marked «Done» in place, these were the only earlier tests of the API that failed with it. The list of browser specs comes from reading them.

| Test                                                                                                        | Who   | Why                                                                                           |
| ----------------------------------------------------------------------------------------------------------- | ----- | --------------------------------------------------------------------------------------------- |
| `fixtures.ts` and `generate.ts` of the rules, `care.unit.test.ts`                                           | Done  | `sickHelpCount` in a state and `help` in the figures                                          |
| `entry/all-routes.test.ts`, `policy.unit.test.ts`, `examples.ts`                                            | Done  | One route and its rows                                                                        |
| `metrics/{access,query,figures}.test.ts`, `metrics.unit.test.ts` of the contracts, `e2e/support/metrics.ts` | Done  | `okr3` and `okr3TopMember`                                                                    |
| `features/metrics/metrics.unit.test.ts`, «reads a week with 5 queries»                                      | API   | 6 queries                                                                                     |
| `metrics/figures.test.ts`, «a week with 4 Families and 30 Members»                                          | Tests | It has one help between two Families: `crossFamilyInteractions` 1, `topCount` 1 and `total` 1 |
| `families/unimplemented-routes.test.ts`                                                                     | Tests | `PENDING` is empty again                                                                      |
| `reference.ts` of the rules                                                                                 | Tests | «Curar» sets `sickHelpCount` to 0. Nothing fails without it, because every random state has 0 |
| `clan.spec.ts`: `expectOnlyToLookAt`, «with all of them spent…» and «the whole journey with the keyboard»   | Tests | Three buttons, «Mañana» on them and three stops more between the pet and the bar              |

One that breaks and is not here is a fault of the track that broke it.

## Ruled when the tracks met

The orchestrator ruled on what the tracks had left open or had read in two ways. Code and tests agree with it.

- **R53.** While `retry` is on offer the focus stays on the button of the help that failed, whatever made it fail. It does not go to `retry`. (D-E06-58). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R54.** Touching a help that is not available, or that is spent, while `retry` is on offer does what Casa does: it sends nothing, says its reason in the place of `actionFailed` and takes `retry` away. Revised on 2026-12-30: before, `retry` stayed under the reason. (D-E06-59). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R55.** A reason that is said without sending does not start the 400 ms of R50. (D-E06-60). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R56.** The 400 ms of R50 also count from when the buttons are usable again without an answer: after 10 s, or after a failure of the network. The bar waits too, and the keyboard does not. (D-E06-61). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R57.** An answer that is older than what the screen shows (R51) has its result said and plays no drawing. (D-E06-62). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R58.** What is said of a help stays until the next action on the screen, as in Casa: a help, `retry` or a touch on the pet. A refresh is not one. The pet takes a touch when it is well and plays nothing, as in Casa. That touch never takes `retry` away, nor its `actionFailed`. (D-E06-63). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R59.** An answer that comes after the 10 s changes nothing and says nothing, as in Casa. `retry` sends the same `commandId` and gets the answer that was saved. (D-E06-64). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R60.** Falling sick does not touch the count: it is a cure, and nothing else, that sets it to 0 (R7, R8). (D-E06-65). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R61.** R32 holds as it is written: a reason of the rules is one of its answers. (D-E06-66). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R62.** `rate_limited` shows the card «Vas muy deprisa. Espera un minuto.» in the place of `actionFailed`, with `retry`. (D-E06-67). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R63.** A `state_changed` whose reason has no text of its own says `hasChanged`, without `retry`. (D-E06-68). Decidido por el orquestador; pendiente de revisión del responsable de producto.
- **R64.** What is said and `retry` are under the three buttons and over the row «Regalo», so that they move no button. (D-E06-69). Decidido por el orquestador; pendiente de revisión del responsable de producto.

## Requirement → who builds it and who tests it

«Browser» is `e2e/specs/visit.spec.ts`, whose tests carry the number of their requirement.

| E06-REQ  | Rules                               | Built by                 | Tested in                                                                           |
| -------- | ----------------------------------- | ------------------------ | ----------------------------------------------------------------------------------- |
| 27 to 30 | R1 to R3                            | API                      | `rules/test/relative.test.ts`, `help.test.ts`                                       |
| 31 to 34 | R5 to R8                            | API                      | `rules/test/relative.test.ts`, `help.test.ts`                                       |
| 35       | R4                                  | API                      | `rules/test/relative.test.ts`, `help.test.ts`                                       |
| 36, 37   | R9 to R11, R15                      | API                      | `help.test.ts`, `help-access.test.ts`, `interactions.unit.test.ts` of the contracts |
| 38       | R12 to R14                          | API                      | `help-access.test.ts`, `policy.unit.test.ts` of `http`                              |
| 39       | R40                                 | Nobody: it holds already | `inv7.test.ts`                                                                      |
| 40 to 43 | R15 to R21                          | API                      | `help-limit.test.ts`                                                                |
| 44 to 46 | R22 to R25                          | API                      | `help.test.ts`                                                                      |
| 47 to 49 | R27 to R39                          | API                      | `help-races.test.ts`                                                                |
| 50, 51   | R41 to R43                          | API                      | `metrics/cross-family.test.ts`                                                      |
| 52 to 54 | R44, R50, R52, R55, R56             | Web                      | Browser                                                                             |
| 55       | R45, R46, R57, R58                  | Web                      | Browser                                                                             |
| 56       | R47, R49, R53, R54, R59, R62 to R64 | Web                      | Browser                                                                             |
| 57       | R48                                 | Web                      | Browser                                                                             |
| 58       | R1 to R8                            | Tests                    | `rules/test/relative.test.ts`                                                       |
| 59       | R27 to R39                          | Tests                    | `help-races.test.ts`                                                                |
| 60       | R12, R16, R45                       | Tests                    | Browser (`@ci`), `help-limit.test.ts`, `help-access.test.ts`                        |
| 61       | –                                   | A person                 | `docs/process/pasos-humanos.md`, «Épica E06», step 3                                |

## Not testable here

- Two phones of different Families, and that the owner sees the new state (E06-REQ-61).
- Ten helps at the same instant on a deployed D1: local D1 is one process, and the exact counts of R31 and R32 are those of D1.
- The CPU of a help and the rows that it writes (AD-97).
- What a real screen reader says of a button that is spent.
- Whether a family misses knowing how many helps are left to heal it (D-E06-36).
