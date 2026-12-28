# Contracts for both tracks – story 2.3

What the two tracks of story 2.3 share: «El Carogotchi se cuida, enferma y se recupera», E02-REQ-61 to 93, 138 and 139. It adds to [CONTRACTS-2.2.md](./CONTRACTS-2.2.md), which still holds except where the last section says so. The rules are in [CONTRACTS-2.1.md](../../../packages/rules/test/CONTRACTS-2.1.md), the design in `arch-epic-cuidar-un-carogotchi.md` and the texts in `EXPERIENCE.md`. The test track does not read `src`.

- **PINNED**: not written in the documents in so many words. This file fixes it so that both tracks agree. It was decided during the build and the product owner has yet to review it.

There is no migration, route, schema or policy row: the generic path of `care` has worked for the seven actions since story 2.2. The contract commit has the signatures of the two reads for other modules, which throw, the labels and the seeds.

## Where things are

| Need                                           | Import                                                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| A baby with 7200 in all four; the extremes     | `seedBaby(memberId, columns)`, `FULL`, `EMPTY` from `../support/carogotchis`                            |
| Any other state                                | `seedCarogotchi`, same file. `sad` needs `sad_since`; the others need it null                           |
| A care                                         | `takeCare(browser, id, action, commandId?)`, same file                                                  |
| The reads for other modules                    | `listCarogotchisOf(store, memberId, now)`, `readCarogotchi(store, id, now)` from `../support/seams`     |
| The id of a transition                         | `transitionId`, same file                                                                               |
| Time                                           | `phone.app.clock.advance(ms)`. A state saved later than `now` is seeded with `last_updated_at`          |
| Another command between a read and its batch   | `hookedStore({ before, looked, once })` from `../support/store-hooks`                                   |
| Browser: any state, also hours without a visit | `givePet(name, { name, stage, stats, asleep, wellbeing, minutesAlone })` from `e2e/support/database.ts` |

API tests go in `apps/api/test/care/`, which Vitest already includes, and browser tests in `e2e/specs/care.spec.ts`, with a Family of their own: «Olivo Diez» is free.

## The care actions

`POST /api/carogotchis/{id}/care` with `{ commandId, action }` and nothing else: any other key, such as stats or an amount, answers `validation_failed` (PINNED: the requirement allows ignoring it, and the schema is strict).

The server advances the state to `now`, judges the action and saves everything in one batch. The effects, the reasons and their order are in CONTRACTS-2.1.md, «The actions».

| What                                     | Expected                                                                                                                          |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Facts of an accepted action              | The pending transitions without an author, `care.performed` (not for `wake`) and `carogotchi.recovered` for `heal`, in this order |
| `transitions` of the answer              | The same transitions in order of `occurredAt`, `recovered` included. `care.performed` is not one                                  |
| `sad` that is well again after an action | No fact                                                                                                                           |
| Care of a `sick` one                     | `feed`, `clean`, `sleep` and `wake` are accepted and it stays `sick`; `play` answers `sick`                                       |
| `heal`                                   | Free and immediate, also asleep, and it does not wake it. Every stat under 2880 rises to 2880                                     |
| A refusal after time has passed          | Saves nothing: the pending transitions stay pending                                                                               |
| `wake`                                   | Counts for the limit of the day and leaves a receipt, but no `care.performed`                                                     |
| 400 commands today                       | `daily_limit_reached` for the six, saving nothing. An action that the rules refuse reads its reason also then                     |
| A `now` before `last_updated_at`         | The action applies to what is stored, `last_updated_at` does not go back and the facts are dated at `last_updated_at`             |

## The reads for other modules

Both return `{ carogotchi, pendingTransitions }` as it is at `now`, and write nothing. `listCarogotchisOf` gives a list, from the oldest to the newest and 50 at most; `readCarogotchi`, one or `null`.

- `carogotchi` has no `actions`, whoever asks (PINNED: only the answers to the owner have them, and these do not know who asks).
- The Carogotchis of a retired Member do not exist: an empty list and `null`. So does an unknown or malformed id.
- `pendingTransitions` are those that `advance` gives and no command has saved, in order of `occurredAt`. Once a command saves them they are stored facts with `transitionId` as their id and are no longer pending: the union by id never repeats one.
- An egg has none.

No route returns them in E02, so they are tested through the seams.

## Races

| N.º of the design | What happens                                          | Expected                                                                                                |
| ----------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 1                 | Another care between the read and the batch           | The loser is judged again on the new state: `feed` twice raises twice, or the second reads `not_needed` |
| 1                 | `sleep` before a `feed`; `heal` before another `heal` | `asleep`; `not_sick`                                                                                    |
| 2, 13             | The same `commandId` twice, or a lost answer          | One effect and two equal answers                                                                        |
| 9                 | A clock before `last_updated_at`                      | See above                                                                                               |
| 12                | A fact is seeded with the id of a pending transition  | `conflict` after 3 attempts and nothing saved                                                           |
| –                 | The guard fails in the 3 attempts                     | `conflict`. The same `commandId` works afterwards                                                       |

## Screens

Casa with a baby or an adult. Names and texts are those of `LABELS`.

**Meters.** Four, in the order `meters.food`, `hygiene`, `happiness`, `energy`, each with its name in sight: `role="meter"`, `aria-valuemin` 0, `aria-valuemax` 5, `aria-valuenow` and `aria-valuetext` «n de 5». With 1 segment or none it is low: `brick` and a «!» in sight. Beside each one, not around it, a button `raiseWith.*`: it marks its key for 2 s, from the last touch, without blinking, and sends nothing (PINNED: only a key that is needed blinks). A key that is not available keeps its grey background and dashed border, and gets the 4 px (PINNED). Asleep, Energía has no such button.

**Keys.** Five, always in the same order and place: `keys.feed`, `clean`, `play`, `sleep`, `heal`. Asleep, `keys.wake` takes the place of `keys.sleep`. What each one can do comes from `actions`.

| Key                        | `reason`     | Text           |
| -------------------------- | ------------ | -------------- |
| Comer                      | `not_needed` | `notHungry`    |
| Baño                       | `not_needed` | `alreadyClean` |
| Jugar                      | `not_needed` | `enoughPlay`   |
| Jugar                      | `too_tired`  | `isTired`      |
| Jugar                      | `sick`       | `isSick`       |
| Dormir                     | `not_needed` | `notSleepy`    |
| Comer, Baño, Jugar, Dormir | `asleep`     | `isAsleep`     |
| Arriba                     | `awake`      | `alreadyAwake` |
| Curar                      | `not_sick`   | `isHealthy`    |

- A key that is not available has `aria-disabled="true"`, keeps its place in the focus order and says its text when touched, sending nothing. The same texts explain a `state_changed`, after reading again; any other reason, as in 2.2.
- A key that is sent stays sunken until the answer, and no other key sends meanwhile (PINNED). Touching another one then does nothing.
- A touch on a meter, or on a drawing that is well, clears a message and never a «Reintentar» on offer (PINNED).
- Failure, no answer in 10 s, `conflict`, the daily limit and no connection: as in 2.2.

**Scene.** The first that applies. The drawing is an `img` named `petAlt(name, stage, state)`, inside the element of class `pet-screen`, whose background is the sky (PINNED).

| State  | `state` of the name | Sky     | Badge         |
| ------ | ------------------- | ------- | ------------- |
| Asleep | está dormido        | `night` | `badge-sleep` |
| Sick   | está malito         | `paper` | `badge-sick`  |
| Sad    | está triste         | `mist`  | `badge-sad`   |
| Well   | está bien           | `sky`   | None          |

The ground is always `leaf`. Badge and scene are decorative for a screen reader.

**The key that is needed** has `sun` behind and a border of 4 px. It blinks twice when it starts to be needed, never with less motion.

| State                                                    | Marked                                     |
| -------------------------------------------------------- | ------------------------------------------ |
| Sad                                                      | Every available key that raises a low stat |
| Sad, only Alegría is low and «Jugar» answers `too_tired` | «Dormir»                                   |
| Sick, awake or asleep                                    | Only «Curar»                               |
| Asleep and sad; well                                     | None                                       |

**After an accepted action.** The drawing hops twice, in 2 s at most, with the icon of the action beside it. `heal` also says `healed`. With less motion nothing moves: the icon stays still beside the drawing for 2 s, and `results.*` says it in words (PINNED: EXPERIENCE.md has these texts in the section of E03). Asleep, it does not hop.

**Touching the drawing** of a baby or an adult that is well makes it hop twice and calls nobody. It is a button around the image, named like it; in any other state it does nothing (PINNED). An egg is not a button.

**For a screen reader**, each meter that changes is announced with `meterChange`, in the order of the meters, in a polite live region: one line each (PINNED).

**Focus**, in order: «Yo», the drawing, the buttons of the meters, the keys from left to right.

No countdown, timer, percentage or text of blame anywhere.

**Loading.** The egg of «Carga inicial» is the plain one of `DESIGN.md`: cream with a band of moss, without the yellow pattern that it had.

## Browser tests

`@ci`: «Comer» raises Comida; and care of the Carogotchi of another, sent through the API, answers `forbidden` (E02-REQ-81). The second already exists in `adoption.spec.ts` with `warm`: the new one sends `feed` to a baby. Everything else is untagged.

## What changes of story 2.2

- The newborn has its meters and keys. In `adoption.spec.ts`, the journey calls `noKeys` after the birth: the test track replaces that call. No other test of 2.2 should change.
- `listCarogotchisOf` and `readCarogotchi` exist.

## Settled after the tracks split

Both were open. Decided during the build; the product owner has yet to review them.

- «Calor» says nothing else with less motion: its meter is already announced. «Más calentito» arrives with E03.
- When two devices heal at once, the second one reads «Está sano», as the row of Casa says.

## Not testable here

- A whole day without a visit on `preview`: a person compares the falls with example A (4320, 2880, 4320 and 2880).
- That a child tells the states apart, and what a real screen reader says.

## Requirement → test

`api/` is `apps/api/test/care/`; `web` is `e2e/specs/care.spec.ts`.

| E02-REQ    | Tests                                                                                  |
| ---------- | -------------------------------------------------------------------------------------- |
| 61, 62     | `api/actions` (effects, limits); web «the care of each day»                            |
| 63, 68     | `api/actions` (effects, 2161 and 2160); web (play, tired)                              |
| 64         | `api/actions` (sleep and wake); web («Arriba»)                                         |
| 65         | `api/actions` («heal»)                                                                 |
| 66, 67, 69 | `api/actions` (reasons and their order, limits)                                        |
| 70         | `api/actions` (wellbeing, care of a sick one)                                          |
| 71         | `api/actions` («heal», no fact from sad to well), `api/time-and-facts` (56 h)          |
| 72         | `api/actions` (no items), `api/time-and-facts` (400th)                                 |
| 73         | `api/time-and-facts` (the fact of a care, none from `wake`)                            |
| 74         | `api/time-and-facts` (56 h)                                                            |
| 75         | `api/reads`                                                                            |
| 76         | `api/races`                                                                            |
| 77         | `api/actions` (only the intention travels)                                             |
| 78         | `api/races` (three lost guards); web (retry)                                           |
| 79         | `api/time-and-facts` (example A)                                                       |
| 80         | `api/races`                                                                            |
| 81         | web `@ci` (two tests); `api/time-and-facts` (the Carogotchi of another)                |
| 82         | web «the meters and the keys», 320 px, «on a narrow phone»; `adoption.spec.ts` journey |
| 83         | web (order, refusals, keyboard, «what each key can do»); `adoption.spec.ts` journey    |
| 84         | web (hop, icon, «while a key waits for its answer»)                                    |
| 85         | web (each text, and each `state_changed`)                                              |
| 86         | web («Arriba», night)                                                                  |
| 87         | web «the scene»                                                                        |
| 88         | web «the key that is needed», «what each key can do»                                   |
| 89         | web (names, announcements, focus)                                                      |
| 90, 91     | web «a second device»                                                                  |
| 92         | web (failure, lost answer, offline)                                                    |
| 93         | web (the 56 h journey)                                                                 |
| 138        | `api/time-and-facts` (limit), `api/races` (399 → 400 before the batch)                 |
| 139        | web «the daily limit»                                                                  |

## What the browser tests take for granted

Each line has the clause that states it. What no document states is not asserted.

- A key carries its own colours, border and shadow, and a sunken one is 4 px lower without a shadow: DESIGN.md, `action-key`.
- The drawing is the only `img` inside `.pet-screen`: EXPERIENCE.md, «E02 – texto alternativo vivo». A hop may put a new element in its place.
- The corner at the top left of `.pet-screen` has nothing in `ink` but the badge: DESIGN.md, `badge`, `pet-screen` and «Escenario».
- The «!» is a text of its own: E02-REQ-82 and DESIGN.md, `stat-meter`.
- At 320 px, two rows of meters and one of keys of at least 48 × 64 px, with each label in one line and at least 14 px: EXPERIENCE.md, «Táctil» and «E02 – 320 px y texto al 200 %».
- The loading screen has one 32×32 drawing, the egg: EXPERIENCE.md, «Carga inicial»; DESIGN.md, «Reglas».

Loosened in the convergence: which element of a meter paints its segments, and which other `svg` the loading screen has.

## Not automatable

- Whether the icon of the action reads well beside the drawing: the tests see that it is there for 2 s, not how it looks.
