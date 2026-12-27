# Contracts for the test track – story 2.1

What the acceptance tests of story 2.1 can use without reading the bodies in `src`. The rules are in `arch-epic-cuidar-un-carogotchi.md`, «Reglas de tiempo y decaimiento», and the requirements, E02-REQ-01 to 27, in the story.

- **PINNED**: not written in the design in so many words. This file fixes it so that both tracks agree. It was decided during the build and the product owner has yet to review it.
- **OPEN**: a question without an answer. Do not assert it either way.

The contract commit had the types, the signatures, the schemas and the final content. `care.ts` and `clan-day.ts` are implemented since `4e1b5bd`.

## Where things are

| Need                                                      | Import                                                                                                                     |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| The nine functions and their types                        | `../src/care` (from other packages, `@caromagotchi/rules/care`)                                                            |
| The parsed content: `care`, `clan` and `species` (a list) | `@caromagotchi/content/data`                                                                                               |
| A Species by its id (story 2.2)                           | `speciesById(id)` from `@caromagotchi/content/data`. Also a retired one. An unknown id throws `No Species with the id «…»` |
| The schemas: `careSchema`, `clanSchema`, `speciesSchema`  | `@caromagotchi/content/care-schema`, `.../clan-schema`, `.../species-schema`                                               |
| `clanDay`, `startOfClanDay`                               | `../support/seams`, from `apps/api/test/clan-day/`                                                                         |
| Repository files, for the scans                           | `../support/repo`, from `apps/api/test/node/`                                                                              |

Tests go in `packages/rules/test/**/*.test.ts` and `apps/api/test/clan-day/**/*.test.ts`; Vitest already includes both. The scans of the repository go in `apps/api/test/node/`, because `packages/rules` has no types of Node. Tests run with `pnpm test`, which CI runs before it deploys.

Units: instants and `deltaMs` in milliseconds, intervals of the content in minutes. Stats are written in the order `food`/`hygiene`/`happiness`/`energy`. `L` is the initial `lastUpdatedAt`: use a real instant that is not a whole minute, not 0.

## Functions

| Function                                       | Contract                                                                                                                                                                                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `newEgg(now, species)` (story 2.2)             | The state of an egg that has just arrived: stage `egg`, `warmth` 0, `lastWarmedAt` null, the stats of `species.hatch`, awake, `well`, `sadSince` null, `growthMinutes` 0 and `lastUpdatedAt = now`, seconds included. The Species is not changed |
| `advance(state, now, species, care)`           | Applies `m = floor((now - lastUpdatedAt) / 60000)` times the rule of one minute and adds `m * 60000` to `lastUpdatedAt`. Returns the state, its transitions in order of `occurredAt`, `hatchReady` and `evolveReady`. Never changes the stage    |
| `applyCare(state, action, ctx, species, care)` | For a state already advanced to `ctx.now`. Applies the effect, or answers `ok: false` with the first reason that applies. Does not call `advance` nor move `lastUpdatedAt`                                                                       |
| `availableActions(state, now, species, care)`  | All seven actions, each with `ok` or with the reason that `applyCare` would give for the same state and instant                                                                                                                                  |
| `hatch(state, now, species, care)`             | `not_egg`, then `not_ready` (`warmth < warmthToHatch`). Otherwise `baby`, stats of `species.hatch`, awake, `well`, `sadSince` null, `growthMinutes` 0; `lastUpdatedAt`, `warmth` and `lastWarmedAt` do not change                                |
| `evolve(state, now, species, care)`            | `not_baby`, then `not_ready` (`growthMinutes < minutesWellToEvolve`). Otherwise only `stage` changes, to `adult`                                                                                                                                 |
| `rebase(state, deltaMs)`                       | Adds `deltaMs` to `lastUpdatedAt`, `sadSince` and `lastWarmedAt`; an instant that is null stays null. Nothing else changes                                                                                                                       |
| `metersOf(state, care)`                        | `ceil(value / segment)` of each stat, 0 to 5                                                                                                                                                                                                     |
| `transitionId(carogotchiId, transition)`       | `{type}:{carogotchiId}:{occurredAt}`, with the instant in milliseconds as a decimal integer                                                                                                                                                      |
| `clanDay(now)`                                 | `YYYY-MM-DD` of the instant in the zone of `clan.json`                                                                                                                                                                                           |
| `startOfClanDay(day)`                          | The instant at which that local day starts                                                                                                                                                                                                       |

### The rule of one minute

For a `baby` or an `adult`, in minute `k`, with `t_k = lastUpdatedAt + k * 60000`, in this order:

1. **Rates.** Awake, subtract `awake`. Asleep, subtract `asleep.food`, `asleep.hygiene` and `asleep.happiness` and add `asleep.energyGain`. Clip each stat to 0 to `statMax`.
2. **Waking.** Asleep with `energy == statMax`: `asleep = false`. The next minute uses the rates of awake.
3. **Wellbeing.** `sick` stays `sick`. Otherwise, with a stat low (`value <= low`): `well` becomes `sad`, with `sadSince = t_k` and `became_sad` at `t_k` with the low stats in the fixed order; `sad` with `t_k - sadSince >= sickAfterSadMinutes` becomes `sick`, with `sadSince` null and `became_sick` at `t_k`. With none low: `well`, `sadSince` null and no transition.
4. **Growth.** A `baby` that is `well` after step 3 adds 1 to `growthMinutes`.

An egg only moves `lastUpdatedAt`.

### The actions

Reasons are checked in this order: `egg` / `not_egg`, `asleep` / `awake`, `sick` / `not_sick`, `not_needed`, `too_tired`, `cooling`.

| Action  | Effect                                                        | Refused with                                                                                                      |
| ------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `warm`  | `warmth + 1`, `lastWarmedAt = ctx.now`                        | `not_egg`; `not_needed` with `warmth >= warmthToHatch`; `cooling` before `warmIntervalMinutes` have passed        |
| `feed`  | `food + 2880`                                                 | `egg`, `asleep`, `not_needed` with 5761 or more                                                                   |
| `clean` | `hygiene + 4320`                                              | `egg`, `asleep`, `not_needed` with 5761 or more                                                                   |
| `play`  | `happiness + 2880`, `energy - 720`                            | `egg`, `asleep`, `sick`, `not_needed` with 5761 or more of `happiness`, `too_tired` with 2160 or less of `energy` |
| `sleep` | `asleep = true`                                               | `egg`, `asleep`, `not_needed` with 5761 or more of `energy`                                                       |
| `wake`  | `asleep = false`                                              | `egg`, `awake`                                                                                                    |
| `heal`  | Every stat below 2880 rises to 2880; `well`; does not wake it | `egg`, `not_sick`                                                                                                 |

Stats are clipped to 7200. After an accepted action on a `baby` or an `adult` that is not `sick`, wellbeing is worked out again: `sad` with a stat low, keeping `sadSince` if it was already `sad`, or `well` with `sadSince` null. `heal` gives one transition, `carogotchi.recovered`, with `by: 'owner'` and `occurredAt = max(ctx.now, lastUpdatedAt)`. The other actions give none with the figures of the content.

### Pinned

| Behaviour                                                 | PINNED                                                                                                                                                                                                  |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `now` before `lastUpdatedAt`, or less than a minute after | The state is equal to the one received, with no transitions. `hatchReady` and `evolveReady` still describe it                                                                                           |
| Inputs                                                    | No function changes the state, the Species or the figures it receives. Whether an unchanged state is the same object is OPEN                                                                            |
| `growthMinutes`                                           | It has no upper limit: a baby that is ready and `well` keeps adding minutes until the owner confirms                                                                                                    |
| Care of a `sick` one                                      | `feed`, `clean`, `sleep` and `wake` are accepted and it stays `sick`, even with no stat low                                                                                                             |
| `evolve`                                                  | Accepted whatever the wellbeing, asleep or awake                                                                                                                                                        |
| `cooling`                                                 | `ctx.now - lastWarmedAt < warmIntervalMinutes * 60000`. At the exact interval it is accepted. With an interval of 0 or `lastWarmedAt` null there is never `cooling`, not even if `ctx.now` is before it |
| An action that makes it `sad`                             | Not reachable with the content. With other figures: `sadSince = lastUpdatedAt` and `became_sad` with `occurredAt = lastUpdatedAt`                                                                       |
| Wellbeing of an egg                                       | Always `well`, whatever its stats. `warm` does not work it out again                                                                                                                                    |
| `well` with a stat already low                            | A state that no rule leaves. The rule of one minute applies as written: `sad` at `t_1`                                                                                                                  |
| Content files                                             | Strict: an unknown key fails, and so do a missing one, a negative or fractional figure and an `energyGain` of 0. Importing `data` parses the three files                                                |

## Worked examples

The figures of A to G are in the design; every one of A to F was checked again with a simulation minute by minute. Unless it says otherwise: a baby Musguín, awake, `well`, `sadSince` null and `growthMinutes` 0.

| Example                                                    | `now`                 | Expected                                                                                                     |
| ---------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------ |
| A. 7200 in all four                                        | `L + 1440 min`        | 2880/4320/2880/4320, meters 2/3/2/3, `well`, no transitions, growth 1440                                     |
| A, seconds left over                                       | `L + 1440 min + 59 s` | The same, with `lastUpdatedAt = L + 1440 min`                                                                |
| B. 7200 in all four                                        | `L + 1919 min`        | 1443/3362/1443/3362, `well`, no transitions, growth 1919                                                     |
| B                                                          | `L + 1920 min`        | 1440/3360/1440/3360, `sad` since `L + 1920 min`, `became_sad` then with `['food', 'happiness']`, growth 1919 |
| B                                                          | `L + 2400 min`        | 0/2400/0/2400, `sad`                                                                                         |
| B                                                          | `L + 2880 min`        | 0/1440/0/1440, `sad`, no new transition                                                                      |
| B                                                          | `L + 3359 min`        | 0/482/0/482, `sad`                                                                                           |
| B                                                          | `L + 3360 min`        | 0/480/0/480, `sick`, `sadSince` null, `became_sick` at `L + 3360 min`                                        |
| B                                                          | `L + 4320 min`        | 0/0/0/0, `sick`, two transitions in all, growth 1919                                                         |
| C. 5000/5000/5000/1000, asleep, `sad` since `L`            | `L + 44 min`          | 4956/4956/5000/1440, `sad`                                                                                   |
| C                                                          | `L + 45 min`          | 4955/4955/5000/1450, `well`, `sadSince` null, no transition                                                  |
| C                                                          | `L + 620 min`         | 4380/4380/5000/7200, awake, growth 576                                                                       |
| C                                                          | `L + 720 min`         | 4080/4180/4700/7000, `well`, growth 676                                                                      |
| D. 4320/5760/5760/7200, newborn (meters 3/4/4/5)           | `L + 959 min`         | 1443/3842/2883/5282, `well`                                                                                  |
| D                                                          | `L + 960 min`         | 1440/3840/2880/5280, meters 1/3/2/4, `became_sad` with `['food']`, growth 959                                |
| D                                                          | `L + 2400 min`        | 0/960/0/2400, `sick`, `became_sick` at `L + 2400 min`                                                        |
| E. 0/0/0/0, `sick`                                         | `heal`                | 2880 in all four, `well`, `sadSince` null, `recovered`                                                       |
| E, then                                                    | `feed` three times    | `food` 5760, then 7200, then `not_needed`                                                                    |
| F. 7200 in all four                                        | `L + 90 s`            | 7197/7198/7197/7198, `lastUpdatedAt = L + 60 s`, growth 1                                                    |
| F, after `rebase` by 864 000 000 ms (`Δ`)                  | `L + 120 s + Δ`       | 7194/7196/7194/7196, growth 2. The same as advancing 120 s and then `rebase`                                 |
| F, variant. 1000/7200/7200/7200, `sad` since `L - 600 min` | `L + 90 s`            | 997/7198/7197/7198                                                                                           |
| F, variant, after the same `rebase`                        | `L + 120 s + Δ`       | 994/7196/7194/7196, `sadSince = L - 600 min + Δ`                                                             |
| F, variant                                                 | `L + 840 min + Δ`     | `became_sick` at that minute and not one before                                                              |

More cases, from the same simulation:

| State                                               | `now`          | Expected                                                                                                   |
| --------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------- |
| Adult, 7200 in all four                             | `L + 2879 min` | 1442 in all four, `well`, growth 0                                                                         |
| The same                                            | `L + 2880 min` | 1440 in all four, `became_sad` with the four stats in the fixed order                                      |
| The same                                            | `L + 4320 min` | 0/0/0/0, `became_sick` at that minute                                                                      |
| Adult, 5000/5000/5000/1000, asleep, `sad` since `L` | `L + 720 min`  | 4180/4180/4800/7000, awake, `well`, growth 0                                                               |
| Asleep and `sick`, 0/0/0/0                          | `L + 720 min`  | 0/0/0/7200, awake, `sick`                                                                                  |
| C, left alone                                       | 100 days       | 0/0/0/0, `sick`, growth 1555, `became_sad` (`['food']`) at `L + 1600 min`, `became_sick` at `L + 3040 min` |
| 2/1/2/1, `sick`                                     | `L + 1 min`    | 0/0/0/0: clipped, never negative                                                                           |
| 7200 in all four, growth 4319                       | `L + 1 min`    | Growth 4320 and `evolveReady`, still a `baby`                                                              |

Meters: 0, 1, 1440, 1441, 5760, 5761 and 7200 give 0, 1, 1, 2, 4, 5 and 5.

G. Clan day:

| Instant                | `clanDay`    |
| ---------------------- | ------------ |
| `2027-03-27T22:59:59Z` | `2027-03-27` |
| `2027-03-27T23:00:00Z` | `2027-03-28` |
| `2027-03-28T21:59:59Z` | `2027-03-28` |
| `2027-03-28T22:00:00Z` | `2027-03-29` |
| `2027-10-30T21:59:59Z` | `2027-10-30` |
| `2027-10-30T22:00:00Z` | `2027-10-31` |
| `2027-10-31T22:59:59Z` | `2027-10-31` |
| `2027-10-31T23:00:00Z` | `2027-11-01` |

The four instants on the hour are `startOfClanDay` of their day.

## Properties

Generate states and cuts with a small generator inside the tests, from fixed seeds, at least two. No test uses `Math.random` or the real clock.

| Property                            | What to assert                                                                                                                                                                                               |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Same as the rule of one minute      | `advance` equals a reference that the test writes from the four steps above and applies `m` times. State and transitions, for babies and adults, awake and asleep, `well`, `sad` and `sick`                  |
| Composition (E02-REQ-17)            | Advancing in several cuts, not on whole minutes, gives the same final state as advancing once, and the transitions joined in order are the same. Include cuts one minute before, at and after each threshold |
| Determinism (E02-REQ-17)            | The same call twice gives equal results, and the inputs do not change (freeze them)                                                                                                                          |
| Monotonicity                        | Awake, no stat rises with time. Asleep, `energy` does not fall. `growthMinutes` and `lastUpdatedAt` never fall                                                                                               |
| Clipping (E02-REQ-07)               | Every stat is an integer from 0 to 7200 after any `advance` or action                                                                                                                                        |
| Shape                               | `sadSince` has a value exactly while `sad`. The stage never changes in `advance`                                                                                                                             |
| Bounded cost (E02-REQ-18)           | `L + 10^11 min` (still a safe integer) answers at once: a loop over the minutes would not finish. The number of segments cannot be observed; do not assert «12», which the design gives as an approximation  |
| Recovery (E02-REQ-19, INV-5)        | From any state, `sick` included, a sequence of accepted actions and waits reaches `well`. From `sick`, `heal` alone does                                                                                     |
| `rebase` (E02-REQ-21)               | `advance(rebase(s, d), now + d)` equals `rebase` of `advance(s, now)`, with every transition moved by `d`                                                                                                    |
| Clock changes                       | Advancing across `2027-03-28T01:00:00Z` and `2027-10-31T01:00:00Z` takes away the same as on any other day                                                                                                   |
| `availableActions`                  | For any state, each value is `ok` exactly when `applyCare` accepts, and otherwise the same reason                                                                                                            |
| Rates from the content (E02-REQ-24) | A Species with other rates and thresholds, same id or not, gives results by those figures. New rates apply to the time not saved yet                                                                         |
| Clan day                            | For every day of 2027: `clanDay(startOfClanDay(d))` is `d` and one millisecond before is the previous day. 28 March lasts 23 hours, 31 October 25 and every other day 24                                     |

## Scans of the repository

- No source under `apps/*/src` or `packages/*/src` has a Species id of the content in it, except the import of its JSON file in `packages/content/src/data.ts` (E02-REQ-24).
- `packages/rules/package.json` has no `dependencies`, and `packages/rules/src` imports only relative paths and does not use `Date`, `Intl`, `Math.random`, `performance`, `crypto`, `console`, timers or `fetch` (E02-REQ-20). Biome already refuses `Date` and `Intl` there.

## Requirement → test

`rules/` is `packages/rules/test/`, `api/` is `apps/api/test/`. `support/reference.ts` is the rule of one minute and the table of actions written again, naively; `support/random.ts` has the two fixed seeds.

| E02-REQ    | Tests                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------------- |
| 01, 02     | `rules/care-actions` (meters, limits of each action), `rules/advance` (A, D)                        |
| 03, 04     | `rules/advance` (whole minutes)                                                                     |
| 05, 06, 08 | `rules/advance` (A, C, adult), `rules/properties` (reference, monotonicity)                         |
| 07         | `rules/advance` (clipping), `rules/care-actions` (effects), `rules/properties` (scale)              |
| 09, 10, 11 | `rules/advance` (B, C, D, wellbeing), `rules/care-actions` (wellbeing after an action)              |
| 12         | `rules/advance`, `rules/care-actions` (care of a sick one)                                          |
| 13, 14, 15 | `rules/advance` (egg, growth and ready flags), `rules/care-actions` (`warm`, `hatch`, `evolve`)     |
| 16         | `rules/advance` (ids)                                                                               |
| 17         | `rules/properties` (reference, cuts, thresholds, determinism, machine)                              |
| 18         | `rules/properties` (bounded cost)                                                                   |
| 19         | `rules/care-actions` (E, limits, refusals), `rules/properties` (table, recovery)                    |
| 20         | `rules/properties` (machine, `availableActions`), `api/node/care-rules-boundaries`                  |
| 21         | `rules/rebase` (F and variant), `rules/properties` (commutes)                                       |
| 22         | `rules/content`, `packages/content/src/data.unit.test.ts`                                           |
| 23         | `packages/content/src/data.unit.test.ts`, `rules/content` (the `retired` mark is required)          |
| 24         | `rules/content` (altered figures), `api/node/care-rules-boundaries` (no ids)                        |
| 25, 26     | `api/clan-day/` (G, days of 2027, another zone), `api/node/care-rules-boundaries` (no zone in code) |
| 27         | `rules/properties` (clock changes) and the suites above, run by `pnpm test`; `api/node/ci-workflow` |

## Not testable here

- E02-REQ-27, «a pull request that breaks a test is not deployed»: it needs a real CI run. `apps/api/test/node/ci-workflow.test.ts` checks that the deploy waits for `pnpm test`, and `pnpm test` runs the suites of every package.
- E02-REQ-23, that an id is never removed or reused: only the list in `packages/content/src/data.unit.test.ts` and the review of its changes guard it.

## Open

- What `startOfClanDay` does with a text that is not a real day, and any function with an instant that is not an integer.
- The figures D-E02-01 to D-E02-09 and `openingDay`, provisional until the product owner reviews them. Take them from `@caromagotchi/content/data` where a test is not one of the worked examples.
