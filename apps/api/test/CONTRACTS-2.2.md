# Contracts for both tracks – story 2.2

What the two tracks of story 2.2 share: «Cada Miembro adopta su primer Huevo y lo ve nacer», E02-REQ-28 to 60, 136 and 137. The rules are in `arch-epic-cuidar-un-carogotchi.md` (AD-40 to AD-49), the shapes in its `contract.yaml` and the texts in `EXPERIENCE.md`. The test track does not read `src`. The rules of care are in [CONTRACTS-2.1.md](../../../packages/rules/test/CONTRACTS-2.1.md).

- **PINNED**: not written in the design in so many words. This file fixes it so that both tracks agree. It was decided during the build and the product owner has yet to review it.
- **OPEN**: a question without an answer. Do not assert it either way.

The contract commit has the migrations, the schemas, the policy, the store (guards and facts) and the four routes, which answer `internal`. The web has its API client and a step «hatch» that nothing leads to.

## Where things are

| Need                                                       | Import                                                                                       |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Request and response schemas                               | `@caromagotchi/contracts/carogotchi`                                                         |
| Types of fact and their payloads                           | `@caromagotchi/contracts/activity`                                                           |
| A Carogotchi in any state, an egg with its meter full      | `seedCarogotchi(memberId, columns)`, `seedReadyEgg(memberId)` from `../support/carogotchis`  |
| The grant of an adoption, the use of a day                 | `seedAdoptionGrant(memberId, carogotchiId)`, `seedUsage(memberId, count, at?)`, same file    |
| The Activity by `seq`, with its payload read               | `facts()`, same file                                                                         |
| The four calls, with a new `commandId` unless one is given | `listMine`, `adopt`, `takeCare`, `hatch`, `newCommandId`, same file                          |
| The adoptable Species and the 400 of `care.json`           | `SPECIES`, `DAILY_MAX`, same file. No test writes a Species id                               |
| Guards and facts of the store                              | `guards.versionIs('carogotchis', …)`, `guards.usageBelow`, `newFact` from `../support/seams` |
| The seed of the requests                                   | `buildApp({ seed })` with `TestSeed` from `../support/clock`; 0 unless changed               |
| Another command between a read and its batch               | `hookedStore` from `../support/store-hooks`                                                  |
| Browser: an egg, a warm egg or a newborn for a Member      | `givePet(name, { warmth?, name? })` from `e2e/support/database.ts`                           |
| Browser: as if never adopted; the 400 commands of today    | `takePetAway(name)`, `reachDailyLimit(name)`, same file                                      |

New API tests go in `apps/api/test/adoption/`, which Vitest already includes, and the browser tests in `e2e/specs/adoption.spec.ts`. `resetDatabase`, `removeFamily` and `removeProfiles` already empty the new tables. They are the only ones that take the triggers of `activity` away, and they put them back in the same command.

`seedCarogotchi` writes no grant: with `canAdopt` in play, add `seedAdoptionGrant`. To retire an owner, `retiredByAdmin(world, memberId)` from `../support/retirement` sends the real command of E01 story 1.3.

## Routes

| Method and path                    | Action                 | Request              | Answer                         |
| ---------------------------------- | ---------------------- | -------------------- | ------------------------------ |
| `GET /api/carogotchis`             | `carogotchis.listMine` | –                    | 200 `myCarogotchisSchema`      |
| `POST /api/carogotchis/adopt`      | `carogotchi.adopt`     | `adoptRequestSchema` | 201 `carogotchiResponseSchema` |
| `POST /api/carogotchis/{id}/care`  | `carogotchi.care`      | `careRequestSchema`  | 200 `careResponseSchema`       |
| `POST /api/carogotchis/{id}/hatch` | `carogotchi.hatch`     | `hatchRequestSchema` | 200 `carogotchiResponseSchema` |

`GET /api/carogotchis` says whose list it is in `memberId`, and `adopt` sends in `memberId` the profile that the screen shows. If the session is of another by then, `adopt` answers `forbidden` and saves nothing: two tabs of one browser share the session.

Requests are strict; responses ignore unknown keys (AD-44). `Me` does not change. `actions` comes in all four, because only the owner calls them.

### Order of the refusals

1. Foreign `Origin`: `forbidden`. Invalid body: `validation_failed`, also for somebody without a session.
2. No session: `unauthenticated`. Temporary PIN: `forbidden`.
3. The Carogotchi does not exist, its id is malformed or its owner is retired: `not_found`. It is of another, whatever the role of the caller: `forbidden`.
4. A receipt with this `commandId`. Same request: the saved status and body, with the original `serverNow`, also over the daily limit. Another request: `validation_failed` with `['commandId']`.
5. The rule: `state_changed` with `{ reason }`.
6. The daily limit: `daily_limit_reached`. It comes after the rule, so who has already adopted reads `already_adopted` even over the limit.

A refusal of steps 5 and 6 saves no receipt, no fact and no use of the day. Steps 1 to 3 change nothing at all; from step 4 the session and the pass are renewed.

| Command | `reason`                                                                                   |
| ------- | ------------------------------------------------------------------------------------------ |
| `adopt` | `already_adopted`                                                                          |
| `care`  | That of `applyCare`. For an egg: `not_needed` with the meter full; `egg` for the other six |
| `hatch` | `not_egg`, then `not_ready`                                                                |

### What each command saves

One batch each, or nothing:

| Command | Rows                                                                                                                                    | Facts, in order                     |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `adopt` | `carogotchis` (`newEgg`, `version` 1), `grants` (`adoption:{memberId}`, `delivered`), `members.version + 1`, `daily_usage + 1`, receipt | `egg.granted`, `carogotchi.adopted` |
| `warm`  | `carogotchis` (`warmth + 1`, `last_warmed_at`, `version + 1`), `daily_usage + 1`, receipt                                               | `care.performed`                    |
| `hatch` | `carogotchis` (`baby`, `name`, `hatched_at`, `version + 1`), `daily_usage + 1`, receipt                                                 | `carogotchi.hatched`                |

The columns of each fact are in the design, «Columnas que rellena cada hecho». `occurred_at` is `max(now, last_updated_at)`, `clan_day` is that of `occurred_at` and `recorded_at` is `now`.

Receipts: `request_hash` is the SHA-256, in hexadecimal, of `action + "\n" + (id of the route or "") + "\n" + canonical JSON of the validated body`, with its keys in order. `response` is the JSON of the body.

`care` has its generic path for the seven actions here. Its acceptance tests for anything but an egg belong to story 2.3.

### Pinned

| Behaviour                         | PINNED                                                                                                         |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Species of the adoption           | `adoptionSpeciesIds[seed mod length]`. E05 only adds ids to `clan.json`                                        |
| Seed                              | `Seed { next(): number }`, an unsigned integer of 32 bits, read once per request and the same in every attempt |
| Facts of one batch                | Their `seq` follows the order in which the command lists them, one by one                                      |
| `Resource` of a Carogotchi        | `{ carogotchiId, memberId, familyId, version }`. The design leaves out the id, which the command needs         |
| Same `commandId` in two routes    | The action is part of the hash, so the second one answers `validation_failed` with `['commandId']`             |
| Same `commandId` from two Members | Two different commands: the receipt is of the Member                                                           |
| The name in a repeated `hatch`    | It is hashed once normalised: `Brote` and `Brote` are the same request                                         |
| An unknown `species_id` in a row  | `internal`: `speciesById` throws. No route can leave one                                                       |

OPEN: what a Member reads who has more than 50 Carogotchis. No route of E02 gives a second one.

## Races

With `hookedStore`, and the real store for two requests at once:

| N.º of the design | Between the read and the batch                   | Expected                                                                                                                    |
| ----------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| 1                 | Another `warm`                                   | Both count, two facts; with one segment left, the loser reads `not_needed`                                                  |
| 2                 | The same `commandId`, delivered twice            | One effect and two equal answers, for `adopt`, `warm` and `hatch`, also if the twin is saved after the look for the receipt |
| 4                 | Another adoption with its own `commandId`        | One egg, one grant, two facts; the loser reads `already_adopted`                                                            |
| 5                 | The owner is retired                             | `unauthenticated` and nothing saved, against the real `member.retire`                                                       |
| 6, 14             | Another `hatch`, or a `warm` before a `hatch`    | `not_egg` for the second birth; the `hatch` that follows a `warm` is applied                                                |
| 12                | A fact with an id already taken                  | `conflict` after 3 attempts and nothing saved                                                                               |
| 16                | A command of an administrator on the same Member | Both are applied                                                                                                            |
| –                 | The use of the day goes from 399 to 400          | `daily_limit_reached` and nothing saved                                                                                     |

## Screens

Casa keeps its `h1` «Casa», which since this story is only for screen readers: the header shows whose it is (PINNED). Existing browser tests wait for that heading.

| Screen or state        | What is on it, by role and `LABELS`                                                                                                                                                                                     |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header                 | Button `me`. Beside it, as plain text: the name of the Member without a Carogotchi, `egg` with an egg, the name of the newborn after hatching                                                                           |
| Loading                | `loading`; after 10 s, or on failure, `retry`. No nest before the answer                                                                                                                                                |
| Without a Carogotchi   | `img` named `nestAlt` and button `adopt`. No meter and no key                                                                                                                                                           |
| Egg                    | `img` named `eggAlt(n)`, `meter` named `warmth` with `aria-valuenow` n, `aria-valuemin` 0, `aria-valuemax` 5 and `aria-valuetext` «n de 5», and button `warmth`. No other key                                           |
| Egg that is ready      | The same with n = 5, button `aboutToHatch` between the meter and the key, and the key `warmth` with `aria-disabled="true"`: touching it says `alreadyWarm` and sends nothing                                            |
| Hatching (full screen) | `h1` `nameIt`, `img` of the egg, textbox `petName`, button `ready`, button `back`. An invalid name: `invalidName` and nothing is sent. While it is sent, `loading`, and `ready` and `back` do not work                  |
| Newborn                | Casa with `img` named `babyAlt(name)` and the message `hello(name)`. No meters or keys until story 2.3 (PINNED)                                                                                                         |
| Command that fails     | `actionFailed` and `retry`, which sends the same `commandId`. Also for `conflict`, `internal`, a lost answer and one that takes 10 s. What was written stays                                                            |
| `state_changed`        | Casa reads again and says: `already_adopted`, `alreadyAdopted`; `not_needed` and `cooling`, `alreadyWarm`; `not_egg`, `alreadyBorn`; `egg` and `not_ready`, `hasChanged`. From the hatching screen it goes back to Casa |
| `daily_limit_reached`  | `dailyLimit`, without `retry` (PINNED). The next touch is a new `commandId`                                                                                                                                             |
| Session over           | The same as in the other screens with a session                                                                                                                                                                         |

- An answer of another Member, an empty list included, is never shown: Casa finds out again whose session it is.
- Messages are in a polite live region. Each change of the meter is announced there as «Calor, n de 5» (PINNED).
- Tab goes through «Yo», the main button if there is one and the key, in the order in which they are seen. A refresh does not move the focus.
- Casa reads again when the page gets the focus back and every 60 s while visible, with `X-Refresh: auto`. It drops an answer with a lower `version` or, with the same one, a lower `serverNow`.
- With less motion, hatching is two still images: the egg for 300 ms and the baby for 1 s (PINNED). Otherwise four of 300 ms each, once, after the answer.
- A message in Casa stays until the next thing that the person does; a refresh does not take it away (PINNED).
- «Yo» works while a command has no answer (PINNED).
- While Casa has nothing to show it is the screen of «Carga inicial», which has no heading.
- There is no tab bar. `:root` has the 16 colour variables of `DESIGN.md`.
- The egg is plain cream with a band of moss, never with spots.

## Browser tests

Every test runs on a Member of its own, in a Family that it creates and removes; «Olivo Ocho» is free. Those from «Olivo Tres» to «Olivo Siete» and «Olivo Nueve» are taken here or by E01 story 1.3. No test leaves facts of the clan admin, whose profile the other files share.

`@ci`: adopting, warming five times and hatching with a name, at 360 px (E02-REQ-60); and care of the Carogotchi of another through the API, which answers `forbidden`. Everything else is untagged.

`entry.spec.ts` asserts `LABELS.adopt` on Casa, and the label of the provisional Casa is gone. The journey of the clan admin ends on the nest, so no test may leave that profile with a Carogotchi.

The browser tests of story 2.2 find things as follows. The implementation has to meet them:

- A message may carry an icon hidden from assistive technology, and results and reasons are also in an element with `aria-live="polite"`, `role="status"`, `role="log"` or `<output>`.
- The provisional drawings are inline SVG of `<rect>` with the colour variables, so that their colours can be read.
- A control that is not available has `aria-disabled="true"`. «Listo» and «Atrás» may use it or `disabled` while the birth is sent.
- Each lit segment of «Calor» shows the `ink` square of `DESIGN.md`: the test counts `ink` pixels of the meter.
- «Menos movimiento» is `localStorage` `less-motion` = `true`, as in story 1.2.

## Requirement → tests

API files are in `apps/api/test/adoption/` unless another folder is given; «browser» is `e2e/specs/adoption.spec.ts`.

| E02-REQ | Where                                                                 |
| ------- | --------------------------------------------------------------------- |
| 28      | `schema`                                                              |
| 29      | `schema`, `node/activity-triggers-file`                               |
| 30      | `store`                                                               |
| 31      | `list-and-adopt`, `warm-and-hatch`                                    |
| 32      | `receipts`, `warm-and-hatch` («the commandId»), `schema`              |
| 33      | `receipts`, `daily-limit`, `races`                                    |
| 34      | `receipts`                                                            |
| 35      | `store`, `node/receipt-clean-up`                                      |
| 36      | `list-and-adopt`                                                      |
| 37      | `list-and-adopt`, `races`                                             |
| 38      | `list-and-adopt`, `daily-limit`, `races`, browser («a second device») |
| 39      | `list-and-adopt`, `species-draw`                                      |
| 40      | `warm-and-hatch`, `races`                                             |
| 41      | `warm-and-hatch`, `daily-limit`, `races`                              |
| 42      | `warm-and-hatch`, `races`                                             |
| 43      | `warm-and-hatch`, browser («a name that is not valid»)                |
| 44      | `warm-and-hatch`, `races`                                             |
| 45      | `warm-and-hatch`, `races`                                             |
| 46      | `access`, browser (`@ci`)                                             |
| 47      | `access`, `races`                                                     |
| 48      | `access`, browser (`@ci`)                                             |
| 49      | `list-and-adopt`, `packages/contracts/src/carogotchi.unit.test.ts`    |
| 50      | `logs`                                                                |
| 51      | `access`, `entry/all-routes`                                          |
| 52      | `receipts`, `races`, browser                                          |
| 53      | browser (journey, 320 px)                                             |
| 54      | browser (journey, «Casa», offline, 320 px), `list-and-adopt`          |
| 55      | browser (journey, «Atrás», offline, 320 px)                           |
| 56      | browser («… that fails», 10 s, offline)                               |
| 57      | browser (journey, «keyboard and screen reader»)                       |
| 58      | browser («less motion»)                                               |
| 59      | browser («Casa»)                                                      |
| 60      | browser (journey, `@ci`)                                              |
| 136     | `list-and-adopt`, `warm-and-hatch`, `store`, `daily-limit`, `races`   |
| 137     | `daily-limit`, `races`, browser («the daily limit»)                   |

## Not asserted

Nothing here is settled by a document, so no test asks for one answer:

- What a Member with more than 50 Carogotchis reads (OPEN above).
- The reason that a `warm` reads when a birth happens at the same instant: `not_needed` or `not_egg`.
- Where the focus goes after each command and on the naming screen: only that it is not lost.
- The place of the pet screen in the focus order, and whether it takes the focus in E02.
- The fields that `validation_failed` names for a key too many.
- The text after `cooling`: no Species of E02 waits between two warms.
- Which screen shows «Por hoy ya está» after «Listo».
- What each image of the birth with motion looks like: only how long the egg and the baby are seen.
- `loadVisibleCarogotchi`, `listCarogotchisOf` and `readCarogotchi` directly: the routes cover the first, and the other two belong to story 2.3.

## Not testable here

- E02-REQ-28 and 29 on a remote D1: the first deploy to `preview` applies the migrations.
- UJ-1 on a real phone, Safari included: a person, on `preview`.
- E02-REQ-35: the statement is in the design, «Limpieza», until E01 story 1.6 creates the weekly clean-up. An API test runs it over seeded receipts; that the weekly job runs it belongs to 1.6.
- E02-REQ-57: what a screen reader actually says, on a real phone.
- E02-REQ-58 and the drawings: that they look like `DESIGN.md` and that the birth reads well. A person judges it.
