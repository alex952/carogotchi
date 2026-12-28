# Contracts for both tracks – story 2.6

What the two tracks of story 2.6 share: «El Administrador del Clan lee cómo va el clan», E02-REQ-123 to 135, 141 and 142. It adds to [CONTRACTS-1.2.md](./CONTRACTS-1.2.md) (Clan (administración)), [CONTRACTS-1.3.md](./CONTRACTS-1.3.md) (retirement) and [CONTRACTS-2.5.md](./CONTRACTS-2.5.md) (frozen Carogotchis). The design is «Métricas» in `arch-epic-cuidar-un-carogotchi.md`, with AD-46 and AD-49, and AD-8 and AD-9 of the spine. The shapes are in its `contract.yaml` and the texts in `EXPERIENCE.md`. The test track does not read `src`.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that both tracks agree. It was decided during the build and the product owner has yet to review it.

The indexes that this needs are `activity_day_type`, `member_retirements_member`, `carogotchis_member` and `activity_carogotchi_type`. The last one comes in migration `0008`, added when the two tracks met: with `activity_carogotchi` alone, the query of the sicknesses walked the whole history of each Carogotchi. There is no new error code, fact or security event. The contract commit has the schemas, the policy, the route, which answers `internal`, the validation of the query of a `GET`, which is done, and the signature of `listCarogotchisForMetrics`, which throws. The web has its API client.

## Where things are

| Need                                               | Import                                                                                                    |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Schemas of the query and of the answer             | `metricsQuerySchema`, `metricsResponseSchema`, `metricsWeekSchema` from `@caromagotchi/contracts/metrics` |
| Days and instants of a week                        | `dayOf`, `startOf`, `endOf`, `during` from `../support/metrics`                                           |
| A phone at an instant, with its session and clock  | `phoneAt(instant, member, familyCodeId, options)`, same file                                              |
| The call                                           | `readMetrics(browser, query?, headers?)`, same file                                                       |
| Facts of any type, and care on some days of a week | `seedFact`, `seedCareOn`, same file                                                                       |
| Families and Members, with their date of creation  | `seedClanWith` from `../support/families`, `seedMember(familyId, { createdAt })` from `../support/seed`   |
| Periods of retirement, open or not                 | `seedRetirement` and `seedMember(familyId, { retired, retiredAt })`, same file                            |
| Carogotchis in any state                           | `seedBaby` and the others from `../support/carogotchis`                                                   |
| Retiring and reactivating by the routes            | `retired`, `reactivateMember` from `../support/retirement`                                                |
| What `care` gives to `metrics`                     | `listCarogotchisForMetrics` from `../support/seams`                                                       |
| Another command between two reads                  | `hookedStore` from `../support/store-hooks`                                                               |

API tests go in `apps/api/test/metrics/`, which Vitest already includes, and browser tests in `e2e/specs/metrics.spec.ts`, with a Family of their own: «Olivo Catorce» is free.

**No test writes a date of a week.** `openingDay` is `2027-01-04` today and a person will change it. The one test about that very date (E02-REQ-123, 134) replaces the content, as `clan-day/other-zone.test.ts` does.

## The route

`GET /api/admin/metrics`, action `metrics.read`, with `week` in the query or without it.

| Caller                                      | Answer                                                                  |
| ------------------------------------------- | ----------------------------------------------------------------------- |
| Without a session                           | `unauthenticated`                                                       |
| A Member or a family admin                  | `forbidden`                                                             |
| Anybody with a temporary PIN                | `forbidden`                                                             |
| The clan admin, whatever the age of the PIN | 200. It never asks for the PIN: it is a read, like the list of Families |

The order of the refusals:

1. **The shape of the query**: `validation_failed`, whoever asks, also without a session. The design validates it where a body is validated; E02-REQ-130 does not say it (PINNED). It tells nothing about the Clan.
2. **Session, temporary PIN and role**, as in the table.
3. **Whether the week is closed**: `validation_failed`, only for the clan admin.

| Query                                                              | Answer                                                           |
| ------------------------------------------------------------------ | ---------------------------------------------------------------- |
| None                                                               | The latest closed week, or that there is none (E02-REQ-141, 142) |
| `week=n`, digits only, from 1 and closed                           | That week                                                        |
| `week=n`, not closed yet, also when none is                        | `validation_failed` with `fields: ["week"]`                      |
| `0`, `-1`, `+1`, `01`, `1.0`, `1e1`, `abc`, empty, or `week` twice | The same (PINNED: one way to write each week)                    |
| Any other parameter                                                | `validation_failed` with its name, as in a body (PINNED)         |

The answer is `metricsResponseSchema`. Without any closed week it is exactly `{ "week": null, "latestClosedWeek": null }`. It has whole numbers and never a name, an id, a percentage or the target band.

It writes nothing in the game: no Carogotchi is saved advanced, and no fact, receipt or use of the day. Like any other read it renews the session, except with `X-Refresh: auto`: compare the database with that header.

## The weeks

- A week is 7 Clan days, from Monday to Sunday, in the time zone of `clan.json`. Week 1 is the one that contains `openingDay`, whatever day of the week that is, so it may start before it.
- Week `n` goes from `start`, the first instant of its Monday, to `end`, the first instant of the next Monday, which is no longer in it. It may last 167 or 169 hours, when the clocks change.
- It is closed if `now >= end`. That is the same as `clanDay(now) > lastDay`.
- `latestClosedWeek` is about `now`, and not about the week that was asked for.
- What happened before week 1 is in no week. A sickness that started before does count (below).

## The figures

`end` is that of the week that is read. Every comparison of a row with it is by instant (PINNED: it gives the same as comparing Clan days, as the design writes it).

**Active Member**: created before `end`, and without a period of retirement with `retired_at < end` and `reactivated_at` null or `>= end`. `members.status` does not count: it says how they are now. Whoever is retired or reactivated after `end` does not change the week.

| Figure                                    | Definition                                                                                         |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `okr1.families`                           | Families with at least one active Member                                                           |
| `okr1.activeFamilies`                     | Of those, the ones with a `care.performed` or an `interaction.*` in the week, by `actor_family_id` |
| `okr2.members`                            | Active Members: also those with a temporary PIN, without a Carogotchi or created on Sunday         |
| `okr2.constantMembers`                    | Of those, the ones with `care.performed` on 3 or more different `clan_day`s of the week            |
| `okr1SingleMemberFamilies.activeFamilies` | The same as `okr1.activeFamilies`                                                                  |
| `okr1SingleMemberFamilies.count`          | Of those, the ones whose facts of the week have only one different `actor_member_id`               |
| `okr1SingleMemberFamilies.alarm`          | `count × 2 > activeFamilies`: half is no alarm, and 0 of 0 neither                                 |
| `okr2LongSick.carogotchis`                | Carogotchis of the active Members with `hatched_at < end`                                          |
| `okr2LongSick.count`                      | Of those, the ones with a long sickness that touches the week. Each one counts once                |
| `okr2LongSick.alarm`                      | `count × 5 > carogotchis`: 20 % is no alarm, and 0 of 0 neither                                    |

- The `interaction.*` are `interaction.help`, `interaction.gift`, `interaction.emote` and `interaction.date`. No other type counts, not even `carogotchi.hatched` or `carogotchi.recovered`. No route saves an interaction yet: seed them.
- The day of a fact is its `clan_day`, and not its `recorded_at`.
- An interaction counts for the Family of who acts and never for that of the owner.
- A Member who acted in the week and was retired before `end` counts for their Family in the two figures of OKR-1, if it has another active Member, and never in OKR-2 (PINNED, D-E02-31).
- A Family of one Member is one that is active because of one Member (PINNED, D-E02-30).
- Three cares on one day are one day. `wake` leaves no fact, and `warm` is care like any other.

### A long sickness

A sickness goes from `carogotchi.became_sick` to the next `carogotchi.recovered`, or to `end` if there is none before (PINNED, D-E02-32):

- Its length is that time minus what its owner was retired in it. Retirement does not split it: before and after are added.
- It is long with **more** than 4320 minutes. With exactly 4320 it is not. Being sad does not count.
- It touches the week if it starts before `end` and is not healed at `start` or before. The part before the week does count for its length, so one that starts on Friday may be long only in the next week, and one healed on Tuesday counts in the week of that Tuesday if it was already long.
- What happens from `end` on does not count: a week gives the same whenever it is read.

Both facts may be saved or still pending. No command may have been saved since long before, so each Carogotchi is advanced to `end`, in memory. A pending change from `end` on is not of the week. A row that is `sick` without its `became_sick` does not count: no command leaves one. Seed the fact.

### Carogotchis of retired Members

`metrics` reads them with `listCarogotchisForMetrics(store, memberIds, until)`, and with neither of the others: `listVisibleCarogotchis` would lose those of whoever was retired after the week, and `listAllCarogotchis` is still only for retiring and reactivating.

- It gives every Carogotchi of those Members, eggs included, whatever their `status` and without a limit per Member. Each has `id`, `ownerId`, `hatchedAt` and `pendingTransitions`: never the name (PINNED, AD-48).
- `until` is the `end` of the week, and `memberIds` its active Members. The design writes only `memberIds`: this one also says up to when (PINNED).
- Story 2.5 asks not to advance past `min(now, retired_at)`. That holds by itself: a closed week has `end <= now`, and an active Member whose retirement is open has `retired_at >= end`. Nobody has to trust that the retirement saved them.
- So these give the same as if everything were saved: a third attempt of a retirement, a Member retired before story 2.5, and an egg adopted at the same time as the retirement, which is not hatched and never counts.
- A `last_updated_at` some milliseconds after `retired_at`, or any after `end`, has nothing pending: what matters is in the saved facts.
- The time between `retired_at` and `reactivated_at` is subtracted with the periods of `member_retirements`: the facts saved are never moved, although the state is.

### Reading while somebody plays

The Carogotchis are read **before** their facts, and a change that is both pending and saved is one, by `transitionId` (PINNED). The other way round, a care between the two reads would hide a sickness. With this, no command changes the figures of a closed week.

### Limits

Each query carries a `LIMIT`, of 20 000 rows. If one reaches it, the answer is `internal` and not a wrong figure (PINNED: with 40 Members a week has some 1 400 different facts). Queries by id go in groups of 90, for the 100 parameters of D1. Only one week is read per request, and the number of queries does not depend on the week.

## Privacy

- The answer has only counts. Which Families or Members they are is told nowhere, and the screen does not offer it.
- The request log is that of story 1.5, with the route and without its query. No name or id goes to the console, also when it fails.
- Nothing is sent to anybody, and nothing keeps the figures: they are worked out on each read.

## Screens

Names and texts are those of `LABELS`.

**Clan (administración)** has the button `clanProgress` after `retiredMembers` and before the list of Families (PINNED). It asks for no PIN and opens a screen of its own.

**«Cómo va el clan»**, in the order of the screen and of the focus:

1. `back`, which goes to Clan (administración), like the back of the browser.
2. The `h1` `clanProgress`.
3. The `h2` `week(n)` and, below, `previousWeek` and `nextWeek`.
4. A card with two rows, `activeFamilies(…)` and `constantMembers(…)`: the label in `body`, and «3 de 4» in bold Atkinson Hyperlegible at the size `number`.
5. Each warning in a card of its own, with «!» and without a `brick` background: `singleMemberFamilies` and then `longSick`, only those with `alarm`.

| Case                          | What is seen                                                                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| It opens                      | It asks without `week`, and shows the latest closed one                                                                                    |
| `week: null`                  | Only `noClosedWeeks`: no `h2`, no buttons of weeks, no card                                                                                |
| First and latest week         | `previousWeek` is disabled in week 1 and `nextWeek` in `latestClosedWeek`, that of the last answer. With one closed week, both             |
| `previousWeek`, `nextWeek`    | It asks for that week. What was there stays, with `loading`, until the answer changes everything at once. Meanwhile neither sends (PINNED) |
| The first read, or it is slow | `loading` and, after 10 s, also `retry`                                                                                                    |
| It fails                      | `actionFailed` and `retry`, which asks for the same week. The week that was in sight stays, and its buttons work (PINNED)                  |
| 0 of 0                        | It is shown like any other figure (PINNED)                                                                                                 |
| No connection                 | The band. The figures stay and only `back` works                                                                                           |
| `forbidden`                   | `noEntry`, as in the rest of the administration                                                                                            |
| The session is over           | The PIN of the same profile and, after it, this screen again, in the latest week (PINNED)                                                  |

- Changing the week adds nothing to the history: back leaves the screen from any week (PINNED). A reload goes to Casa, like everywhere.
- The screen does not read again by itself, neither every 60 s nor on coming back (PINNED). It is a read that a person asks for, so it renews the session.
- The focus goes to the screen when it opens and stays on the button when the week changes, also if that button is now disabled. A `status` region holds the `h2`, so that a screen reader says the new week (PINNED).
- After `retry` the focus is on that region, which then says the week, or that there is none, and never on a message that is left empty. Decidido por el orquestador; pendiente de revisión del responsable de producto.
- It shows no dates, although the answer has `firstDay` and `lastDay`, and neither percentages nor an average of weeks 5 to 8 (PINNED, D-E02-33).

**At 320 px and with text at 200 %** (PINNED: no document says it for this screen): no horizontal scroll and nothing cut. `previousWeek` and `nextWeek` share a row and the second one goes below if they do not fit. The figures go below their label if they do not fit beside it, and «12 de 30» does not break. The warnings break in lines. Every button is 48 px high at least. The page scrolls vertically.

## Browser tests

No week closes until the Monday after the week of `openingDay`, no browser test controls the clock of the server and nothing changes `openingDay` for a test. Therefore (PINNED):

- What the screen does with a closed week is tested with an answer given by `page.route` on `**/api/admin/metrics*`, which must pass `metricsResponseSchema`. That the figures are right is only tested in the API.
- No browser test may take for granted that there is or is not a closed week on the server: that changes with the date.

`@ci`, and no other, one test for E02-REQ-135:

1. A Member, with their own session, gets `forbidden` from the real server.
2. The clan admin opens the screen by its button against the real server, and sees what that same server answers to the API: `noClosedWeeks`, or the week and both figures.
3. With an invented answer, sees `week(3)`, `activeFamilies(3, 4)` and `constantMembers(12, 30)`.

## What changes of earlier stories

- A `GET` may have a `schema`, which validates its query. Those without one ignore it, as before.
- `families/unimplemented-routes.test.ts` has the route in `PENDING`: whoever gives it its logic takes it out.
- Clan (administración) has one more button.

## Not testable here

- A closed week of the real server in a browser, until the first one closes.
- 10 ms of CPU per request (E02-REQ-131): the panel of Cloudflare says it.
- That a person sets `openingDay` before the game opens (E02-REQ-134).
- What a real screen reader says, and a real phone, Safari included.

## Requirement → test

`api/` is `apps/api/test/metrics/` and `web` is `e2e/specs/metrics.spec.ts`.

| E02-REQ | Tests                                                                                                                                     |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 123     | `api/weeks` (the weeks at and beside each clock change), `api/opening-midweek`, `api/opening-literal`                                     |
| 124     | `api/query` (every row of the table), `api/weeks` (closing), `api/access` (order of the refusals)                                         |
| 125     | `api/active-members`, `api/consistency` (a closed week), `api/long-sick` (who is not active)                                              |
| 126     | `api/figures`                                                                                                                             |
| 127     | `api/figures`, `api/weeks` (the days of a week)                                                                                           |
| 128     | `api/single-member-families`, `api/figures` (who was retired)                                                                             |
| 129     | `api/long-sick`, `api/consistency` (a care between the reads), `api/care-query`                                                           |
| 130     | `api/access`, `web` (the `@ci` test, the button, `forbidden`)                                                                             |
| 131     | `api/query` (the whole answer), `api/access` (writes, queries, console, only counts), `api/long-sick` and `api/care-query` (more than 90) |
| 132     | `web` (each row of «Screens», focus, history, 320 px and text at 200 %)                                                                   |
| 133     | `web` (no closed week, warnings)                                                                                                          |
| 134     | `api/opening-midweek`, `api/opening-literal`                                                                                              |
| 135     | `web`, the only `@ci` test                                                                                                                |
| 141     | `api/query` (without a week)                                                                                                              |
| 142     | `api/query` (without a week), `web` (only says so)                                                                                        |

## Decided when the two tracks met

Decidido por el orquestador; pendiente de revisión del responsable de producto.

- The length of a sickness is not rounded to minutes: 4320 minutes and one millisecond is long, and exactly 4320 minutes is not.
- A recovery at the very instant of a sickness heals that sickness.
- On entering «Cómo va el clan» the focus goes to its `h1`, or to what holds it.
- Only the slow first read has to be tested for `retry`, and not a slow change of week.

## What these tests take for granted

- Every read of `metrics` goes through `Store.query`. The queries of the Activity have `FROM activity` in their text and those of the Carogotchis `FROM carogotchis`: that is how a test places a care between the two (`hookedStore`, `read`), makes a read fail and looks for the `LIMIT`.
- Seeded facts of a wellbeing change have the id of `transitionId`, so a change that is saved and pending is told once.
- A query with `week` twice, or empty, names `week` in `fields`; an unknown parameter names itself.
- Each row of the card is one element whose text is the whole sentence of `LABELS`, space included, in `body`, and the figures «3 de 4» are an element of their own inside it.
- A card, of the figures or of a warning, is the closest ancestor of its text that has a top border.
- `previousWeek`, `nextWeek` and `retry` are buttons with those names, and a disabled one is disabled for assistive technology and keeps the focus.
