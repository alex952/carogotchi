# Contracts for the three tracks – story 5.2

What the tracks of story 5.2 share: «Las rachas y los hitos conceden Huevos nuevos», E05-REQ-25 to 54, 80 and 81. The design is `arch-epic-coleccion-y-carodex.md` (AD-72, AD-73, AD-75, AD-76 and AD-78), the shapes are in its `contract.yaml`, the texts in `EXPERIENCE.md` and the anatomy in `DESIGN.md`. The decisions D-E05-01 to D-E05-56 of the epic hold here. The contracts of earlier stories, up to [CONTRACTS-5.1.md](./CONTRACTS-5.1.md) with its rulings, still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` or `packages/rules/src` beyond what this file names.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree. It was decided during the build and the product owner has yet to review it.

Of 5.3 and not of this story: the Carodex, its tab, `newSpecies`, «¡Nueva especie!», the line of the streak, the signs of rarity, `okr4` and every change of the metrics. `effectiveStreak` and `nextEggAt` are written and tested here, and nothing uses them until then. Of E07: eggs of friendship. **No screen of this story says how long the streak is.**

**Decided by the product owner on 2026-12-29:**

- **Text at 200 % is no longer a requirement for new work** (D-E05-47). No rule and no test of this story is about it. The tests of earlier stories that have it stay as they are and are not extended. The sizes that count are 360×740, 320×480 and 1280×800, and forced colours.
- **One that rests gets a badge of its own** (D-E05-48), because «Z» also says asleep. It is a deckchair with a parasol, approved on 2026-12-29. Here it is «the resting badge», `BADGE_REST`. No test compares its drawing or calls it «Z» (ruling 9).

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track           | Files                                                                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API + rules** | `packages/rules/src/**`, `packages/content/src/**`, `packages/contracts/src/**`, `apps/api/src/**`, each with its `*.unit.test.ts`                                   |
| **Web**         | `apps/web/**`                                                                                                                                                        |
| **Tests**       | `packages/rules/test/**`, `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                       |
| **Nobody**      | `apps/api/migrations/**`, `apps/api/vitest.config.ts`, every `package.json`, `pnpm-lock.yaml`, and what the next table calls complete: a change to them is escalated |

## What this commit has

| Complete: it only changes by escalation                                                                                            | Without logic: the body throws `not implemented`                                     |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `0011_streaks.sql`                                                                                                                 | The seven functions of `packages/rules/src/streak.ts`                                |
| The eight Species, `species.ts`, the Species schema, `adoptionSpeciesIds` and `streakEggDays`                                      | `streakOfCare`, `streakReactivation` (`apps/api/src/features/collection/streaks.ts`) |
| `contracts/src/collection.ts`, the `egg` entry of `granted`, `pendingEggs`, `already_claimed`, the closed `reason` of the fact     | `dueEggGrant` (`apps/api/src/features/collection/eggs.ts`)                           |
| `versionIs` of `streaks` and `statusIs` of `grants`                                                                                | `claim` (`apps/api/src/features/care/home.ts`)                                       |
| `carogotchiId: string \| null` in `newFact`                                                                                        |                                                                                      |
| The route `claim`, its action and its rule, `Resource.grantId`, `loadEggGrant` and `listPendingEggs` (`features/grants/grants.ts`) |                                                                                      |
| `claimEgg` of `apps/web/src/features/home/home-api.ts`; `winsOf`, which leaves the eggs out                                        |                                                                                      |
| The seeds of «Seeds and time» and the `LABELS` of story 5.2                                                                        |                                                                                      |

**Already true:** a first egg is one of the three common Species, by `seed mod 3`; the list and `claim` find the eggs that wait.

**Present in the types and not obeyed yet:** no care writes the streak, no care and no growth gives an egg, and reactivating does not move the streak (API); no screen shows an egg that waits or a prize (web).

`claim` answers `internal`, so it is in `PENDING` of `families/unimplemented-routes.test.ts`. The test track empties that list; it is red there until the merge. As in 5.1, nothing else is left red: the tests to write are listed here and none is in the repository yet.

## Data and content

```sql
CREATE TABLE streaks (
  member_id TEXT NOT NULL PRIMARY KEY REFERENCES members (id),
  current INTEGER NOT NULL CHECK (current >= 0),
  best INTEGER NOT NULL CHECK (best >= 0),
  last_day TEXT,
  version INTEGER NOT NULL
) STRICT;
```

Nobody has a row until their first care after the deploy, whatever they did before (E05-REQ-81). Only `features/collection` writes `streaks`; only `features/grants` writes `grants`, so the SQL that grants and delivers an egg goes there (a scan checks it). `collection` does not import `care`.

The order of the catalogue is `musguin`, `nubelo`, `rocalin`, `chispin`, `caracola`, `lunilla`, `trenzo`, `farolete`. The web takes names and rarity from `@caromagotchi/content/species` (`species`, `findSpecies`), never from `content/data`. No code names a Species.

## Rules of the streak

A day is the text `YYYY-MM-DD` of the Clan. The arithmetic is that of the Gregorian calendar with integers: no `Date`, no hours, no time zone. The API gives `clanDay(now)`, with the `now` of the request.

| Function                                    | What it gives                                                                                                                                                                      |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `previousDay(day)`                          | The day before                                                                                                                                                                     |
| `daysBetween(from, to)`                     | Days from one to the other; negative if `to` is earlier                                                                                                                            |
| `shiftDay(day, days)`                       | That many days later; earlier with a negative number                                                                                                                               |
| `recordCareDay(state, today)`               | With `today <= lastDay`, the same state and `changed: false`. Otherwise `current + 1` if `lastDay` is the day before, and 1 if not; `lastDay = today`; `best = max(best, current)` |
| `isStreakEggDay(current, bestBefore, days)` | `current === first` with `bestBefore < first`, or `current` a multiple of `every`. `bestBefore` is the `best` **before** this care                                                 |
| `effectiveStreak(state, today)`             | `current` if `lastDay` is the day before or later; otherwise 0                                                                                                                     |
| `nextEggAt(current, best, days)`            | `first` while `best < first`; then the next multiple of `every` over `current`, which is that of `effectiveStreak`                                                                 |

**What counts.** Every command that leaves `care.performed`: `warm` of an egg, `feed`, `clean`, `play`, `sleep` and `heal`, with an item or without. `wake`, hatching, growing, naming, resting, coming home and claiming do not. Neither does a refused care. It is one streak for each Member, whichever Carogotchi they care for.

**What breaks it.** One whole Clan day without a care. Nothing says so: no fact, no message, no red (E05-REQ-53). The next care starts at 1.

### Worked examples

| Days with a care, from the first | Eggs, on which day                  |
| -------------------------------- | ----------------------------------- |
| 56 in a row                      | 3, 7, 14, 21, 28, 35, 42, 49 and 56 |
| 3 yes and 1 no, for 56 days      | Only the first 3                    |
| 6 yes and 1 no, for 56 days      | Only the first 3                    |
| 1 to 7, not the 8th, 9 to 15     | 3, 7, and 15, which is a second 7   |
| 1 and 2, not the 3rd, 4 to 6     | 6, the first time that it gets to 3 |

| `nextEggAt(current, best)` | (0, 0) | (2, 2) | (0, 2) | (0, 3) | (3, 3) | (6, 6) | (7, 7) | (13, 13) | (14, 14) |
| -------------------------- | ------ | ------ | ------ | ------ | ------ | ------ | ------ | -------- | -------- |
|                            | 3      | 3      | 3      | 7      | 7      | 7      | 14     | 14       | 21       |

| `previousDay` of                                       | Is                                                     |
| ------------------------------------------------------ | ------------------------------------------------------ |
| `2027-02-01`, `2027-03-01`, `2028-03-01`, `2028-01-01` | `2027-01-31`, `2027-02-28`, `2028-02-29`, `2027-12-31` |
| `2027-03-29`, `2027-03-28`, `2027-11-01`, `2027-10-31` | `2027-03-28`, `2027-03-27`, `2027-10-31`, `2027-10-30` |

| Care at (UTC)                                                 | Clan day                           | Streak                             |
| ------------------------------------------------------------- | ---------------------------------- | ---------------------------------- |
| `2027-03-27T22:30Z`, `2027-03-27T23:30Z`, `2027-03-28T22:30Z` | 27, 28 and 29 of March             | 1, 2 and 3: that 28 lasts 23 hours |
| `2027-10-30T22:30Z`, `2027-10-31T22:30Z`, `2027-10-31T23:30Z` | 31 of October twice, 1 of November | 1, 1 and 2: that 31 lasts 25 hours |

### Coming back from a retirement

`n = daysBetween(clanDay(retired_at), clanDay(now))` and `last_day = shiftDay(last_day, n)`, in the batch of the reactivation, with `versionIs` of `streaks` and `version + 1`. With `n` of 0 or less, without a row or with a `last_day` that is null, the batch has nothing of the streak. Its guard and its statement go after those of the Carogotchis (ruling 12). `current` and `best` do not change, and retiring touches nothing.

Retired on `2027-03-27` and back on `2027-04-01`, so `n` is 5:

| Last care  | `last_day` then | The next care                                                |
| ---------- | --------------- | ------------------------------------------------------------ |
| On `03-27` | `04-01`         | On `04-01` changes nothing: that day counted. On `04-02`, +1 |
| On `03-26` | `03-31`         | On `04-01`, +1                                               |
| On `03-20` | `03-25`         | On `04-01`, 1: it was broken and does not come back to life  |

## Winning an egg

| Occasion                                 | Key in `grants`               | `reason` |
| ---------------------------------------- | ----------------------------- | -------- |
| The care that makes the streak 3, 7, 14… | `streak:{memberId}:{clanDay}` | `streak` |
| The growth of a Carogotchi               | `evolve-egg:{carogotchiId}`   | `evolve` |

- **Once.** The key is read first with `grantedKeys`. If it is there, there is no egg, no draw and no fact. If another command takes it before the batch, the unique key refuses the batch and the attempt starts again.
- **The Species** is drawn when the egg is granted, never when it is claimed: `pick` over the Species of `origin` `normal` that are not retired, in the order of the catalogue, with their `drawWeight` (24, 24, 24, 11, 11 and 6). Repeated ones are fine.
- **The seed** is the one that is left after the draws of the items: `seed` of `ItemGrants`. The order is item of `careDay`, item of `playDay`, item of the milestone, egg. A draw that does not happen does not advance it.

| Seed of the request | Egg without an item before | After one item | After two items |
| ------------------- | -------------------------- | -------------- | --------------- |
| 0                   | `musguin`                  | `musguin`      | `rocalin`       |
| 23                  | `musguin`                  | `lunilla`      | `caracola`      |
| 72                  | `chispin`                  | `musguin`      | `nubelo`        |
| 99                  | `lunilla`                  | `lunilla`      | `caracola`      |

Tests work the Species out with `pick` and `nextSeed` over the content, not with these names.

- **The row**: `kind` `egg`, `status` `pending`, the Species in `content_id`, `carogotchi_id` and `delivered_at` null, `clan_day` and `created_at` of `now`, `version` 1.
- **The fact** `egg.granted`: actor and owner are the Member, `carogotchi_id` null, `origin` `normal`, `{ speciesId, reason }`, and the `occurredAt` of the other facts of the command. It is **the last fact**.
- **The answer**: `{ kind: "egg", grantId, speciesId, reason }` in `granted`, after the items. A command gives at most one egg, and the same `commandId` answers the same one.
- **There is no room to look for**: an egg is granted with the house full too, and never expires (D-E05-07).
- The limit of the day is checked last, so a care refused by it leaves the streak alone.

### The batch

| Part       | `care`                                                                                                                                             | `evolve`                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Guards     | `memberActive`, `versionIs` of the Carogotchi, the item that is spent, `versionIs` of `streaks` if there is a row and the day is new, `usageBelow` | Those of before: `memberActive`, `versionIs`, `usageBelow`                     |
| Statements | Carogotchi; item spent; each item won with its stack; streak; grant of the egg; use of the day; receipt                                            | Carogotchi; item won with its stack; grant of the egg; use of the day; receipt |
| Facts      | Those of before and `egg.granted`                                                                                                                  | Those of before and `egg.granted`                                              |

The first care of a Member inserts their row without a guard: the primary key decides, and the store already tries again. A second care of the same Clan day adds nothing to the batch of E04.

## Bringing it home

`POST /api/eggs/{id}/claim`, action `egg.claim`, body `{ commandId }`, where `{id}` is the `grantId`. 201 `{ serverNow, carogotchi }` with the new egg in the view of its owner: `stage` `egg`, warmth 0, `version` 1. Idempotent as the rest: the same `commandId` answers the saved 201, and with another body or route `validation_failed` with `fields: ["commandId"]`. An unknown key is `validation_failed`. A refusal saves no receipt.

| Who asks, and about which                                                                                                            | Answer            |
| ------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| Without a session                                                                                                                    | `unauthenticated` |
| With a temporary PIN                                                                                                                 | `forbidden`       |
| An id that does not exist or is malformed, the grant of an item, an egg of another Member or of a retired one, **whatever the role** | `not_found`       |
| Their own egg                                                                                                                        | What follows      |

Their own egg: `state_changed` with `already_claimed` (not `pending`), then `home_full` (`homeMax` or more at home, eggs included), and then `daily_limit_reached`. The grant of the adoption is an egg already at home: `already_claimed`.

| Part       | `claim`                                                                                                                                                                                               |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guards     | `memberActive`, `statusIs` of `grants` `pending`, `carogotchisAtHomeBelow { max: homeMax }`, `usageBelow`                                                                                             |
| Statements | The Carogotchi, from `newEgg` with the Species of `content_id`; the grant, `delivered` with `carogotchi_id`, `delivered_at` and `version + 1`; `members.version + 1`; the use of the day; the receipt |
| Facts      | `carogotchi.adopted`, and no `egg.granted`: it was granted before                                                                                                                                     |

It counts as one of the 400 commands of the day and is not a care. An egg whose Species was retired after it was granted can be claimed. `canAdopt` does not change.

`GET /api/carogotchis` gains `pendingEggs: [{ grantId, speciesId, reason }]`: those of the Member that wait, by `created_at` and `id`, 50 at most. It is always there. `GET /api/members/{id}/carogotchis` says nothing of them, not even to oneself.

### Two commands at once

| Between the read and the batch                                            | Expected                                                                         |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 10 `claim` of 10 eggs, or `claim` and `come-home` mixed, with one place   | Exactly one accepted and the rest `home_full`; 3 at home                         |
| The same egg from two devices                                             | One 201 and one `already_claimed`; one Carogotchi                                |
| The same `commandId`                                                      | The answer saved                                                                 |
| A `rest` of another one, before a `claim` with one place                  | Both applied; `members.version` goes up by 2                                     |
| Two first cares of the day on two Carogotchis, on a day that gives an egg | Both applied, the day counts once, one egg, in the answer of the one that won    |
| The same without a row in `streaks`                                       | The second repeats because of the primary key; one row, `current` 1, `version` 1 |
| Two `evolve` of the same one                                              | One accepted and one `not_baby`; one egg                                         |
| The key of the egg is taken in each attempt                               | `conflict` after three, and nothing saved, the streak included                   |
| The owner is retired, before a `claim` or a care that gives an egg        | `unauthenticated` and nothing saved; the egg of the `claim` still waits          |
| A `claim`, before the batch of the retirement                             | The retirement goes through; the egg stays, and coming back is right             |
| Cares of two days saved the other way round                               | The care of the earlier day is applied and leaves the streak alone               |

Local D1 runs one batch at a time, so no race shows that `bumpMember` is missing: assert that `members.version` goes up by exactly 1.

## Seeds and time

**API.** `TestClock` and `TestSeed` of `phone.app` are the only clock and the only draw. A day more is `clock.advance(DAY)`; for a date such as `2027-03-28`, advance the clock by the difference **before** signing in, with `setUp` of `care-retirement/setup.ts`, whose sessions are of the instant of its clock. Fourteen real days are a care on each; to start from a longer streak, seed it.

**Fixture ruling (D-E05-41, extended by D-E05-55).** Every Carogotchi of `seedCarogotchi` and of those built on it comes with:

- `evolve-egg:{id}` granted and delivered, so growing gives no egg: `forgetEvolveEgg(id)` takes it away;
- a streak of 1 whose last day is that of `TEST_NOW`, so a care on that day adds nothing to its batch: `seedStreak(memberId, { current, best?, last_day })` puts another in its place, and `forgetStreak(memberId)` none.

With both, **every test of an earlier story keeps its exact lists of guards, statements, facts and `granted`**. It was checked on 2026-12-29 with a whole implementation of this file, since thrown away: the 5062 API tests gave the same, but for `PENDING`. One that breaks is a fault of the API track, not of the test. A Carogotchi that is adopted or claimed through the API has neither.

`seedPendingEgg(memberId, { reason?, content_id?, created_at? })` leaves an egg that waits, and `claimEgg(phone, grantId)` brings it home.

**Browser.** No test moves the clock of the server or chooses the seed, and none waits for a day. The helpers of `e2e/support/database.ts` write what the days would have left, after `givePet` or `givePets`, which forget it:

- `giveStreak(name, days, best?)`: has cared that many days in a row up to **yesterday** of the Clan. With 2, the next care gives an egg; with 6, too; with 3, it does not.
- `giveEggs(name, [{ reason?, speciesId? }])`: eggs that wait, in that order. Returns their `grantId`.
- `givePet(name, { givesEgg: true })`: it gives its egg when it grows. Without it, none, so no earlier test finds a prize.
- `speciesId` of a `PetSeed` or of an egg: for a test about the drawing. Read the ids from the content.

An adoption through the screen gives any of the three common Species: compare its drawing with the answer of the server and never with `SPECIES`.

## Web

### What is known of the eggs that wait

`Known` keeps `pendingEggs` of the newest list (by `serverNow`). An accepted `claim` takes that egg out at once and puts the new one at home, and a list read before it does not bring it back. After every answer with an egg, and after every `claim`, accepted or refused, the web reads `GET /api/carogotchis` again with `X-Refresh: auto`.

**The house is full** when those at home are `homeMax` or more. While no list has said it, it is not full, and the server decides.

**The text of a full house** (`homeFullForEgg`), in the prize and in «Todos»: `sendOneToRest` if there is an adult at home and at least two at home that are not eggs; otherwise `waitUntilGrown`. An adult and a baby: the first. An adult and two eggs, or three without an adult: the second. «A casa» keeps `homeFull` of 5.1.

### «Todos»

- **The strip shows also with one Carogotchi and an egg that waits** (D-E05-27), with the layout of 5.1.
- **The gift mark** (`GiftDot`) is on «Todos», at its upper right corner, still, while an egg waits. The button is then named `allPetsNews`; its seen text does not change, and nor do its size or its place. It is not the mark of Mochila, and seeing the sheet does not turn it off: only the last egg does.
- **`waitingEggs`** is the third group, after «Descansando», and is not there when it is empty. A list named by its heading, from the oldest to the newest.
- **Each row**: the egg of its Species ×2, still, hidden from a screen reader and without a badge (PINNED); «Huevo», and under it `becauseStreak` or `becauseGrown`, or no line with a reason that this web does not know; and the button «Traer a casa», named `claimEgg(n, total)`. Neither its text nor its name says the Species.
- **It does not ask**, looks ready with the house full too, and takes no touch in the first 400 ms of the sheet nor in the 400 ms after the row of another one has gone, because it has come home, was already claimed or is not found (D-E05-53, ruling 5): the next one takes its place under the finger.

| What happened                                                  | What is read, inside the sheet                               | Focus                                  |
| -------------------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------- |
| It has come home                                               | `eggAtHome`                                                  | The button of its row in «En casa»     |
| `home_full`                                                    | `sendOneToRest` or `waitUntilGrown`                          | The button that was touched            |
| `already_claimed`                                              | `alreadyClaimed`                                             | «Cerrar»: its row has gone             |
| `not_found`, with the list still of the same Member (D-E05-38) | `hasChanged`                                                 | «Cerrar»                               |
| A reason that this web does not know                           | `hasChanged`                                                 | The button, or «Cerrar» if it has gone |
| `daily_limit_reached`                                          | `dailyLimit`                                                 | The button that was touched            |
| 10 s without an answer, a fault, `conflict`                    | `actionFailed` and `retry`, which sends the same `commandId` | `retry`                                |

If the list is of another Member, the web starts again, as everywhere. The rest is as in 5.1: while it waits its button is sunken, the others are disabled and the sheet does not close; without a connection the buttons are disabled; the sheet stays open after everything. Bringing an egg home from here does not change the one on the screen (ruling 2 of 5.1).

### The prize, «¡Huevo nuevo!»

A step of its own with the whole window and without the bar. `main` is named `newEgg`, its title. From top to bottom:

1. The title.
2. `pet-screen` by day with the egg of its Species in `wobble`; with less motion, its first frame. The drawing is named `egg` («Huevo»), without a warmth: there is no Carogotchi yet (PINNED).
3. `becauseStreak` or `becauseGrown`, from `reason` of the entry of `granted`; no line, and no gap, with another reason.
4. With the house full, the text of a full house in a `card`.
5. The main button: `seeEgg`, or `myPets` with the house full.
6. `later`.

There is no «Atrás» on the screen: `later` is it. Esc and the back of the browser do the same as `later`.

**When it opens.**

- **From a care in Casa**: when its animation ends or, with less motion, with the answer. From the answer until then the keys, the meters, the name, the strip, «Todos», the drawing, «¡Está creciendo!» and «¡Va a nacer!» do nothing and look as always (D-E05-50, rulings 1 and 7). Whoever leaves Casa in that time gets no prize: the egg waits (D-E05-29). With «Cambiar nombre» open, the prize waits until it closes.
- **From a growth**: after «¡{nombre} ha crecido!». Both «¡Vale!» and back go on to it (D-E05-51).
- **From «Usar» in Mochila**: with the answer, when the question and the sheet have closed (D-E05-28).
- **An answer that nobody waits for**, with that screen closed: no prize. In any screen the list is read again, so the mark is on «Todos» when Casa shows it.
- **After 10 s without an answer** Casa or Mochila offer `retry`. If the answer comes late, only the list is read again; the prize opens when `retry` gets the answer (D-E05-54).
- It opens once. A reload, or forward in the history, does not bring it back.

**What it does.**

| Touch or answer                             | What happens                                                                                                               |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `seeEgg`, accepted                          | Casa with the new egg on the screen, from Mochila too. Nothing says so                                                     |
| `home_full`                                 | The screen changes to that of a full house, with the focus on `myPets`                                                     |
| `already_claimed`                           | Casa, which says `alreadyClaimed`. The one on the screen is the one of before                                              |
| `not_found`, still the same Member          | Casa, which says `hasChanged`                                                                                              |
| Another reason, unknown                     | The same                                                                                                                   |
| `daily_limit_reached`                       | It says `dailyLimit` there and stays, with the focus on `later`: the egg waits until tomorrow (D-E05-52)                   |
| 10 s without an answer, a fault, `conflict` | `actionFailed` and `retry` there, with the focus on `retry` and the same `commandId`. `later` works                        |
| `forbidden`, `unauthenticated`              | As in the rest of Casa                                                                                                     |
| `myPets`                                    | Casa with «Todos» open and the focus on «Cerrar». Closing it leaves the focus on «Todos»; back closes it and stays in Casa |
| `later`, Esc, back                          | Back to Casa, or to Mochila if the care was from there                                                                     |

- While `claim` waits, `seeEgg` is sunken, `later` is disabled, and neither back nor Esc does anything.
- Without a connection `seeEgg` is disabled, with the band; `myPets` and `later` work.
- **400 ms**: no button of it takes a touch in the first 400 ms, nor those of a full house in the first 400 ms after the change; they look as always. When it closes, whatever the way, the bar takes no touch for 400 ms (`holdTabs`). The keyboard is not held by the bar (D-E05-31).

**What waits behind it** (D-E05-30, D-E05-49). The messages of the command that gave the egg are not said before the prize nor over it, and neither are the items of an earlier care that were still to be told, which go before those of this one (ruling 2). They are said where it goes back to, in Casa or in Mochila: the result, if it had one («¡Ya está bien!», or any with less motion; in Mochila, always), and then each item, 3 s each. When it goes on to the new egg or to «Todos», the result is dropped, because it was about another one, and the items are kept; behind «Todos» they wait as any other message. The mark of Mochila turns on with the answer, as in E04, and so not for what is won with Mochila open (ruling 3).

**Focus.** It opens on the main button. On closing, it goes to the pet of Casa, since ruling 5 of [CONTRACTS-5.3.md](./CONTRACTS-5.3.md); to the screen after `seeEgg`, because an egg is not a control, and in Mochila; and to «Cerrar» of the sheet with `myPets`.

### Layout

- **At 360×740** everything of the prize is in view without scrolling, with the house full too. The buttons take the whole width and are 48 px high at least.
- **At 320×480** nothing scrolls until something is said, also with the house full (ruling 14), and nothing is cut. It opens with its title in view, although the focus is on a button further down.
- **At 1280×800** it has the width of the other screens, centred.
- **Forced colours**: the buttons, the card and the gift mark can be told apart.
- «Todos» keeps its rules of 5.1 with the third group: the message and `retry` whole, and the row that they are about in view.

### Texts

| Label                | Text                                                   |
| -------------------- | ------------------------------------------------------ |
| `newEgg`             | ¡Huevo nuevo!                                          |
| `becauseStreak`      | Por tu racha                                           |
| `becauseGrown`       | Por crecer                                             |
| `seeEgg`             | Ver huevo                                              |
| `later`              | Luego                                                  |
| `sendOneToRest`      | No caben más en casa. Manda uno a descansar.           |
| `waitUntilGrown`     | No caben más en casa. Espera a que crezcan.            |
| `waitingEggs`        | Huevos esperando                                       |
| `claimEgg(n, total)` | Seen: Traer a casa. Name: «Traer a casa: huevo 1 de 2» |
| `eggAtHome`          | El huevo ya está en casa                               |
| `alreadyClaimed`     | Ya lo has traído                                       |
| `allPetsNews`        | Todos, hay huevos esperando                            |

`myPets`, `egg`, `hasChanged`, `dailyLimit`, `actionFailed` and `retry` are those of before. A cold rare egg says «Ya está calentito» (`cooling`), which E02 already does.

## Tests to write

### Rules, `packages/rules/test/`

`streak.test.ts`: the examples above; every day of 2027 and 2028 against `Date.UTC`, both ways; `today` equal to and before `lastDay`; `bestBefore` 2 and 3 with `current` 3; no input is changed. `pick.test.ts`: the ten seeds of E05-REQ-28 over the content, and a retired Species out of the draw. `content.test.ts`: one of friendship with only a rarity, or only a weight.

### API, `apps/api/test/collection/`

| File                            | What it has                                                                                                                                                                                                 | E05-REQ          |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| `streak.test.ts`                | Days 1 to 14 with a care each and their eggs; a cut and no second egg of 3; twice in a day; an earlier day; each action, and `wake`; the table of hours; no row before the first care; a cut leaves no fact | 33 to 37, 53, 81 |
| `eggs.test.ts`                  | The row, the fact and the answer of both occasions, exact; the batches; the seeds with 0, 1 and 2 items before; with the house full; the same `commandId`; a key already granted; the limit of the day      | 29, 38 to 40, 80 |
| `claim.test.ts`                 | The table «Who asks» for each role; the exact batch; the reasons and their order; receipts; the limit; a retired Species; `pendingEggs`, its order and its limit of 50                                      | 41 to 44         |
| `claim-races.test.ts`           | The table «Two commands at once»                                                                                                                                                                            | 45               |
| `streak-reactivation.test.ts`   | The table of the retirement; the same Clan day; without a row; a clock behind; the batch                                                                                                                    | 46               |
| `retired-species.test.ts`       | A retired Species comes out of no egg, nor weighs, with the content replaced before the app is loaded                                                                                                       | 29               |
| `rare-eggs.test.ts`             | «Calor» before and after 240 and 480 minutes; five touches for all                                                                                                                                          | 31, 32           |
| `adoption/species-draw.test.ts` | Also with the three of the content                                                                                                                                                                          | 30               |

### Browser, `e2e/specs/eggs.spec.ts`

The Family «Olivo Veintidós», with the code `2222HMES22`, «Noa 22» and «Gil 22» and the PIN `4071`, all in `e2e/support/eggs.ts`. The steps go in that file too; those of the strip and of «Todos» are in `collection.ts`.

| Test                                                                                                                                                         | Tag        | E05-REQ |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ------- |
| **«traer a casa el Huevo de otro Miembro por la API responde `not_found`»**: from the page of «Gil 22», with their session; the egg still waits for «Noa 22» | `@ci`      | 52      |
| At 360×740, 320×480 and 1280×800, the prize with room and with the house full                                                                                | `@desktop` | 47, 48  |
| The whole journey with the keyboard: the focus of the prize, of `myPets` and of the table of «Todos»; Esc                                                    | `@desktop` | 47, 49  |
| Forced colours: the buttons, the card and the mark                                                                                                           | `@desktop` | 47, 49  |
| The mark moves neither «Todos» nor a key at 360×740, with one Carogotchi and an egg that waits                                                               | `@desktop` | 49      |
| With a streak of 2, the first care opens the prize after its animation; `seeEgg` shows the egg in Casa; the same egg again is `already_claimed`              | –          | 47      |
| With a streak of 3, no prize; a second care of the day, neither                                                                                              | –          | 47, 53  |
| Growing: «¡{nombre} ha crecido!», the prize, by «¡Vale!» and by back                                                                                         | –          | 47      |
| From Mochila: `later` goes back there and says the result and the item; `seeEgg` goes to Casa and says only the item                                         | –          | 47      |
| A reason that the web does not know: no line, in the prize and in the row                                                                                    | –          | 47, 49  |
| The three full houses of E05-REQ-48, in the prize and in «Todos»; `myPets` opens the sheet                                                                   | –          | 48, 49  |
| The house fills from another device before `seeEgg`                                                                                                          | –          | 48      |
| «Huevos esperando»: order, reasons, names, no Species; claiming one of two; the refusals of the table                                                        | –          | 49      |
| The mark and the name of «Todos» come with an egg and go with the last one; the strip with one Carogotchi                                                    | –          | 49      |
| Slow, failed and `retry` with the same `commandId`, in the prize and in the sheet; offline                                                                   | –          | 47, 49  |
| An answer that comes late or with Casa closed: no prize, and the mark                                                                                        | –          | 47      |
| Quick second touches: over the prize, after closing it, on «Traer a casa»; a key touched during the animation sends nothing                                  | –          | 47, 49  |
| Less motion: the prize at once and the egg still                                                                                                             | –          | 47      |

One `@ci` and no other: `pnpm e2e:ci` goes from 64 to 65.

## What changes of earlier stories

| Test                                                                                                                   | Who   | Why                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------ |
| `adoption/list-and-adopt.test.ts`, `collection/visibility.test.ts`, `commands.unit.test.ts`, `carogotchi.unit.test.ts` | Done  | `pendingEggs` in exact answers                                                       |
| `items/refusals-and-receipts.test.ts`, `backpack.spec.ts`                                                              | Done  | `egg` is a kind that is known: the unknown one is now another, and a bad egg a fault |
| `rules/test/content.test.ts`, `data.unit.test.ts`, `node/art/species.test.ts`                                          | Done  | Eight Species, with `rarity`                                                         |
| `adoption.spec.ts`, the sheet of the egg; `addPet` of `e2e/support/growth-names.ts`                                    | Done  | The Species comes from the answer; its growth gives no egg either                    |
| `node/care-rules-boundaries.test.ts`                                                                                   | Done  | `species.ts` is now the file that imports the JSON of the Species                    |
| `families/unimplemented-routes.test.ts`                                                                                | Tests | `PENDING` is empty again                                                             |
| Rulings 1 to 12 of 5.1                                                                                                 | –     | They hold. «Whoever has only one has no strip» is now «and no egg that waits»        |

No other browser test of an earlier story changes: none has an egg that waits. The specs of adoption, care, growth, collection, items and scene also ran against that whole implementation of the API. One that breaks is a fault of the web track.

## Ruled when the tracks met

The orchestrator ruled on what the tracks had left open or had read in two ways. Code and tests agree with it.

1. Between the answer of the care and the prize Casa takes no touches at all: besides the keys, the meters, the name, the strip and «Todos», neither do the drawing, «¡Está creciendo!» and «¡Va a nacer!». «Yo» and the bar still leave Casa, and then there is no prize (D-E05-29). Decidido por el orquestador; pendiente de revisión del responsable de producto.
2. An item won by an earlier care that was still to be told when the prize opens is not lost. It is said where the prize goes back to: the result, then the earlier items and then those of this command, 3 s each. The same holds from Mochila and after a growth that gives an egg. A growth without an egg is as in E04: what is left on leaving Casa is not told. Decidido por el orquestador; pendiente de revisión del responsable de producto.
3. An item won with «Usar» in Mochila never lights the mark of Mochila, also when the prize takes its place and «Ver huevo» or «Mis Carogotchis» goes on to Casa. The message of the item is still said in Casa. Decidido por el orquestador; pendiente de revisión del responsable de producto.
4. After «Ver huevo» nothing is said about the egg; the messages of the items are. Decidido por el orquestador; pendiente de revisión del responsable de producto.
5. The 400 ms of «Traer a casa» also count from `already_claimed`, and from `not_found`, whose row goes away in the same manner. Decidido por el orquestador; pendiente de revisión del responsable de producto.
6. With less motion the prize opens with the answer, and does not wait for the still layer of the care. Decidido por el orquestador; pendiente de revisión del responsable de producto.
7. Between the answer and the prize the keys look ready and do nothing: they are not shown disabled. Decidido por el orquestador; pendiente de revisión del responsable de producto.
8. That the list is read again with `X-Refresh: auto` after an egg or a claim is checked as a request only in the main journey of Casa and in «Todos». Elsewhere only what is seen is checked.
9. The tests ask that the resting badge is seen and is none of `badge-sleep`, `badge-sad`, `badge-sick` and `badge-egg`. They do not pin its pixels. The product owner approved the deckchair on 2026-12-29, also as it looks at 24 px.
10. The contact sheet shows the five badges, after the icons of the tabs and in their line, so it does not grow: sad, sick, asleep, resting and egg. That line of the committed sheet is compared with the drawings; `art:check` still does not look at the sheet.
11. The map from each requirement to its tests is below, as in earlier contracts.
12. In the batch that reactivates a Member, the guard and the statement of the streak go after those of the Carogotchis. A row of `streaks` whose `last_day` is null is left untouched: neither its guard nor its statement is in the batch.
13. Nothing of the egg that a care has won shows in Casa before its prize opens: neither the gift mark, nor the name `allPetsNews`, nor the strip that comes with it, although the list has been read. They come when the prize closes with `later`; with `seeEgg`, whatever its answer gives. What was already on the screen stays: the mark of an earlier egg, or the one that the list brought after 10 s without an answer (D-E05-54). With less motion the prize opens with the answer, and from Mochila too, so nothing changes there (D-E05-56). Decidido por el orquestador; pendiente de revisión del responsable de producto.
14. At 320×480 the prize with the house full shows both of its buttons whole and scrolls nothing: in a window lower than 560 px its `pet-screen` gives the room, 176 px there, and the egg keeps its scale (D-E05-71). Decidido por el orquestador; pendiente de revisión del responsable de producto.

Of 0 days in a row: it is no day of an egg, although 0 is a multiple of 7. No care leaves a streak of 0, so nothing in the game changes.

## Requirement → where it is tested

In `apps/api/test/collection/` unless it says otherwise. «Browser» is `e2e/specs/eggs.spec.ts`.

| E05-REQ    | Where                                                                                                                |
| ---------- | -------------------------------------------------------------------------------------------------------------------- |
| 25         | `node/art/species.test.ts`, `packages/content/src/data.unit.test.ts`                                                 |
| 26         | `packages/rules/test/content.test.ts`                                                                                |
| 27         | `packages/content/src/data.unit.test.ts`                                                                             |
| 28         | `packages/rules/test/pick.test.ts`                                                                                   |
| 29         | `eggs.test.ts`, `retired-species.test.ts`, `packages/rules/test/pick.test.ts`                                        |
| 30         | `adoption/species-draw.test.ts`, `e2e/specs/adoption.spec.ts`                                                        |
| 31, 32     | `rare-eggs.test.ts`                                                                                                  |
| 33         | `streak.test.ts`                                                                                                     |
| 34         | `streak.test.ts`, `packages/rules/test/streak.test.ts`; Browser, a care on each of three days                        |
| 35         | `streak.test.ts`, `claim-races.test.ts`, `packages/rules/test/streak.test.ts`                                        |
| 36         | `packages/rules/test/streak.test.ts`, `streak.test.ts`                                                               |
| 37         | `streak.test.ts`, `eggs.test.ts`, `packages/rules/test/streak.test.ts`                                               |
| 38, 39     | `eggs.test.ts`                                                                                                       |
| 40         | `eggs.test.ts`; that the web ignores another `kind`, `e2e/specs/backpack.spec.ts`                                    |
| 41         | `claim.test.ts`, `eggs.test.ts`                                                                                      |
| 42, 43, 44 | `claim.test.ts`; Browser, «Ver huevo» and «Huevos esperando»                                                         |
| 45         | `claim-races.test.ts`, `eggs.test.ts`                                                                                |
| 46         | `streak-reactivation.test.ts`                                                                                        |
| 47         | Browser: the prize of a streak, of a growth and from Mochila, what waits behind it, double touches, layout, keyboard |
| 48         | Browser, «with the house full»                                                                                       |
| 49         | Browser: the mark of «Todos», «Huevos esperando», double touches, layout                                             |
| 50         | `packages/rules/test/streak.test.ts`, `packages/rules/test/pick.test.ts`                                             |
| 51         | `streak.test.ts`, `streak-reactivation.test.ts`, `claim-races.test.ts`; the route `claim`, `all-routes.test.ts`      |
| 52         | Browser, `@ci`; `claim.test.ts`                                                                                      |
| 53         | `streak.test.ts`; Browser, «a cut says nothing»                                                                      |
| 54         | Not testable here: a person, on `preview`                                                                            |
| 80         | `eggs.test.ts`, `packages/rules/test/pick.test.ts`                                                                   |
| 81         | `streak.test.ts`                                                                                                     |

The resting badge (D-E05-48): `e2e/specs/collection.spec.ts` and, on the contact sheet, `node/art/contact-sheet.test.ts`.

## Not testable here

- Three real days in a row and their egg (E05-REQ-54): a person on `preview`, after the merge and with no push in those days (D-E05-43).
- Two batches at the same instant on a deployed D1.
- What a real screen reader says of the prize as it opens with the focus on a button.
- That the back of a real phone follows «When it opens»: Playwright moves through the history without what makes Chrome skip an entry (ruling 11 of 5.1).
- That the chances of each Species feel right to a child: people, in the first weeks.
