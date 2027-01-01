# Contracts for the three tracks – story 8.3

What the tracks of story 8.3 share: «El ranking amistoso anima a todas las Familias», E08-REQ-54 to 67, 72 and 73. The design is `arch-epic-vida-del-clan.md` (AD-114 to AD-117), the shapes are in its `contract.yaml`, the texts in `EXPERIENCE.md`, «Tarjetas del ranking», and the anatomy in `DESIGN.md`, «Tarjeta del ranking». The decisions D-E08-01 to D-E08-77 hold here, but for D-E08-60 and D-E08-61, which others take the place of. The contracts of earlier stories, up to [CONTRACTS-8.2.md](./CONTRACTS-8.2.md) with its rulings, still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` beyond what this file names.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree. The product owner has yet to review it.
- The rules go on from those of 8.2, **R387** to **R435**, so that a number names one rule in the whole project.
- **Amended** twice on 2027-01-01, before any track started. First, with three decisions of the product owner, D-E08-62 to D-E08-64: R420 to R423 are new. Then, with D-E08-69 to D-E08-72, so that what is played on a Sunday counts: R424 is new. A rule that says «amended» is not as it was in the first commit of these contracts, and one that says «amended twice» is not as it was in the second either.
- **Changed in the fix pass** of 2027-01-01, after the review and the browser QA, with D-E08-75 to D-E08-77: R401, R402, R404 to R406, R413, R416, R418 and R424. R431 to R435 are new, in «Rulings of the fix pass».
- **Who reads** is the Member of the session. The **week shown** is this one or, on a Monday, the one before (R392). A **finished day** is a Clan day of the week shown that has ended: never today. A **played day** is one Member and one finished day on which they did something of R390, and a **possible day**, one on which they could (R420). The **bar** is that of a Family, and its **score**, how long it is.
- The invented names of the examples: the Families «Olivo Uno», «Olivo Dos» and «Olivo Tres».

Of no story: past weeks, prizes, a podium, a ranking of Members. Text at 200 % is not a requirement (D-E05-47). The story ships in its own pull request, and whether it is in the first release is still to be decided (D-E08-24, OQ-1).

## The rulings

All of 2027-01-01. Their whole text is in the design, «Decisiones al empezar a construir».

By the product owner. Each one: Decidido por el responsable de producto el 2027-01-01.

| Decision | What it says                                                           | Rules            |
| -------- | ---------------------------------------------------------------------- | ---------------- |
| D-E08-62 | Only the finished days of the week count, and today never does         | R392, R401, R423 |
| D-E08-63 | Whoever arrives counts from the day on which they arrive               | R393, R394, R420 |
| D-E08-64 | A Family that has played one of those days always has some of its bar  | R394, R421       |
| D-E08-75 | What can be worked out from the ranking is accepted, and said as it is | R401, R402       |

By the orchestrator. Each one: Decidido por el orquestador; pendiente de revisión del responsable de producto.

| Decision | What it says                                                                                                   | Rules                          |
| -------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| D-E08-56 | The screen is still called «Muro». «Esta semana» is the title of the segment, under it                         | R404                           |
| D-E08-57 | The name is seen as in Clan, and heard as «1. Familia Olivo Uno»                                               | R405                           |
| D-E08-58 | The last answer is kept, and stays if the next one does not come, also when the day or the week has changed    | R410, R411, R423               |
| D-E08-59 | A long name takes the lines that it needs, also more than two                                                  | R416                           |
| D-E08-60 | **Superseded** by D-E08-62: nobody can know any more when somebody plays                                       | R401                           |
| D-E08-61 | **Superseded** by D-E08-63 and D-E08-64. A full bar may still have a day missing                               | R394                           |
| D-E08-65 | **Amended** by D-E08-69 and D-E08-70: the sentence is not that of every Monday                                 | R422                           |
| D-E08-66 | That least bar is a `score` of 5, which the API gives                                                          | R421                           |
| D-E08-67 | The day of arrival counts whole, once it ends, and a Family without a possible day is there with its bar empty | R420, R422                     |
| D-E08-68 | The foot says what counts, and no longer who wins                                                              | R419                           |
| D-E08-69 | A Monday shows the whole of the week before, under «La semana pasada»                                          | R389, R392, R404, R423         |
| D-E08-70 | The sentence is only for when nobody in the Clan could have played on a day of the week shown                  | R413, R422                     |
| D-E08-71 | Whoever arrives or is retired counts on a Monday by the same rules, in the week shown                          | R393, R420                     |
| D-E08-72 | Always, that today is counted tomorrow. Its place is that of D-E08-77                                          | R424                           |
| D-E08-76 | While nobody has played there are no positions, neither seen nor heard                                         | R404 to R406, R413, R418, R432 |
| D-E08-77 | That today is counted tomorrow goes right under the title of the week                                          | R404, R416, R424               |

Decided before and built here: D-E08-06 (the formula, as the owner has changed it), D-E08-07 (how friendly it is), D-E08-11 (`memberId`) and R-E08-02 (comparing Families).

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track      | Files                                                                                                                                                 |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API**    | `apps/api/src/features/metrics/**`, with its `*.unit.test.ts`                                                                                         |
| **Web**    | `apps/web/**`                                                                                                                                         |
| **Tests**  | `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                                  |
| **Nobody** | `apps/api/migrations/**`, `apps/api/vitest.config.ts`, every `package.json`, `pnpm-lock.yaml` and what the next table calls complete: it is escalated |

**The test track runs no browser test** (`docs/process/epic-loop.md`): its spec files pass the type check and `playwright test --list`, and run for the first time when the tracks meet.

## What this commit has

| Complete: it only changes by escalation                                                                          | Without logic                                                                                                                              |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `0016_activity_actor_day.sql`: one index                                                                         | `GET /api/ranking`: it checks the session, and then answers `internal`. It is in `PENDING`                                                 |
| In `wall.ts` of the contracts: `rankingResponseSchema` and `RANKING_STEP` (5), with their tests                  | `weekShown` and `possibleDays` (`features/metrics/weeks.ts`) and `listMemberDays` (`features/metrics/queries.ts`)                          |
| The action `ranking.read` and its route, with their rows in `policy.unit.test.ts` and `entry/all-routes.test.ts` | `scoreOf`, `rankFamilies` and `readRanking` (`features/metrics/ranking.ts`)                                                                |
| The seeds of «Seeds and time» and the `LABELS` of story 8.3                                                      | The pure functions of `apps/web/src/features/wall/ranking.ts`: `rankHeard`, `barHeard`, `weekTitle` and `latestRanking`. No screen is here |

There is no new table, so the lists of tables that the tests empty do not change. **Nothing is left red.**

The ranking is of `metrics` (AD-117), which imports `clan/roster.ts`, and none of `clan`, `care` nor `activity` imports `metrics`. `ACTIVE_TYPES` of `queries.ts` is the only list of what counts, and nothing that `metrics` already works out changes.

`listRoster` does not change: what it says of a Member is sent as it is by `GET /api/clan`, so the day on which they arrived comes with `listMemberDays` and never with it.

The API was checked with each amendment with a whole implementation, since thrown away: the three examples, the tables of R392, R394 and R420, a Sunday, its Monday and its Tuesday, the first Monday of a Clan, the retirements of R398, the plan and the rows of R399 are what came out of it. With it in place, every other test of the API passed.

## Who may read it

- **R387. `GET /api/ranking`**, action `ranking.read`. It has no `{id}`. **No role adds anything.**

| Who asks                                            | Answer                                               |
| --------------------------------------------------- | ---------------------------------------------------- |
| No session, only a pass, or a retired Member        | 401 `unauthenticated`                                |
| A session with a temporary PIN                      | 403 `forbidden`                                      |
| A Member, a family admin or the clan admin, any PIN | 200, the same for everybody but `memberId` and `own` |

- **R388. It takes no query**, and what comes in one is not looked at: neither another week nor a Family can be asked for. **It never writes**; only the session is renewed, and not even that with `X-Refresh: auto`.
- **R389. The answer**: `{ serverNow, memberId, week, families }`, with `week` `{ kind, firstDay, lastDay, finishedDays }` (amended twice) and each Family `{ id, name, own, score, position }`, and nothing more. There is neither how many Members a Family has, nor how many days were played, nor when anybody arrived, nor anything of a Member but `memberId`, which is who reads. What can be worked out from it is in R401.
  - `kind` is `current` or `previous`, and is all that the web needs to know which week it is: it compares no date with a clock. `finishedDays` goes from 1 to 6 with `current` and is 7 with `previous`. `firstDay` and `lastDay` are the Monday and the Sunday of the calendar, the same for everybody: they say nothing of what anybody did or when.
  - Later on (AD-44), an open page leaves out a key that it does not know. A `kind` that it does not know it would refuse, so a third one may only be sent to whoever asks for it in a way that no page of today does: this request always gets one of the two.

## What it counts

- **R390. A played day** (E08-REQ-57): that Member is the **actor** of at least one of these on that Clan day, whoever the owner is. They are those of OKR-1. Ten on one day are one played day.

| It counts                                                                                          | It does not                                                                                                                                              |
| -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `care.performed`: any care of one's own, of an egg too, with an item or without                    | «Arriba», which leaves no fact                                                                                                                           |
| `interaction.help`, `interaction.gift`, `interaction.emote`, `interaction.date`, to any Carogotchi | `visit.made`: only looking                                                                                                                               |
|                                                                                                    | Being visited, helped, given to, greeted or taken to a date: it counts for who did it, and not for the owner                                             |
|                                                                                                    | Adopting, hatching, growing, an egg that is won or brought home, an item that is won, a level of friendship, falling sick, sad or well, entering the app |

So whoever has nobody at home, or whose Carogotchis rest, can still play a day with an Emote, and a Carogotchi that rests, is sick or is an egg takes nothing away: nothing of how a Carogotchi is counts.

- **R391. The day of a deed is its `clan_day`**, the one that was saved with it, in the zone of the Clan (AD-9). One at 00:30 in Madrid is of the new day although it is still the one before in UTC.
- **R392. The week shown** (E08-REQ-56, D-E08-62, D-E08-69; amended twice). From Tuesday to Sunday it is the one from Monday to Sunday that has the Clan day of `serverNow` in it, and only its **finished days** count: those before today, from 1 to 6. **On a Monday it is the one before, whole, with its 7 days, Sunday included.** Both also before the opening day of the content. What is done today counts from 00:00 of the next day in the Clan. What happened before `firstDay` does not count, nor does a fact of today or of a day that has not come. So each played day is seen in the ranking of its own week and in no other, for one day at least: that of a Sunday, on the Monday after it.

| `serverNow`            | Clan day     | `kind`     | `firstDay`   | `lastDay`    | `finishedDays` |
| ---------------------- | ------------ | ---------- | ------------ | ------------ | -------------- |
| `2027-01-01T12:00:00Z` | `2027-01-01` | `current`  | `2026-12-28` | `2027-01-03` | 4              |
| `2027-01-04T12:00:00Z` | `2027-01-04` | `previous` | `2026-12-28` | `2027-01-03` | 7              |
| `2027-01-05T12:00:00Z` | `2027-01-05` | `current`  | `2027-01-04` | `2027-01-10` | 1              |
| `2027-01-07T12:00:00Z` | `2027-01-07` | `current`  | `2027-01-04` | `2027-01-10` | 3              |
| `2027-01-10T22:59:59Z` | `2027-01-10` | `current`  | `2027-01-04` | `2027-01-10` | 6              |
| `2027-01-10T23:00:00Z` | `2027-01-11` | `previous` | `2027-01-04` | `2027-01-10` | 7              |
| `2027-01-11T22:59:59Z` | `2027-01-11` | `previous` | `2027-01-04` | `2027-01-10` | 7              |
| `2027-01-11T23:00:00Z` | `2027-01-12` | `current`  | `2027-01-11` | `2027-01-17` | 1              |
| `2027-03-28T21:59:59Z` | `2027-03-28` | `current`  | `2027-03-22` | `2027-03-28` | 6              |
| `2027-03-28T22:00:00Z` | `2027-03-29` | `previous` | `2027-03-22` | `2027-03-28` | 7              |

- **R393. Whose days** (E08-REQ-59; amended): those of the Members who are active **now**, in the Family that they are of now, each from the day on which they arrived (R420).
  - One who is retired counts neither above nor below the line, not even the days that they played. Reactivated in the same week, it is as if they had never gone: they arrived when they were created, and the days that they were away are possible ones. This is as it was: it does not go against D-E08-63, which speaks of who is new. It is the same on a Monday (D-E08-71): whoever is retired that day is no longer in the week before, and the bar of their Family may change.
- **R394. The score** (E08-REQ-58; amended): `100 × played days / possible days`, to the nearest multiple of 5 and the halves up, with what R421 says for a little play. The possible days of a Family are the sum of those of its active Members. In whole numbers, with `d` the played days and `p` the possible ones: 0 if `d` is 0, and if not `max(5, 5 × floor((40 × d + p) / (2 × p)))`.

| Case                                                                               | `d / p`         | Per cent  | `score` |
| ---------------------------------------------------------------------------------- | --------------- | --------- | ------- |
| Thursday, Family of 2: both on Monday and Tuesday, and one on Wednesday            | 5 / 6           | 83.3      | 85      |
| The same, once the other one plays today: **today does not count**                 | 5 / 6           | 83.3      | 85      |
| Thursday, Family of 10: 20 played days                                             | 20 / 30         | 66.7      | 65      |
| Thursday, Family of 1 that has played on all three                                 | 3 / 3           | 100       | 100     |
| Tuesday, 1 of 2 played on Monday                                                   | 1 / 2           | 50        | 50      |
| Sunday, Family of 2: 11 played days                                                | 11 / 12         | 91.7      | 90      |
| Friday, Family of 2: 1 played day. An exact half                                   | 1 / 8           | 12.5      | 15      |
| Thursday, 2 who play every day, and another one arrives today                      | 6 / 6           | 100       | 100     |
| Thursday, the same, but that one arrived on Wednesday and played that day          | 7 / 7           | 100       | 100     |
| Thursday, the same, and did not play                                               | 6 / 7           | 85.7      | 85      |
| Thursday, the same, arrived on Tuesday and has not played                          | 6 / 8           | 75        | 75      |
| Thursday, of 2, the one who did not play is retired                                | 3 / 3           | 100       | 100     |
| Nobody has played                                                                  | 0 / 6           | 0         | 0       |
| Everybody arrived today                                                            | 0 / 0           | –         | 0       |
| Sunday, Family of 10: 1 played day. **The least bar** (R421)                       | 1 / 60          | 1.7       | 5       |
| The same, with 2                                                                   | 2 / 60          | 3.3       | 5       |
| Sunday, Family of 10: all but one day. **A full bar with a day missing**           | 59 / 60         | 98.3      | 100     |
| Monday, Family of 2: all 7 days, and all but Sunday. **The week before**           | 13 / 14         | 92.9      | 95      |
| Monday, Family of 1 that played only on Sunday: on that Sunday it was 0 / 6, and 0 | 1 / 7           | 14.3      | 15      |
| The same, on Tuesday, if they play on Monday too                                   | 1 / 1           | 100       | 100     |
| Monday, of 2, one played every day and the other one arrives today                 | 7 / 7           | 100       | 100     |
| Monday, Family of 10: 1 played day, and all but one                                | 1 / 70, 69 / 70 | 1.4, 98.6 | 5, 100  |

Nothing that anybody does in the game changes a `score` during the day: it changes at 00:00, with the day that has just ended, or when somebody is retired or comes back. At 00:00 it goes down only if somebody did not play the day that ended, and no longer for everybody who has yet to play. From Monday to Tuesday another week starts, and everything is counted from its first day.

- **R420. Who arrives** (D-E08-63, D-E08-67, D-E08-71). The possible days of a Member are the finished days of the week shown from the Clan day of their `created_at`, in the zone of the Clan, on. That day counts whole once it ends, however late they were created, because they could play on it. Whoever arrives today adds nothing until tomorrow, above or below the line. It does not matter when they chose their PIN or first came in. On a Monday, whoever arrives that day is not in the week before, and whoever arrived during it counts from their day. With the week from `2027-01-04`, on its Thursday and on the Monday after it:

| Created on the Clan day  | Possible days on Thursday `2027-01-07` | On Monday `2027-01-11` |
| ------------------------ | -------------------------------------- | ---------------------- |
| `2027-01-01`, or earlier | 3                                      | 7                      |
| `2027-01-04`             | 3                                      | 7                      |
| `2027-01-05`             | 2                                      | 6                      |
| `2027-01-06`             | 1                                      | 5                      |
| `2027-01-07`             | 0: today                               | 4                      |
| `2027-01-10`             | –                                      | 1                      |
| `2027-01-11`             | –                                      | 0: today               |

- **R421. The least bar** (D-E08-64, D-E08-66). A Family with at least one played day has a `score` of **5 or more**, so 5 per cent of its bar is filled (R406), and one without any has 0 and its bar empty, with no word or sign about it. **The least is in `score`, and the web adds none of its own**: as the API rounds, a 0 that it sent for 1 of 60 could not be told by the web from nobody having played. It only changes something when fewer than 2.5 per cent of more than 40 possible days were played. No Family passes another one because of it: the order is never the other way round, and at most there is a tie.
- **R395. Which Families** (E08-REQ-59): each one with an active Member, also if nobody has played or if everybody arrived today, and only those. That of who reads is always there, but for R422. **A Family created today is there with its bar empty, on a Monday too** (D-E08-71), although it was not there in the week before: whoever has just arrived finds their Family on the list and not a list without it, it looks like any other that has not played, and the rule is one for every day. It goes where its `score` of 0 puts it (R396).
- **R396. The order** (E08-REQ-60): by `score`, the highest first and, with the same one, by `name_key` and `id`, as the Families in Clan. The Families are compared by the `score` that goes out and never by what it was before it was rounded: 98.3 and 100 are the same. Those with the same one share `position`, and the next is not skipped.

| Scores, in the order in which they come            | `position`    |
| -------------------------------------------------- | ------------- |
| 100 «Olivo Dos», 100 «Olivo Uno», 85, 65, 0        | 1, 1, 2, 3, 4 |
| 100, 85, 65                                        | 1, 2, 3       |
| 50, 50, 50                                         | 1, 1, 1       |
| All of them 0: nobody has played on a finished day | 1, 1, 1       |
| One Family only                                    | 1             |

- **R397. `name` is that of now** and `own` is true in one only, that of who reads.
- **R398. At the same time as something else** (amended): the whole answer is of one `serverNow`. If a Member arrives, is retired or comes back, or somebody plays, while it is read, it is as before or as after, and never `internal`. Who counts is whoever is **both** in `listRoster` (AD-20) and in `listMemberDays`: whoever is in one of them only adds neither played nor possible days, and a Family without anybody in both is left out (R426 to R428).
- **R422. Nobody to count** (D-E08-70; new, and amended). If **no** active Member of the whole Clan has a possible day in the week shown (R420), **`families` is empty**. It happens when everybody who is active arrived today: on the first day of a Clan, whatever day of the week it is, and so on its first Monday if it is created on one. With only one Member who arrived yesterday or before, every Family is listed (R395). It is a 200 like any other, with its `week`, whose `kind` is as in R392, and it asks the same two queries. That nobody has played is another thing: then there are Families (R413).

## What it costs

- **R399** (amended twice). Besides those of the session, **2** queries, any day: `listRoster` and `listMemberDays`. As many with 3 Members as with 40 and with 10 facts as with 10 000 (E08-REQ-73, AD-116). The second one goes over active Members × finished days, looks for each pair with `EXISTS` in `activity_actor_day`, by its three columns, and gives one row for each Member, with their `created_at`. The days go as `VALUES`, and it has one parameter for each day and one for each type of R390, 12 at most. **The rows that it reads do not grow with the history**: exactly as many after 10 000 facts of earlier weeks as before them. On a Sunday, with 40 Members in 6 Families: 91 and 520 if nobody has played, and 91 and 760 if all have played every day. **On a Monday, which has one day more, 91 and 600, and 91 and 880: 971 is the most.** The tests hold the sum under 1 000. It was under 900 when no day had more than 6, with 851 measured.
- **R400. The migration** `0016` adds the index `activity_actor_day` on `(actor_member_id, clan_day, type)` of `activity`, and nothing else (E08-REQ-72). It is as it was in the first commit of these contracts: the changes of D-E08-62 to D-E08-64 and of D-E08-69 need the same three columns, and `members.created_at` is from E01. Nothing is worked out beforehand, saved nor cached: neither a table nor a column, and each read counts again.

## What it shows of a Family, and what not

- **R401. What a Member learns** (INV-1, INV-6, R-E08-02). Of every Family: its name, its position and how much of the week its Members have played, in steps of 5. The number is in the answer, although no screen has it. With the list of Members of Clan, much more can be worked out, and the product owner accepts it (D-E08-75): see the table. **They cannot know at what time**: nothing of today is in the answer, which is the same all day whatever anybody does (D-E08-62, which takes the place of D-E08-60). A Monday tells the same of the whole week before, which had been seen day by day but for its Sunday, and for that day only: no older one can be asked for. A 0 says for certain that nobody of that Family has played on a finished day, and anything else, that somebody has (R421). Nothing chosen by who asks is compared with anything (R388).

| With the list of Members of Clan                                 | What can be worked out                                                                                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One reading                                                      | **How many days in all** the Members of a small Family have played, exactly: the rounding hides nothing up to 20 possible days. So it is always in Families of 1 or 2, until Sunday in those of 3, until Saturday in those of 4, until Friday in those of 5 and until Thursday in those of 6. In a bigger one, about how many |
| A reading each day                                               | **How many played yesterday** in a small Family, and so **who**, if all of them did or none did. Of somebody who is alone in it, exactly which days, also if it was only a care of their own, which the Muro never tells (R268)                                                                                               |
| The Muro, or knowing what one did oneself                        | Who did and who did not, more often: in a Family of 2, if one played and it is known which one, the other did not                                                                                                                                                                                                             |
| One reading, in a Family of a single Member                      | Sometimes, **the day on which they arrived**, if it was in the week shown: 50 on a Thursday is one of two days, and so they arrived on Tuesday                                                                                                                                                                                |
| One reading before somebody is retired, and another one after it | **The played days of whoever is retired**: on a Monday always in a Family of 2, and often in one of 3 or 4                                                                                                                                                                                                                    |

Of each day it can only be known whether somebody played or not: neither at what time, nor what, nor to whom, nor how many times.

- **R402. What it never tells**: at what time anybody played, how many times, what they did or to whom; no instant but `serverNow`; that anybody has played today. **Nor does the answer say by itself** who of a Family has played or how many, on what day anybody arrived, or that somebody has been retired: it has no such key. But it can be worked out as R401 says, and nobody is promised that it cannot. The log has the route and nothing of the answer (AD-16). As it is a `GET`, it has no row in `social/inv7.test.ts`, and it touches no Carogotchi (INV-7).

## Web

### The segment

- **R403. Three segments** (E08-REQ-61): `ofFamily`, `clanTab` and `rankingTab`, in this order, a third of the width each. All that R296 says holds for the three: one stop for Tab, the arrows change it at once and go round, Home goes to «Familia» and End to «Ranking», 48 px high at least, in view while the page scrolls except in a window lower than 560 px, and no step of the history. The Muro still opens in «Familia» the first time. «Muro» in the bar has neither a mark nor a number because of it. `wallScopeSchema` keeps its two: `GET /api/wall?scope=ranking` is still `validation_failed`.
- **R404. The screen** (D-E08-56): the title (`h1`, and the name of `main`) is `wall`, as in «Familia». In the `tabpanel`, from top to bottom: `weekTitle(ranking)`, an `h2`, which is `thisWeek` with `current` and `lastWeek` with `previous`; `todayCounts`, centred (R424); the list, one `card` for each Family in the order of the answer; and `rankingFoot`, centred. Without Families, what R413 says. Nobody writes the dates of the week. A card has its position on the left and, on the right, the name and under it the bar, as wide as the name can be. Without positions (R432), the name and the bar take the whole card.
- **R405. The name** (E08-REQ-64, UXQ-122, D-E08-57). It is **seen** as it was saved, as in Clan: «Olivo Uno». It is **heard** with its position, but for R432, and the word before it, `rankHeard(family)`, which is not said twice. The list is an `ol` without its own numbers, neither seen nor heard: with a tie they would say another one.

| `position` | `name`           | Heard                       |
| ---------- | ---------------- | --------------------------- |
| 1          | Olivo Uno        | 1. Familia Olivo Uno        |
| 2          | Familia Olivo    | 2. Familia Olivo            |
| 2          | familia Olivo    | 2. familia Olivo            |
| 3          | Familia          | 3. Familia                  |
| 4          | Familiares Olivo | 4. Familia Familiares Olivo |
| 5          | La Familia Olivo | 5. Familia La Familia Olivo |

- **R406. The bar** (E08-REQ-62): `rank-bar`, filled from the left with `forest` over `cream` for `score` per cent of its inner width: with 0 nothing is filled, with 5, which is the least that whoever has played can have (R421), 5 per cent, which at 320×480 has to be 8 px at least, and with 100, all of it. The web adds no least width. It is an image named `barHeard(family, families)`: «Puesto 1» or, if another Family has the same `position`, «Puesto 1, compartido». It has no other text, no marks and no `title`. Without positions it has no name either, and only the eye finds it (R432).

| `position` of all of them | Name of each bar                                       |
| ------------------------- | ------------------------------------------------------ |
| 1, 1, 2                   | Puesto 1, compartido · Puesto 1, compartido · Puesto 2 |
| 1, 2, 2                   | Puesto 1 · Puesto 2, compartido · Puesto 2, compartido |
| 1                         | Puesto 1                                               |

- **R407. One's own** (E08-REQ-62): the one with `own` has the background `sun` and `yourFamily` under its name, seen and heard. Its bar is still over `cream`. No other card is different in anything but its position, its name and the length of its bar, the first and the last included.
- **R408. Friendly** (E08-REQ-63, D-E08-07). There is **never**, seen or heard: a score, a per cent, points, how many people or days; `coral`, `brick` or any red; an arrow, or that anybody has gone up or down; a medal, a crown or a prize; «último», nor any sign on the last one; a word about who has not played, or about who has won, which «La semana pasada» does not say either. Nothing sends the ranking to anybody: it is seen only by whoever opens it. A card is not a button, has no shadow, and touching it does nothing: it opens neither a Family nor a visit.

### Reading it

- **R409. When** (E08-REQ-65): each time that the segment opens, also on coming to the Muro with it chosen, without `X-Refresh`; and when the person comes back to the app with it in view, as `useReturn` says, with `X-Refresh: auto`. **Never by itself**: not after 60 s, nor from another segment, tab or screen. While «Ranking» is in view nothing is read of the Muro.
- **R410. Each answer takes the place of the whole one before** (`latestRanking`): its week, its Families and their order. Nothing is joined. One with a lower `serverNow` than what is seen is dropped; with the same one, the new one stays. The web does not know when the day or the week changes (D-E08-58, R423): until it reads again it shows what it has, without a goodbye, a prize or a word.

| On the screen              | Arrives                        | Stays       |
| -------------------------- | ------------------------------ | ----------- |
| Nothing                    | Any                            | The new one |
| Sunday, «Esta semana»      | Monday, «La semana pasada»     | The new one |
| Monday, «La semana pasada» | Tuesday, «Esta semana»         | The new one |
| The sentence of R413       | One with Families              | The new one |
| Monday                     | One of Sunday, late            | Monday      |
| Three Families             | Two: one has nobody active now | The two     |

A refresh moves neither the focus nor the page, says nothing, and a failure of one is not told. With another `memberId`, or `forbidden`, the web starts again; `unauthenticated` asks for the PIN, and then the Muro opens in «Ranking» for the same Member (R305, R382).

- **R411. It is kept in memory**, by Member, with its scroll, as the other two (R296, R382): on changing segment or tab, what was there is seen at once and read again. A reload, «Salir» and another profile forget it.
- **R412. The first time**: boxes with the shape of the cards, and `loading` for the screen reader only. After 10 s, `retry`. If it fails, `actionFailed` and `retry`. Without a connection, the band, and what was read stays. Neither the title of the week, nor `todayCounts`, nor `rankingFoot` is there until there is an answer (PINNED).
- **R413. Without a ranking, and without anybody who has played** (amended twice). `nothingYet` is never here.
  - **With `families` empty** (R422): `thisWeek`, with any `kind`, and, under it, `weekStarts`, centred, in `body`. There is neither a list, nor an `img`, nor `rankingFoot`, nor `todayCounts`, nor a button. It is the same for whoever has played today. Nothing takes the focus, and it is not announced by itself: it is read after the title. That the next day there will be a ranking is always true: today will have ended, and it will be in the week shown.
  - **If nobody has played**, on any day: every Family is there, by name, with its bar empty and without a position (R432), between `todayCounts` and `rankingFoot`, and nothing says why.
- **R423. At midnight** (D-E08-58; new, and amended). What is on the screen is not read again at 00:00, so until the next reading of R409 it lacks the day that has just ended. Nothing says so, and the title does not change by itself.
  - **From Sunday to Monday**: «Esta semana» stays, with six days, until it is read. Then it is the same week, whole, under «La semana pasada».
  - **From Monday to Tuesday**: «La semana pasada» stays until it is read, and what it says is still true. Then the new week takes its place, with one day.
  - The sentence of R413 stays in the same way. An answer takes the place of the whole of the one before also if only one of the two has Families.
- **R424. Today is counted tomorrow** (D-E08-72, D-E08-77; new). Right under the title of the week and over the list, in an element of its own, in `body`, centred, `todayCounts`. At 320×568 and at 360×740 it is read whole without scrolling, clear of the segments and of the bar of the tabs: a child who has just played sees why their bar does not move. It is there whenever there are Families, on a Monday too, for everybody and the same, whether or not they have played today, and it is never there without `rankingFoot`. It is true on any day: what is done on a Monday is seen on Tuesday, in the new week, and what is done on a Sunday, on Monday, in the one before. It is no notice: it does not take the focus and is not announced by itself.

### Focus, touches and layout

- **R414. The keyboard**: choosing the segment leaves the focus on its tab. In the `tabpanel` nothing takes the focus but `retry`, so after the segments comes the bar. After `retry` works, the focus goes to the tab of the segment.
- **R415. Touches and history**: nothing in the panel takes a touch, so it adds no wait. Those of R306 and R322 cover the three segments. No visit opens from «Ranking», so none comes back to it; «Ver todo en el Muro» of 8.2 still opens «Familia» (R357), and coming back from it to the segment is as in R411. Back of the browser goes to Casa from any segment.
- **R416. Layout** at 360×740, 320×480 and 1280×800: nothing scrolls sideways; the three words of the segments are whole, each in its third; no name is cut, with 24 letters and without a space in them, and it takes the lines that it needs (D-E08-59); the position never goes under the name; and the foot can be scrolled to whole over the bar. At 1280×800 it is one column, centred, as the other two.
- **R417. Forced colours**: the filled part of a bar is told from the empty one, the edge of each card and of each bar is seen, and so is which segment is chosen; one's own Family is told by `yourFamily`. With less motion nothing changes: the bars never move, neither on opening nor with a new answer.

### For the tests

- **R418 (PINNED).** How each thing is found, always inside the `tabpanel`:

| What         | How                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The list     | The only `list` in it, an `ol`. Without Families there is none                                                                                                                |
| A Family     | `li[data-family]`, whose value is its `id`                                                                                                                                    |
| Its position | `[data-position]`: its text is the number and nothing more, and it is hidden from the screen reader, because the name already says it. There is none without positions (R432) |
| Its name     | `[data-family-name]`: its whole text is that of `rankHeard`, and what is seen of it, the saved name                                                                           |
| «tu familia» | Its text, in an element of its own, in one card only                                                                                                                          |
| Its bar      | `data-rank-bar`, the only `img` in it, by its name, or none without positions (R432); in it, `[data-rank-fill]`, whose width is that per cent of the inner one, ±1 px         |

- **R419. Texts.** All of them are in `LABELS`, «Story 8.3».

| Label         | Text                                                              |
| ------------- | ----------------------------------------------------------------- |
| `rankingTab`  | Ranking                                                           |
| `thisWeek`    | Esta semana                                                       |
| `lastWeek`    | La semana pasada                                                  |
| `yourFamily`  | tu familia                                                        |
| `rankingFoot` | Da igual ser muchos o pocos: cuenta jugar cada día                |
| `todayCounts` | Lo de hoy se cuenta mañana                                        |
| `weekStarts`  | Aún no hay días que contar. Mañana verás el ranking.              |
| `rankHeard`   | «1. Familia Olivo Uno» or, without positions, «Familia Olivo Uno» |
| `rankBar`     | «Puesto 1», «Puesto 1, compartido»                                |

`wall` «Muro», `ofFamily` «Familia», `clanTab` «Clan», `loading` «Un momento…», `actionFailed` «No ha podido ser», `retry` «Reintentar» and `offline` «No hay conexión» are those of before. Neither the foot nor `todayCounts` has a full stop, and `weekStarts`, which is two sentences, has both.

The foot was «Gana la familia donde más gente juega cada día», which is not true: with 2 of 2 a Family is before one with 6 of 10. The new one (D-E08-68) says what the score does, whatever the size, and that nobody wins. That today does not count yet, `todayCounts` says.

**Art: none is new.** `tab-wall` is built, and the bar and the cards are drawn with styles.

## Which layer proves each rule

As low as it can be. «Node» is `node/ranking.test.ts`, which imports the pure functions of the web as `node/while-away.test.ts` does, without a browser. No test is of `packages/rules`: nothing here is a rule of the game.

| Rules                                               | Layer                                                                                   |
| --------------------------------------------------- | --------------------------------------------------------------------------------------- |
| R387 to R393, R395, R397 to R402, R422              | API                                                                                     |
| R389 (its shape)                                    | Contracts: `wall.unit.test.ts`, done here                                               |
| R392, R394, R396 and R420 (their tables), R421      | Unit tests of `metrics`, by the API track: every row. Those of the API see some of each |
| R400                                                | Node                                                                                    |
| R404 (`weekTitle`), R405, R406, R410 (their tables) | Node: every row. The browser sees one case of each                                      |
| R403, R404, R407 to R409                            | Browser                                                                                 |
| R411 to R417, R423, R424                            | Browser: memory, failures, the week before, focus, layout and colours                   |
| R431                                                | Unit tests of `metrics`, and the API                                                    |
| R432                                                | Node: when there are positions, and how a name is heard without them. Browser: a card   |
| R433 to R435                                        | Browser: `ranking.spec.ts`, `carodex.spec.ts` and `wall.spec.ts`                        |
| R418, R419                                          | None by itself                                                                          |

## Seeds and time

**API**:

- `rankingOf(phone, headers)` of `support/wall.ts`: the answer as it was sent, with no key left over. `RANKING` is the path.
- `seedPlayed(member, clanDays, type)`: that Member did it once on each of those days, a care without `type`. `seedWallFact` is for any other instant or owner.
- `seedJoined(member, clanDay)`: that Member was created at noon of that day. The seeds create them in January of 2026, long before any week of these examples. What was seeded with `seedPlayed` must not be of before that day, but to test R431.
- `seedHistory(members, clanDays, count)`: so many cares shared out among them, in one statement: 10 000 take less than a second. `rowsReadBy(query)`: how many rows D1 reads for one of `watched(phone)`.
- `clanOf(...sizes)` and `phoneAt(instant, …)` of `support/metrics.ts`: Families of those sizes, up to six, and a phone at that instant. The dates of R392 can be written as they are: nothing here depends on the opening day.
- `rankingStore({ between, around })` of `support/store-hooks.ts` for R398 (R425), and `support/retirement.ts` for R393.

**Browser**, in `e2e/support/database.ts`:

- `givePlayedDays(name, days)`: that Member arrived before the week shown and has cared on the last so many **finished** days of it, on all of them without `days` and on none with 0. `finishedDays()`: how many there are, from 1 to 7, which is a Monday. **A Member that the test creates arrives today and has no possible day**: without this call their Family always has its bar empty.
- Nobody moves the clock of the server there. The test with `@ci` takes the real answer, any day, with Families of one and of two Members who have played every day or none, because 100, 50 and 0 are the same all week, and its title is `lastWeek` if `finishedDays()` is 7 and `thisWeek` if not. The others alter the answer on its way to the page, and do not depend on the day.
- `pnpm e2e:ci` runs every file on one database: there may be more Families than those of the test.

## Tests to write

### API and Node

| File                              | What it has                                                                                                                                                                                                                                                                                                                                                                                                                                       | E08-REQ      |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `wall/ranking-access.test.ts`     | R387 to R389, R401 and R402: each role, and the same answer for all but `memberId` and `own`; no session, a pass, a temporary PIN, retired; a query that asks for another week changes nothing; nothing is written, with and without `X-Refresh: auto`; the log                                                                                                                                                                                   | 54, 55, 66   |
| `wall/ranking.test.ts`            | R390, R391, R393 to R397, R420, R421: the three examples on a Thursday; what is done today changes nothing; each type that counts and each that does not, with the real commands; ties, all at 0; retired, reactivated; arrived today, yesterday and before the week; 1 of 60; a Family without anybody, and one where everybody arrived today, on a Monday too; a new name                                                                       | 57 to 60, 66 |
| `wall/ranking-week.test.ts`       | R391, R392, R422: from Saturday to Sunday, from Sunday to Monday and from Monday to Tuesday, to the second, in Madrid; **what is done on a Sunday is not there that day, is there on Monday and not on Tuesday**; what is done on a Monday, the day after; who arrives or is retired on a Monday; a Clan where everybody arrived today, on a Monday and on another day; both changes of the clocks; a week from two years; before the opening day | 56, 58, 59   |
| `wall/ranking-cost.test.ts`       | R398, R399: 2 queries, the same with little and with much; a Monday with its 7 days played by 40 Members, under 1 000 rows; the plan; the same rows before and after 10 000 facts; retired and arrived between the two reads, in both orders                                                                                                                                                                                                      | 73           |
| `node/sql-and-migrations.test.ts` | R400: `0016` has only that index                                                                                                                                                                                                                                                                                                                                                                                                                  | 72           |
| `node/ranking.test.ts`            | R404 to R406, R410: `weekTitle` with each `kind`, with and without Families, and every row of their tables                                                                                                                                                                                                                                                                                                                                        | 62, 64, 65   |

**Mutations worth trying** once it is built: `visit.made` as a deed; the owner in place of the actor; a day counted once for each deed; the days by `occurred_at` in UTC; `finishedDays` with today; a Monday with the new week, or with six days; the week before on a Tuesday; a Monday without the Family created that day; who arrives counted from Monday, or from the day after; their day in UTC; 1 of 60 as 0, or as 5 when nobody has played; 0 / 0; the week from Sunday; the retired one above or below the line; a Family without anybody, which divides by 0; rounded down, or with the halves down; the position by the per cent before it is rounded; 1, 1, 3; `own` by name; the played days read from all the history.

### Browser, `e2e/specs/ranking.spec.ts`

| Test                                                                                                                                                                                                                   | Tag        | E08-REQ        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------- |
| **El ranking muestra todas las Familias**: with the real answer, the title of its week, each Family with somebody active, their order, one's own, the foot and `todayCounts`                                           | `@ci`      | 56, 61, 62, 67 |
| At 360×740, 320×480 and 1280×800: three segments, the longest names, ten Families and the foot over the bar                                                                                                            | `@desktop` | 61, 62         |
| Forced colours: the bars, the edges and one's own                                                                                                                                                                      | `@desktop` | 62             |
| What is seen and heard: the list, its names, a tie, the bars at 0, 5, 50 and 100; nothing of R408                                                                                                                      | –          | 62 to 64       |
| Nobody has played: without positions (R432), and neither `nothingYet` nor a word about it. Without Families: the sentence, without a list, bars or foot                                                                | –          | 56, 63         |
| When it is read: on opening, on coming back, with its header; not after 60 s, nor from the other segments; from Sunday to Monday and to Tuesday, the title and the whole of it; an older answer; a failure is not told | –          | 65             |
| The first time: slow, failed, `retry` and where the focus goes, offline; kept on changing segment and tab; forgotten after «Salir»; the session that ends comes back to it                                             | –          | 61, 65         |

`pnpm e2e:ci` goes from 74 to **75**.

## What changes of earlier stories

| Test                                                                                                                                                            | Who      | Why                                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------- |
| `policy.unit.test.ts`, `entry/all-routes.test.ts`                                                                                                               | Done     | One route and its rows                                                          |
| `support/pending.ts`                                                                                                                                            | Tests    | Empty again, once the route has its logic                                       |
| `wall.spec.ts`, «“Familia” first and “Clan”, each with its title and its entries»                                                                               | Tests    | It has three tabs, and says that the word «Ranking» is nowhere                  |
| `wall.spec.ts`, «the bar, the segments, the longest names…» and «the whole journey» with the keyboard                                                           | Tests    | A third of the width each; the arrows go round three, and End goes to «Ranking» |
| `.segments` of `styles.css`                                                                                                                                     | Web      | Two columns: three in the Muro. The Carodex keeps two                           |
| `WallMemory` and `SEGMENTS` of `features/wall`                                                                                                                  | Web      | They go by `WallScope`, which keeps its two (R403)                              |
| The steps that touch a segment: `choose` of `support/wall.ts`, `chooseRanking` of `support/ranking.ts`, `openFamily` and `touchSegment` of `support/carodex.ts` | Fix pass | They wait for 400 ms after it (R433), which the Carodex of 5.3 has too          |
| R309 of 8.1, «Ver más»                                                                                                                                          | Fix pass | Where the focus goes no longer depends on the button having had it (R435)       |

`access.test.ts` and `wall.unit.test.ts` refuse `scope=ranking`, and still do. The list comes from reading the spec files, not from a run. One that breaks and is not here is a fault of the track that broke it.

## Where the documents disagree (PINNED)

| What                                                                                                | Which holds                                                                                                               |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| E08-REQ-61: «con el título “Esta semana”»; `EXPERIENCE.md`: the title of the screen is «Muro»       | Both: «Muro» is the `h1` and «Esta semana», the `h2` of the segment (D-E08-56)                                            |
| `DESIGN.md`: a name takes two lines at most; `EXPERIENCE.md`: names are never cut                   | They are never cut (D-E08-59)                                                                                             |
| `EXPERIENCE.md`: «1. Familia Olivo Uno»; `DESIGN.md` and Clan: the name                             | The first is heard and the second, seen (D-E08-57)                                                                        |
| E08-REQ-57: `interaction.*`                                                                         | The four of R390. There is no other today, and a new one is not counted until OKR-1 counts it                             |
| The design, as it was: about 600 rows                                                               | Up to 971, on a Monday, with 40 Members who play every day (R399). It does not grow with the history                      |
| `EXPERIENCE.md`, as it was: the ranking is never empty, and always the week that is going on        | It is empty while nobody could have played (D-E08-70), and a Monday shows the week before (D-E08-69). The text is changed |
| D-E08-07: without a history                                                                         | It still has none: the week before is there for one day, and none can be asked for (R388)                                 |
| E08-REQ-57: the days of the week                                                                    | The finished ones, as E08-REQ-56 says                                                                                     |
| The spine, AD-20: no epic writes its own filter of retired Members; the query of the design has one | `listRoster` says who counts (R398). The one of the query saves rows, and whoever is not in both does not count           |
| `EXPERIENCE.md`, «Visita»: opened from «Clan, Muro, ranking o resumen»                              | Not from the ranking, as that same row says for E08                                                                       |
| The mockup `muro`: no foot, «Familia Norte – tu familia» in one line                                | The foot, and «tu familia» under the name                                                                                 |

## Requirement → who builds it and who tests it

| E08-REQ | Rules                        | Built by             | Tested in                                                       |
| ------- | ---------------------------- | -------------------- | --------------------------------------------------------------- |
| 54, 55  | R387 to R389                 | API; its shape, done | `ranking-access.test.ts`, `wall.unit.test.ts` of the contracts  |
| 56      | R391, R392, R404, R413, R422 | API, web             | `weeks.unit.test.ts`, `ranking-week.test.ts`; browser           |
| 57      | R390, R393                   | API                  | `ranking.test.ts`                                               |
| 58      | R394, R420, R421             | API                  | `weeks.unit.test.ts`, `ranking.unit.test.ts`, `ranking.test.ts` |
| 59, 60  | R393, R395 to R397           | API                  | `ranking.unit.test.ts`, `ranking.test.ts`                       |
| 61      | R403, R404, R411, R416       | Web                  | Browser                                                         |
| 62, 64  | R404 to R407, R417           | Web                  | Node; browser                                                   |
| 63      | R408, R413, R424             | Web                  | Browser                                                         |
| 65      | R409 to R412, R423           | Web                  | Node; browser                                                   |
| 66      | R387 to R398, R420 to R422   | Tests                | Those of the API                                                |
| 67      | –                            | Tests                | Browser (`@ci`)                                                 |
| 72      | R400                         | Done                 | `node/sql-and-migrations.test.ts`                               |
| 73      | R399                         | API                  | `ranking-cost.test.ts`                                          |

## Not testable here

- The rows and the CPU of a deployed D1: only the panel of Cloudflare says it. Those of R399 are of the local one.
- That `0016` is applied to a D1 that already has facts.
- What a real screen reader says of a list without its own numbers.
- Whether a child understands, with `todayCounts`, why the bar does not move today, and that «La semana pasada» is another week.
- Whether a child understands the bars, and whether a Family that plays little feels encouraged or pointed at (R-E08-02): people tell.

## Rulings of the convergence

By the orchestrator, on 2027-01-01. Those with a decision, which is in the design: Decidido por el orquestador; pendiente de revisión del responsable de producto.

- **R425. The hook of the ranking** is `rankingStore({ between, around })` of `support/store-hooks.ts` (R398). `hookedStore({ read })`, which «Seeds and time» named, waits for a read of a Carogotchi, and this route makes none: with it a test of R398 would pass without anything having happened between the two reads. `steps()` says what ran and in which order, and a test checks it.
- **R426. Whoever is seen by only one of the two reads does not count** (R398), whichever of the two it is: neither above nor below the line, and their Family is left out if nobody else is in both.
- **R427. Who reads is retired while it is read** (R387, R398, D-E08-74): that one answer is still a 200, with their `memberId`, and without their Family if they were alone in it, so none has `own`. It tells nothing that they could not have read a moment before. The next request is `unauthenticated`.
- **R428. Somebody is created between the two reads**, in a Family that was there or in one of their own: the answer is the one of before. In the next one they add nothing until tomorrow (R420), and the new Family is there with its bar empty (R395).
- **R429. Forced colours** (R417, D-E08-73): the filled part of a bar has another system colour as its background than the empty one, `CanvasText` over `Canvas`. Its edge and its name do not tell how full it is.
- **R430. `forbidden` while «Ranking» is open** (R410), on opening it or on coming back: the web starts again without a word, in Casa if the same Member is still there, and the Muro still opens in «Ranking» for them. With another profile there is nothing left of what was read, neither for them nor for the first one if they come back (R411).

Ties are as R396 says: they share `position` and the next one is not skipped, so 1, 1, 2, and if nobody has played every Family is 1 in the answer, which the web does not show (R432).

## Rulings of the fix pass

Of 2027-01-01, after the independent review and the browser QA. D-E08-75 is of the product owner. D-E08-76 and D-E08-77: Decidido por el orquestador; pendiente de revisión del responsable de producto.

- **R431. Of each Member, no more played days than possible ones** (R394, R420). One of before the day on which they arrived counts for nothing, and does not make up for a day that another one of the Family did not play. No command leaves one: nobody acts before they are created. A change of the time zone of the Clan or a repair could, and then 1 of 0 gave a `score` of `null`, which the web refuses: the ranking failed for everybody.
- **R432. Without positions while nobody has played** (D-E08-76). If the `score` of every Family is 0, no position is seen or heard: there is no `[data-position]`, the name is heard as «Familia Olivo Uno», without a number, and the bar, empty, is hidden from the screen reader, so it is no `img` and nothing says «Puesto». The names, «tu familia», the empty bars, `todayCounts` and `rankingFoot` stay. The answer is as it was, with every `position` at 1 (R396), and the web tells by `hasPositions(families)`. With one Family over 0 they are all there again, also those of the ones at 0.
- **R433. The second touch on a segment** (R415). A touch that changes the segment holds what takes a touch on the screen and the bar of the tabs for 400 ms, as R306 and R322, because each segment has its own scroll and «Yo» or an entry may come under the finger. It is `holdTabs`, in `Segments`, so the Carodex has it too, and there it also covers «Yo». The dropped touch does not move the focus. The keyboard never waits, and the arrows hold nothing.
- **R434. The keyboard on the bar of the tabs does not move the page** (R411, R414). The bar is `sticky` at the bottom and is always in view, but it is inside the `scroll-padding-bottom` that keeps the rest from being under it, so the browser took a tab with the focus for hidden and scrolled, and that place was kept as the one of the segment. The `scroll-margin-block` of `.tab` makes up for it. In a window lower than 480 px, where the bar is at the end of the page, it does scroll to it.
- **R435. The focus after «Ver más»** (R309 of 8.1) goes to the first new entry also if the button did not have it: Safari gives the focus to no button that is touched, and leaves it in `main` or where it was. It only stays if the person has moved it since the touch.

## Accepted, and noted

Of the review. Nothing changes because of them.

- **More than 500 rows of the roster** (`apps/api/src/features/clan/roster.ts`, from before this story): `listRoster` leaves out those past its limit without saying so, and a Family that is there does not come out, against R395, nor in Clan. `listMemberDays` throws at its own. It is far over what a family clan has.
- **No limit on how often it is read**, as the Muro (AD-116): a hostile client with a session can use up the rows of the day.
- **A `week.kind` that the web does not know makes it refuse the whole answer** (R389). If it had one before, that one stays and nothing says so.
- **For PostgreSQL (AD-22)**: there `SUM` gives a `BIGINT`, which the usual drivers hand over as text, and `played_days` of `listMemberDays` would be joined and not added up. Whoever moves it converts it in the adapter.
