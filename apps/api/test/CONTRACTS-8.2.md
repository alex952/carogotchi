# Contracts for the three tracks – story 8.2

What the tracks of story 8.2 share: «Quien vuelve ve lo que pasó mientras no estaba», E08-REQ-30 to 53 and 68 to 71. The design is `arch-epic-vida-del-clan.md` (AD-113, AD-115 to AD-117), the shapes are in its `contract.yaml`, the texts in `EXPERIENCE.md`, «Mientras no estabas», and the anatomy in `DESIGN.md`. The decisions D-E08-01 to D-E08-55 hold here. The contracts of earlier stories, up to [CONTRACTS-8.1.md](./CONTRACTS-8.1.md) with its rulings, still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` beyond what this file names.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree. The product owner has yet to review it.
- The rules go on from those of 8.1, **R327** to **R377**, so that a number names one rule in the whole project. The fix pass reworded R336, R352, R374 and R377 and added **R379**, **R381**, **R384** and **R385**, at the end, and the simplify pass **R386**; R380 is in [CONTRACTS-8.1.md](./CONTRACTS-8.1.md).
- **Who returns** is the Member of the session. A **fact** is a row of the Activity. The **mark** is the `seq` up to which they have seen. The **summary** is the last screen, the one with the rows.
- The invented names of the examples: Noa, Gil and Iris are Members, Brisa is of Iris, and Musgo, of Noa. Unless it says otherwise, who returns is Iris.

Of other stories and not of this one: the ranking (8.3), any notice while somebody plays (E10). Text at 200 % is not a requirement (D-E05-47).

## The rulings

By the orchestrator, on 2026-12-31. Each one: Decidido por el orquestador; pendiente de revisión del responsable de producto. Their whole text is in the design, «Decisiones al empezar a construir».

| Decision | What it says                                                                                               | Rules      |
| -------- | ---------------------------------------------------------------------------------------------------------- | ---------- |
| D-E08-32 | «Atrás», Esc and the back of the browser go to Casa from any step, and mark nothing                        | R350, R352 |
| D-E08-33 | «¡Vale!» marks up to what the steps showed, also if the summary has been read again                        | R360, R361 |
| D-E08-34 | When it is asked for on coming back, and by which clock                                                    | R348, R349 |
| D-E08-35 | An egg that the cut of 200 parts from its date is not told of                                              | R336       |
| D-E08-36 | An egg of «Así están ahora» is «Huevo», also when heard. Without anybody to show, the section is not there | R358       |
| D-E08-37 | One thing at a time in the summary                                                                         | R362       |
| D-E08-38 | Each step waits 400 ms, and so does what comes after. Longer after another step: R381, R386                | R352, R363 |
| D-E08-39 | The layer of the gift, only after «¡Vale!»                                                                 | R363       |
| D-E08-40 | Every way in asks for it, but the two of E08-REQ-69                                                        | R346       |

Approved before and built here: D-E08-11 (`memberId`), D-E08-12 (`emotes`), D-E08-14 (the scene of E07), D-E08-21 (whoever had the date is not told of their egg), D-E08-22 (the mark does not say when) and D-E08-23 (no first mark).

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track      | Files                                                                                                                                                 |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API**    | `packages/contracts/src/**` and `apps/api/src/**`, each with its `*.unit.test.ts`                                                                     |
| **Web**    | `apps/web/**`                                                                                                                                         |
| **Tests**  | `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                                  |
| **Nobody** | `apps/api/migrations/**`, `apps/api/vitest.config.ts`, every `package.json`, `pnpm-lock.yaml` and what the next table calls complete: it is escalated |

**The test track runs no browser test** (`docs/process/epic-loop.md`): its spec files pass the type check and `playwright test --list`, and run for the first time when the tracks meet.

## What this commit has

| Complete: it only changes by escalation                                                                                                                                                                         | Without logic                                                                                                                                                                |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0015_activity_seen.sql`                                                                                                                                                                                        | Both routes: they check the body and the session, and then answer `internal`. They are in `PENDING`                                                                          |
| In `wall.ts` of the contracts: `whileAwayResponseSchema`, `markSeenRequestSchema`, `markSeenResponseSchema`, `whileAwayPayloadSchemas`, `WHILE_AWAY_COUNTS`, `WHILE_AWAY_FACTS` (200) and `WHILE_AWAY_ROWS` (5) | `readMark`, `listReceivedFacts`, `lastSeq` and `advanceMark` (`features/activity/seen.ts`); `listPendingEggKeys` (`features/grants/grants.ts`)                               |
| `usesSchema` and `levelSchema`, which `interactions.ts` exports now                                                                                                                                             | `summariseWhileAway`, `readWhileAway` and `markSeen` (`features/wall/while-away.ts`)                                                                                         |
| The actions `whileAway.read` and `whileAway.markSeen`, with their rows in `policy.unit.test.ts`, `entry/all-routes.test.ts` and `social/inv7.test.ts`; the body in `examples.ts`                                | The pure functions of `apps/web/src/features/wall/while-away.ts`: `hasNews`, `stepsOf`, `isAnotherDay`, `friendsText`, `countsText` and `replyLabel` (and `countedBy`, R376) |
| `activity_seen` in `TABLES` and in `forgetGame`; the seeds of «Seeds and time» and the `LABELS` of story 8.2                                                                                                    | The screens, the step of the entry and the layer in Casa: nothing of it is here                                                                                              |

**Nothing is left red.** The API was checked on 2026-12-31 with a whole implementation, since thrown away: the answers, the eggs, the cut of 200, the marks and the number of queries are what came out of it.

`activity` imports no other module of `features`, and none imports `wall` (D-E08-10). Only `activity/seen.ts` writes `activity_seen`.

## Who may, and what goes in

- **R327. Two routes**, for any Member with a session, whatever their role, and only about their own. Neither has an `{id}`.

| Who asks                                            | `GET /api/while-away` (`whileAway.read`) | `POST /api/while-away/seen` (`whileAway.markSeen`) |
| --------------------------------------------------- | ---------------------------------------- | -------------------------------------------------- |
| No session, only a pass, or a retired Member        | 401 `unauthenticated`                    | The same                                           |
| A session with a temporary PIN                      | 403 `forbidden`                          | The same                                           |
| A Member, a family admin or the clan admin, any PIN | 200, about themselves                    | 200, on their own mark                             |

- **R328. The answer of the `GET`** has eleven keys, always all of them: `{ serverNow, memberId, today, nextDayAt, upToSeq, eggs, people, more, dates, carogotchis, emotes }`. It takes no query, and what comes in one is not looked at. It never writes: neither the mark, nor what time has changed; only the session is renewed, and not even that with `X-Refresh: auto`.
- **R329. The body of the `POST`** is `{ memberId, upToSeq }` and no key more: neither `commandId` nor any other. It is refused in this order, and a refusal saves nothing:

| What                                                                                                      | Answer                                             |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `Origin` missing or of elsewhere                                                                          | 403 `forbidden`                                    |
| `memberId` missing or not a UUID; `upToSeq` missing, negative, with decimals, in a text or not a safe one | 422 `validation_failed`, with its name in `fields` |
| A key too many                                                                                            | 422 `validation_failed`, with that key             |
| The session, as in R327                                                                                   | 401, 403                                           |
| `memberId` of another profile, whatever `upToSeq` is (D-E08-11)                                           | 403 `forbidden`                                    |
| `upToSeq` over the mark and over the last fact that they can be told of (R379)                            | 422 `validation_failed`, `["upToSeq"]`             |

## What the answer tells

- **R330. Which facts**: those with a `seq` over the mark, whose **owner** is who returns, whose actor is **somebody else**, and of these types: `visit.made`, `interaction.help`, `interaction.gift`, `interaction.date`, `interaction.emote` and, only with `origin` `friendship`, `egg.granted`. So never: what one does with one's own, what time does (`became_sick`, `became_sad`), `carogotchi.recovered`, `friendship.level_up`, another egg, nor what who returns did to others. A fact about one of theirs that rests now counts all the same.
- **R331. The mark** is one for each Member and holds on all their devices. **Seen** means that they have touched «¡Vale!» on what that answer told, and nothing else does it: neither reading it, nor opening the screens, nor leaving them. Without a row it is 0 (E08-REQ-68): so a new Member, who has no facts, is told nothing, and one who was there before this story is told of all that has happened.
- **R332. In order of `seq`, 200 at most** (E08-REQ-34), from the oldest. `upToSeq` is the `seq` of the last one read or, without any, the mark. It is `seq` and never the instant that decides: a fact that is saved late, with an instant of long ago, is told the next time.

| Mark | Facts after it, of others               | Told          | `upToSeq`         | The next time, after marking |
| ---- | --------------------------------------- | ------------- | ----------------- | ---------------------------- |
| None | None                                    | Nothing       | 0                 | Nothing                      |
| 40   | Only of one's own                       | Nothing       | 40                | Nothing                      |
| 40   | 200 eggs of one's own dates, and a help | The help      | That of the help  | Nothing                      |
| 40   | 43, 44, 47, 50                          | The four      | 50                | Nothing                      |
| 40   | 230                                     | The first 200 | That of the 200th | The other 30                 |

- **R333. `people`** (E08-REQ-35): one row for each actor of what R330 has but the eggs, whose friend gets no row for them. `member` is `{ id, displayName, avatarId }`, with the names of now. `counts` has always its five keys, 0 included, and counts facts: which help, which Emote, which item and which Carogotchi are not said. `clanDay` is that of their fact with the highest `seq` (PINNED), and the order is by that `seq`, the highest first. Five rows at most, cut after ordering; `more` is true only if there were six or more.

| `seq`, with mark 40 | Fact                                | Counts            |
| ------------------- | ----------------------------------- | ----------------- |
| 41                  | `care.performed` of Iris            | No: her own       |
| 43                  | `visit.made` of Noa                 | `visit` of Noa    |
| 44                  | `interaction.help` of Noa           | `help` of Noa     |
| 45                  | `carogotchi.became_sick` of Brisa   | No: nobody did it |
| 47                  | `interaction.gift` of Gil, to Brisa | `gift` of Gil     |
| 50                  | `interaction.emote` of Noa          | `emote` of Noa    |

So `upToSeq` is 50, `people` is Noa and then Gil, `more` is false and Brisa has `gifted` true.

- **R334. `replyTo`** (E08-REQ-36): the first of these that the Clan sees, or null. The Clan sees what `GET /api/clan` has: at home, of an active Member and of a known Species.
  1. The `other_carogotchi_id` of **the latest date** of that person among the facts read. If that one is not seen, an earlier date does not count.
  2. The first of theirs at home, by `created_at` and `id`, an egg included.

| That person                                       | `replyTo`                                     |
| ------------------------------------------------- | --------------------------------------------- |
| Had a date with Nube and has Bruma too, older     | Nube                                          |
| Had a date with Nube and then with Bruma          | Bruma                                         |
| Had a date with Nube, which rests now             | Bruma, the first at home                      |
| Only helped                                       | Bruma                                         |
| Only has an egg at home                           | The egg                                       |
| Is retired (E08-REQ-37), or has none that is seen | Null. The row stays, with its name and avatar |

- **R335. `dates`** (E08-REQ-38): `{ own, other, level, clanDay }` for each `interaction.date` read, `own` the one that was visited and `other` that of the actor, both as they are now. `level` is that of the fact: what the pair had with that date, and not later. One is left out if the Clan does not see either of the two, or if its `payload` cannot be read (PINNED), **before** the cut: the five with the highest `seq`, in order of `seq`. In `counts` it is counted all the same. Two dates of the same pair are two.
- **R336. `eggs`**: `{ grantId, speciesId, own, other }` for each `egg.granted` read, in order of `seq` (PINNED), if:
  - its grant, that of `friendship:{friendshipId}:{milestone}:{memberId}`, is still `pending`: one that is at home is not told of; and
  - its date is among the facts read, of the same instant and of the same two Carogotchis (D-E08-21). So whoever **had** the date is not told of their egg, and whoever was visited is. An egg whose date is not over the mark and before it is not even read (R377). If the date was the 200th and the egg comes in the next read, it is not told of either: it waits in «Huevos esperando» (D-E08-35).

  `own` and `other` are those of its payload, null for one that the Clan does not see. `speciesId` is that of the grant. An egg whose payload cannot be read is left out. As its date is there, `eggs` never comes with `people` empty; the web does not count on it.
- **R337. `carogotchis`**: those of who returns that the Clan sees, by `created_at` and `id`, **as they are at `serverNow`** and never as a fact says: one that has fallen sick and nobody has saved is `sick`. Each is a `Mini` and `gifted`, true if one of the facts **read** is an `interaction.gift` on it, also a toy. The list may be empty.
- **R338. The rest.** `emotes` is `{ used, max }` of who returns, on `today`. `today` is the Clan day of `serverNow`, and `nextDayAt`, the instant at which the next one starts, in Madrid:

| `serverNow`            | `today`      | `nextDayAt`            |
| ---------------------- | ------------ | ---------------------- |
| `2027-01-04T12:00:00Z` | `2027-01-04` | `2027-01-04T23:00:00Z` |
| `2027-01-04T23:00:00Z` | `2027-01-05` | `2027-01-05T23:00:00Z` |
| `2027-03-28T10:00:00Z` | `2027-03-28` | `2027-03-28T22:00:00Z` |

## Marking it as seen

- **R339. 200 `{}`** (E08-REQ-39), whether or not the mark has moved. It makes the row if there is none and then goes up to `upToSeq`, only if that is higher. It leaves no fact, no receipt and no use of the day, and does not count among the 400 commands. Repeating it changes nothing: that is all its idempotency, and why it has no `commandId`.

| Mark | Arrives, in this order | Stays                       |
| ---- | ---------------------- | --------------------------- |
| None | 0                      | A row, with 0               |
| 40   | 30                     | 40                          |
| 40   | 57, 52                 | 57                          |
| 40   | 57, 57                 | 57                          |
| 40   | One over the last fact | 40, and `validation_failed` |

- **R340. At the same time as something else:**

| What happens                                                                  | What comes of it                                                     |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Two devices of one Member mark 57 and 52, in any order                        | 57, and 200 for both                                                 |
| Both make the first mark at once                                              | One row, the higher one, and 200 for both                            |
| Somebody helps between the read and the mark                                  | Its `seq` is over `upToSeq`: it is told the next time                |
| A change of long ago is saved between the read and the mark                   | The same, whatever its instant                                       |
| One device marks, and the other still shows the summary                       | Its «¡Vale!» is 200 and changes nothing. Its next read tells nothing |
| An egg is brought home between the mark and the next read, or before the read | It is not told of                                                    |
| The batch collides three times                                                | 409 `conflict`, and nothing is saved                                 |

- **R341. Retired.** One who returns after being reactivated has the mark that they had. One who is retired between the read and the mark gets `unauthenticated`, and nothing is marked (R372).

## What it costs, and what it does not tell

- **R342.** At most **6** queries besides those of the session: the mark, the facts, the Carogotchis, the uses, the grants and the Members. As many with 10 facts as with 500, and with 3 Members as with 40. The facts go in by `activity_owner_seq` with `owner_member_id = ? AND seq > ?`, the grants by `grants_member` and the mark by its key; nothing is sorted apart.
- **R343. The migration** `0015` makes `activity_seen` and nothing else: `member_id` (`TEXT`, primary key, of `members`) and `last_seen_seq` (`INTEGER`, 0 or more), both required, `STRICT`. There is no column that says when (D-E08-22), nor any data migration.
- **R344. What a Member learns** (INV-1, INV-6, INV-7): who did what to **their own**, and how many times. Of nobody else's: no answer of these routes has a fact whose owner is another Member, and nobody can ask for that of another, an administrator neither. No hour goes out: neither `occurredAt`, `recordedAt` nor the `seq` of a fact, at any depth, but `upToSeq`. Nobody is told whether somebody has seen what they did, nor when. Nothing says why a `replyTo` is null. Marking changes nothing of any Carogotchi: in `social/inv7.test.ts` it is `harmless`. The log has the two routes without `upToSeq`, `memberId` or any name (AD-16).

## Web: when it opens

- **R345. There is a screen only with news**: `people` or `eggs` is not empty (`hasNews`). `dates`, `more` and `carogotchis` alone open nothing. Without news, Casa, and nothing is marked (E08-REQ-42).
- **R346. When it is asked for** (E08-REQ-41 and 69, D-E08-40): once on each way into Casa, before Casa is painted, under the loading screen of always and with neither Casa nor its bar behind it.

| Way in                                                                                    | Is it asked for? |
| ----------------------------------------------------------------------------------------- | ---------------- |
| The PIN; the app opens, or is reloaded, with a session                                    | Yes              |
| A new PIN after a temporary one; a new profile; the web starts again with another profile | Yes              |
| The session ended in Casa or in this very screen, and the PIN goes back to Casa           | Yes              |
| The PIN goes back to where the session ended: a tab, a visit, «Yo», administration        | No               |
| «Aquí no se puede pasar», and from there to Casa                                          | No               |

This request has no `X-Refresh` (PINNED). That of R349 has `X-Refresh: auto`.

- **R347. It never keeps anybody out of Casa**: if it fails in any way, is of another `memberId`, or has not answered in 10 s, Casa opens, says nothing and nothing is marked. An answer that comes later is dropped. There is no `retry`. If the session is over, or is of somebody else, it is Casa that finds out, as ever.
- **R348. Another day** (E08-REQ-70, D-E08-34): `isAnotherDay(answer, elapsedMs)` is `serverNow + elapsedMs >= nextDayAt`, with the last answer that this page has had for that Member, news or not. Without any answer it is true. `elapsedMs` is the difference between two readings of `Date.now()`, never of `performance.now()`, which may stop while the phone sleeps. No time zone is used.

| `serverNow` of the answer | `nextDayAt`   | `elapsedMs` | Another day |
| ------------------------- | ------------- | ----------- | ----------- |
| 1799064000000             | 1799103600000 | 0           | No          |
| 1799064000000             | 1799103600000 | 39599999    | No          |
| 1799064000000             | 1799103600000 | 39600000    | Yes         |
| No answer                 | –             | Any         | Yes         |

- **R349. On coming back to the app** (E08-REQ-70 and 71), as `useReturn` says: it is asked for if it is another day, Casa is on the screen, nothing covers it (a sheet, a question) and nothing waits for an answer. If any of these is not so, nothing is asked, and the next time that all are, it is. Casa stays as it is meanwhile, without a loading screen. With news, the screen opens over Casa; if by then somebody has opened or sent something, the answer is dropped and it is still to be asked for (PINNED). Without news, or if it fails, nothing is seen. On the same day it is not asked for.
- **R350. One step over Casa** (E08-REQ-69): it is one level of the history, whatever screens it has. It opens once for each answer: neither forward nor a change of tab brings it back. A reload starts again, and it opens again if it was not marked. It has neither the bar of tabs nor «Yo».

## Web: the steps

- **R351. The order** (`stepsOf`): each of `eggs`, each of `dates`, both as they come, and the summary, which is always the last one. With 2 eggs and 3 dates, 6 screens. None goes on or closes by itself. There is no way back to the one before.
- **R352. Every step** has «Atrás» (`back`) at its top left. «Atrás», Esc and the back of the browser go to Casa from any step, and mark nothing (D-E08-32); with a sheet open, Esc and back close only that. In an egg the buttons take neither a touch nor a key for the first 400 ms, and in **each** date, for the first 1000 ms (R381), with `aria-disabled` and looking as always (`settling`); Esc and the back of the browser work from the start. In the summary nothing takes a touch for its first 400 ms, or 1000 ms if it comes after another step (R386) (`holdTabs`, `dropHeld`), and the keyboard does not wait (D-E08-38). Each one opens at its top.
- **R353. An egg** (E08-REQ-43): the title, which is `h1` and the name of `main`, is `friendshipEgg`; the egg of its Species in `pet-screen`, in `wobble`, an image named `friendshipEggAlt`; `areFriends(own, other)`, or no line and no gap if either is null or has no name (`friendsText`); and `seeEgg`, `button-primary`, which only **goes on to the next step**. It does not bring the egg home, sends nothing and works without a connection: the egg waits in «Huevos esperando». There is no «Luego». No Species is named, seen or heard.
- **R354. A date** (E08-REQ-44, E07-REQ-57, D-E08-14): the scene of 7.1 (R188 to R191 and R195) with `own` on the left, `other` on the right and the hearts of its `level`, and with these differences: «Atrás» over the title; `goOn`, «Seguir», in the place of «¡Vale!»; under it `skip`, «Saltar», `button-secondary`; and never `leveledUp`, neither seen nor heard. `goOn` goes to the next step. `skip` leaves out all the dates that are left and goes to the summary; it is there also in the last one (PINNED). `dateHeard(own, other, level)` is announced once for each. With less motion, the still image of R189. Each date starts its scene and its hearts again, also if it is of the same pair.
- **R355. The summary** (E08-REQ-45 and 46), from top to bottom: «Atrás»; `whileAway`, `h1` and the name of `main`; the list of people, one `card` each in the order of the answer; `seeAllInWall`; `howTheyAre`; and «¡Vale!» (`okay`), `button-primary`, as wide as the screen. With `people` empty there is no list, and the rest stays.
- **R356. A row**: the avatar at 32 px, the name, and for each thing that they did its icon ×2 and its words (`countsText`), in this order and without those that are 0. A row whose counts are all 0 has only its name. Nothing says a day nor an hour (A-E08-12).

| Count   | Icon         | With 1   | With 2 or more |
| ------- | ------------ | -------- | -------------- |
| `visit` | `wall-visit` | 1 visita | 2 visitas      |
| `help`  | `help-feed`  | 1 ayuda  | 2 ayudas       |
| `gift`  | `gift`       | 1 regalo | 2 regalos      |
| `date`  | `date`       | 1 cita   | 2 citas        |
| `emote` | `emote`      | 1 emote  | 2 emotes       |

- **R357. «Ver todo en el Muro»**, `button-secondary`, under the rows and only with `more`. It opens the Muro in «Familia», at its top, whatever segment it was left in, in the place of this screen: back from there goes to Casa. It marks nothing, so the summary comes back on the next way in. Nothing says how many people are left, nor how many dates.
- **R358. «Así están ahora»**: `howTheyAre` and one thumbnail for each of `carogotchis`, as those of the strip of Casa, with its badge and its name, or «Huevo». None can be touched or is chosen. Each is heard as `petAlt(name, stage, state)` and an egg as `egg`, without its warmth (D-E08-36). With `carogotchis` empty, neither the title nor the list. They are those of the answer: nothing refreshes them here.

## Web: «Responder»

- **R359. The button** (E08-REQ-47): in a row whose `replyTo` is not null, and in no other. It is seen as `reply` with the squares of `emotes` under it, and named `replyLabel`: «Responder a Noa, quedan 5 hoy», «Responder a Noa, queda 1 hoy», «Responder a Noa: vuelve mañana». With none left it has the moon and `tomorrow` in the place of the squares, looks not available, has `aria-disabled` and can be touched: it says `comeBackTomorrow` and opens nothing. The uses are of the day, so every row has the same ones. It does not say which Carogotchi gets it.
- **R360. Sending** is that of 6.3 (R115), to `replyTo`: the sheet `emoteSheet`, one touch sends and closes, `memberId` of who returns and a new `commandId`. The same person can be answered more than once. Then, without leaving the screen, and **never marking anything**:

| What comes                                            | What is seen                                                                                               |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 200                                                   | `emoteSent`, and the uses of its `interactions.emote` in every row                                         |
| `daily_limit_reached`                                 | `comeBackTomorrow`, and every row without uses, without reading again (PINNED)                             |
| `not_found`, `validation_failed` or `state_changed`   | `hasChanged`, without `retry`, and the summary is read again, with `X-Refresh: auto`                       |
| `conflict`, any other failure, 10 s without an answer | `actionFailed` and `retry` in that row, which sends the same request, `commandId` included. Never two uses |
| `forbidden`; `unauthenticated`                        | The web starts again; the PIN                                                                              |

What is read again takes the place of the rows, `more`, «Así están ahora» and the uses. No egg nor date is shown because of it, and `upToSeq` stays that of the first answer (D-E08-33). If it has no news, because another device has marked them, Casa opens (PINNED). If it fails, all stays as it was. While it waits, «Responder» is sunken. What is said stays until the next thing is done.

## Web: «¡Vale!» and after

- **R361. «¡Vale!»** (E08-REQ-48) sends `{ memberId, upToSeq }`, the `upToSeq` of the answer that opened the screen. It is sunken until the answer, and only a 200 opens Casa. A failure of any kind, or 10 s without an answer, says `actionFailed` and the screen stays: «¡Vale!» itself tries again, and there is no `retry`. `forbidden` and `unauthenticated`, as in R360. If the app is closed before the 200, it opens again on the next way in. What came after the read is told the next time.
- **R362. One thing at a time** (D-E08-37). While an Emote waits, no «Responder», `seeAllInWall` nor «¡Vale!» does anything, and «Atrás» works. While «¡Vale!» waits, nothing does, «Atrás», Esc and back included. Without a connection: the band; «Responder», `seeAllInWall`, `retry` and «¡Vale!» are disabled; «Atrás», `seeEgg`, `goOn` and `skip` work.
- **R363. Casa after it** (E08-REQ-49, D-E08-39). It is as ever, read as ever, and for 400 ms neither the bar nor what is in it takes a touch. After «¡Vale!», those with `gifted` have the layer `gift`, still, over their state while they are the one on the screen, also asleep or sick. While another action plays, its layer takes its place, and then `gift` comes back. It lasts while the page is open and the session is of that Member: neither a reload nor another profile has it. It has no text. After «Atrás» or `seeAllInWall` there is none.

## Heard, focus and layout

- **R364. The focus.** An egg opens on `seeEgg`; a date, on `goOn`; the summary, on its title. The order is «Atrás», each «Responder», with its `retry` after it, `seeAllInWall`, «¡Vale!». The sheet opens on «Hola», keeps the focus in it, and returns it to its «Responder», or as R369 says if that is gone. After a failure of «¡Vale!» it stays there. In Casa it goes to the pet, after «¡Vale!» and after «Atrás» (PINNED); in the Muro, to the tab «Familia». Everything works with Tab, Enter and Space, with a ring in view, and what is touched is 48 px high at least. What is said is announced once, in a polite live region.
- **R365. Layout** at 360×740, 320×480 and 1280×800: nothing scrolls sideways and no word or name is cut, with names of 12 letters and `counts` of 200. The page scrolls down to «¡Vale!» if it does not fit. The counts, «Responder» and the thumbnails go to the next line before anything is cut. At 360×740 the egg and the date show their buttons without scrolling.
- **R366. Forced colours**: the icons of the counts and their outlines as in R315, a full square from an empty one, a «Responder» without uses by its dashed border, the moon and the edge of each card. With less motion, the egg is still, a date is its still image, and nothing slides in.
- **R367 (PINNED). For the tests.** Each thing by its role and its name, and besides:

| What                        | How                                                                                                                                            |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| The step that is seen       | `main`, by its name: `friendshipEgg`, `dateScene` or `whileAway`                                                                               |
| The people                  | `li[data-person]`, whose value is the `id` of the Member, in the only list with them. The avatar in `[data-avatar]`                            |
| A count                     | `[data-count]` in its row, whose value is the key of `counts`; its text is that of R356 and its icon, `[data-wall-icon]` with the name of R356 |
| «Responder» and its squares | The button of its row; `[data-limit="emote"]` with `.limit-square[data-full]`, as in a visit                                                   |
| «Así están ahora»           | A list named `howTheyAre`; in it, an image for each one, and its drawing, `data-testid="pet-sprite"`                                           |
| The hearts of a date        | The `meter` «Amistad», as in 7.1                                                                                                               |
| The layer in Casa           | `[data-layer="gift"]`                                                                                                                          |

**Texts.** All of them are in `LABELS`. New, in «Story 8.2»:

| Label                            | Text                                                                                                           |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `whileAway`                      | Mientras no estabas                                                                                            |
| `areFriends`, `friendshipEggAlt` | «Brisa y Musgo son amigos», «Huevo de amistad»                                                                 |
| `skip`                           | Saltar                                                                                                         |
| `didCount`                       | The table of R356                                                                                              |
| `reply`, `replyTo`               | «Responder», «Responder a Noa, quedan 5 hoy», «Responder a Noa, queda 1 hoy», «Responder a Noa: vuelve mañana» |
| `seeAllInWall`                   | Ver todo en el Muro                                                                                            |
| `howTheyAre`                     | Así están ahora                                                                                                |

Of before: `friendshipEgg` «¡Huevo de amistad!», `seeEgg` «Ver huevo», `dateScene` «¡Cita!», `closerFriends` «Brisa y Musgo son más amigos», `onADate`, `dateHeard`, `goOn` «Seguir», `okay` «¡Vale!», `back` «Atrás», `egg` «Huevo», `petAlt`, `tomorrow` «Mañana», `comeBackTomorrow` «Vuelve mañana», `emoteSheet` «Envía un emote», `emoteSent` «Emote enviado», `hasChanged` «Ha cambiado. Mira otra vez», `actionFailed` «No ha podido ser», `retry` «Reintentar» and `offline` «No hay conexión».

**Art: none is new.** `wall-visit`, `help-feed`, `gift`, `date`, `emote`, the moon, the hearts, the layer `gift` and `date-hearts` are built.

## Which layer proves each rule

As low as it can be. «Node» is `node/while-away.test.ts`, which imports the pure functions of the web as `node/dates-to-egg.test.ts` does, without a browser. There are no component tests in the repository yet.

| Rules                                                        | Layer                                                            |
| ------------------------------------------------------------ | ---------------------------------------------------------------- |
| R327 to R342, R344                                           | API                                                              |
| R328, R329 (shapes), R335 and R336 (payloads)                | Contracts: `wall.unit.test.ts`, done here                        |
| R343                                                         | API and Node                                                     |
| R345, R348, R351, R356, R359 (its name), R353 (its sentence) | Node: every row of each table. The browser sees one case of each |
| R346, R347, R349, R350                                       | Browser: they are of the history, the clock and the entry        |
| R352, R354, R355, R357, R358, R360 to R363                   | Browser                                                          |
| R364 to R366                                                 | Browser: focus, layout and colours                               |
| R367                                                         | None by itself                                                   |

No test is of `packages/rules`: nothing here is a rule of the game.

## Seeds and time

**API**, in `support/wall.ts`:

- `whileAwayOf(phone, headers)`: the answer as it was sent, with no key left over. `WHILE_AWAY` and `SEEN` are the paths. `sendSeen(phone, memberId, upToSeq, changes)`.
- `marks()`: every row of `activity_seen`. `seedMark(memberId, seq)`.
- `seedWallFact` returns the `seq` of what it saves now, besides what it did.
- `seedFriendshipEgg({ owner, friend, own, other, at, friendshipId, milestone, isAtHome })`: the grant and the fact of one egg. Its date is seeded **before** it with `seedWallFact('interaction.date', { actor: friend, owner, pet: own, other, at })` and the same `at`. `seedDateWithEggs` of 8.1 has neither a grant nor the ids of the pair: it is not for these tests.
- `hookedStore({ read })`, `watched(phone)`, `expectOnlyRead(phone, path)` and the clock are those of before. The facts of the real commands are those of `support/social.ts` and `support/friendship.ts`.

**Browser**, in `e2e/support/database.ts`:

- `giveFacts` of 8.1. The highest `seq` is of the **last** of its list, which is the oldest: the order of the rows is that of `seq`.
- `giveDateWithEgg({ actor, owner, pet, other, daysAgo, payload }, speciesId)`: a date and the egg that it gave to `owner`, which waits. It returns the id of the grant.
- `markOf(name)`: the mark, 0 without a row. `markAsSeen(name)`: as if they had touched «¡Vale!» on another device, after what has happened so far.
- `page.clock` for R348 and R349: only the clock of the page moves, and that of the server does not. So `nextDayAt` is still that of today, and what comes back is what has been seeded meanwhile.

## Tests to write

### API and Node

| File                                 | What it has                                                                                                                                                                                                          | E08-REQ            |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| `wall/while-away-access.test.ts`     | R327 to R329, R344: each role; no session, a pass, a temporary PIN, retired; each body that is refused and the order; another profile; nothing written by the `GET`; the log; nothing of another Member, no hour     | 31, 32, 39, 40, 52 |
| `wall/while-away.test.ts`            | R330 to R333, R337, R338: the table of R333 with real commands and with seeds; each type that is not told; 0, 200 and 230; 5 and 6 people; a sickness that nobody has saved; `gifted`; the uses; the days, in Madrid | 31, 33 to 35, 38   |
| `wall/while-away-dates-eggs.test.ts` | R334 to R336: the table of `replyTo`; 5 and 7 dates; one that rests, retired; an unreadable payload; an egg that waits, at home, of who had the date; the two owners of a real date; the cut of 200                  | 33, 36 to 38, 52   |
| `wall/mark.test.ts`                  | R331, R339 to R341: both tables; two devices; the first mark at once; a help and a late fact in between; no fact, receipt nor use                                                                                    | 39, 40, 50, 52, 68 |
| `wall/while-away-cost.test.ts`       | R342: as many queries with little and with much; the plan of each one                                                                                                                                                | 34                 |
| `wall/seen-schema.test.ts`           | R343: columns, the check, the key, `STRICT`; a Member of before has no row                                                                                                                                           | 30, 68             |
| `node/sql-and-migrations.test.ts`    | R343: `0015` has only that table, and no data                                                                                                                                                                        | 30, 68             |
| `node/while-away.test.ts`            | R345, R348, R351, R353, R356, R359: every row of their tables                                                                                                                                                        | 41 to 45, 47, 70   |

**Mutations worth trying** once it is built: `>=` in place of `>` over the mark; ordered by `occurred_at`; `upToSeq` as the highest of the whole Activity; the people cut before they are ordered; `more` with exactly five; the actor of an egg as one of the people; an egg whose date was one's own; an egg that is at home; the dates cut before those that are not seen are left out; the first five in place of the last; an earlier date for `replyTo`; `replyTo` of one that rests; `gifted` by a gift already seen; `carogotchis` as saved and not as they are; a mark that goes down; the profile checked after `upToSeq`; one use of the day for marking; a write in the `GET`.

### Browser, `e2e/specs/while-away.spec.ts`

| Test                                                                                                                                                                | Tag        | E08-REQ        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------- |
| **Un Miembro que vuelve ve quién visitó y ayudó a su Carogotchi y, tras «¡Vale!», no vuelve a salir**: with a real visit and a real help from another browser       | `@ci`      | 41, 45, 48, 51 |
| At 360×740, 320×480 and 1280×800: the three kinds of step, five people with the longest names and every count                                                       | `@desktop` | 43 to 46       |
| With the keyboard, from the egg to Casa: where the focus is in each step, the sheet, Esc in each one                                                                | `@desktop` | 47, 69         |
| Forced colours: the counts, the squares, the moon                                                                                                                   | `@desktop` | 45, 47         |
| The order: an egg, two dates, the summary; `skip` from the first date; less motion; nothing says `leveledUp`                                                        | –          | 43, 44         |
| Quick second touches: from the PIN, on `seeEgg`, on `goOn`, on «¡Vale!»                                                                                             | –          | 43, 44, 48     |
| No news, a read that fails, one that is late: Casa, unmarked; and Casa is not painted before the answer                                                             | –          | 41, 42         |
| R346: «Yo» after the session ended, and «Aquí no se puede pasar», ask for nothing; a reload does                                                                    | –          | 69             |
| «Atrás», Esc and back from each step: Casa, unmarked; forward does not bring it back; it opens again on entering                                                    | –          | 48, 69         |
| Coming back: the same day asks for nothing; the next one does, once; not from another tab nor with a sheet open, and then yes                                       | –          | 70, 71         |
| `more`: five rows, the Muro in «Familia», unmarked, back to Casa                                                                                                    | –          | 45             |
| «Responder»: 200 with the uses in every row; none left; spent elsewhere; gone, with a date that came meanwhile; lost and `retry`, one use; none with `replyTo` null | –          | 47             |
| «¡Vale!»: it fails and then goes; it is late; offline; what came after the read opens it again                                                                      | –          | 48             |
| The layer `gift` in Casa: after «¡Vale!», under a care, in another of theirs, after a reload; not after «Atrás»                                                     | –          | 49             |

`pnpm e2e:ci` goes from 73 to **74**.

## What changes of earlier stories

| Test                                                                                                                                                                                   | Who   | Why                                                                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `policy.unit.test.ts`, `entry/all-routes.test.ts`, `social/inv7.test.ts`; `TABLES`, `forgetGame`, `examples.ts`                                                                        | Done  | Two routes and a table                                                                                                                                                                  |
| `support/pending.ts`                                                                                                                                                                   | Tests | Empty again, once both have their logic                                                                                                                                                 |
| `friendship.spec.ts`, «its owner sees the Alegría…», the `@ci` test of 7.2 and «the other owner has the mark on «Todos»…»                                                              | Tests | An owner enters after a date: `markAsSeen` before it, but for the `@ci` one, which can go through the screens                                                                           |
| `gifts-emotes.spec.ts`, «its owner has the toy without a news mark…»; `visit.spec.ts`, «its owner sees the new state on opening Casa…»; `clan.spec.ts`, «a whole visit sends no care…» | Tests | The same. That nobody is told who did it (R91, D-E06-37) holds for Casa, and no longer for the app: this screen tells it, without the item nor which Emote. A reload in them asks again |
| `enter` of `e2e/support/social.ts`                                                                                                                                                     | Tests | It waits for Casa: a test of this screen needs a way in that does not                                                                                                                   |
| `DateScreen`                                                                                                                                                                           | Web   | It takes another last button, `skip` and «Atrás», and `leveledUp` is not compulsory. A visit sees the same as before                                                                    |

The list comes from reading the spec files, not from a run. One that breaks and is not here is a fault of the track that broke it.

## Where the documents disagree (PINNED)

| What                                                                                                                 | Which holds                                                                  |
| -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `EXPERIENCE.md` and `DESIGN.md`: a date is a still image; `EXPERIENCE.md`: the egg of who had the date may come back | The scene of E07 (D-E08-14), and it does not (D-E08-21)                      |
| `EXPERIENCE.md`: «con solo un huevo de amistad y nadie más»                                                          | It cannot happen since D-E08-21 (R336). The web draws it all the same (R355) |
| `EXPERIENCE.md`: each thumbnail is named as the alternative text of the pet                                          | But an egg, whose warmth is not in the answer (D-E08-36)                     |
| `EXPERIENCE.md`: hatchings and helps «×2» of the mockup `casa`, with the bar and the egg as a card                   | The table of R356, full screens, no bar                                      |
| `EXPERIENCE.md`: «si hay hechos sobre mis Carogotchis»                                                               | Only those of R330: neither a sickness nor what one does oneself             |

## Requirement → who builds it and who tests it

| E08-REQ    | Rules              | Built by             | Tested in                                                                |
| ---------- | ------------------ | -------------------- | ------------------------------------------------------------------------ |
| 30, 68     | R331, R343         | Done                 | `seen-schema.test.ts`, `node/sql-and-migrations.test.ts`, `mark.test.ts` |
| 31, 32     | R327, R328, R338   | API; its shape, done | `while-away-access.test.ts`, `while-away.test.ts`, `wall.unit.test.ts`   |
| 33 to 35   | R330 to R333, R342 | API                  | `while-away.test.ts`, `while-away-cost.test.ts`                          |
| 36 to 38   | R334 to R337       | API                  | `while-away-dates-eggs.test.ts`, `while-away.test.ts`                    |
| 39, 40     | R329, R339         | API                  | `mark.test.ts`, `while-away-access.test.ts`                              |
| 41, 42, 69 | R345 to R347, R350 | Web                  | Node; browser                                                            |
| 43, 44     | R351 to R354       | Web                  | Node; browser                                                            |
| 45, 46     | R355 to R358       | Web                  | Node; browser                                                            |
| 47         | R359, R360, R362   | Web                  | Node; browser                                                            |
| 48, 49     | R361 to R363       | Web                  | Browser                                                                  |
| 50, 52     | R327 to R342       | Tests                | Those of the API                                                         |
| 51         | –                  | Tests                | Browser (`@ci`)                                                          |
| 53         | –                  | A person             | `preview`, with two phones                                               |
| 70, 71     | R348, R349         | Web; tests           | Node; browser                                                            |

## Not testable here

- Two phones: one helps, and the other sees it on coming back the next day (E08-REQ-53).
- Two marks at the same instant on a deployed D1: the local one is one process.
- That an app left open for days, with the phone asleep, asks for it: the tests move the clock of the page.
- What a real screen reader says of each step, and the back of a real phone.

## Rulings of the convergence

By the orchestrator, on 2026-12-31. The decisions are in the design; each one: Decidido por el orquestador; pendiente de revisión del responsable de producto.

- **R368. A date whose payload cannot be read** is left out of `dates`, is counted in `counts` all the same, and the egg that it gave is still told of (R335, R336, D-E08-41).
- **R369. The focus when «Responder» goes** (R364, D-E08-42): if its row stays, it goes to what that row says about the Emote, «Ha cambiado. Mira otra vez»; only if the row is gone does it go to the title.
- **R370. In Casa the focus goes to the same place whichever way one leaves** (R364, D-E08-43): after «Atrás», Esc and the back of the browser, to the pet.
- **R371. More Emotes used than the limit**, because the content has lowered it, is none left: the moon, «Mañana» and `comeBackTomorrow` (R359, D-E08-44).
- **R372. One who is retired between the read and the mark** gets `unauthenticated`, and nothing is marked. The batch asks for an active Member, so on a D1 that runs one batch at a time it is always that answer, wherever the retirement comes in (R341). With snapshots the mark could still be saved, and it would do no harm (race 7 of the design).
- **R373. On coming back, an answer without news counts as read**, also if something has been opened meanwhile: it is not asked for again that day. Only an answer with news is dropped (R349, D-E08-45).
- **R374. `rate_limited` in this screen** says «Vas muy deprisa. Espera un minuto.», as everywhere else, in the place of `actionFailed` (R360, R361, D-E08-46). All the rest is as in any other failure: `retry` in the row of an Emote, and «¡Vale!» itself tries again. Reworded in the fix pass: it said `actionFailed`.
- **R375. Esc works from the moment that the screen is on the page** (R352) in all that leaves with `useLeaveOnce`: also in the scene of a date, the prize and «¡Nueva especie!» of earlier stories. The scene of a visit proves it, in `friendship.spec.ts`.
- **R376. `countedBy(icon)`** of `apps/web/src/features/wall/while-away.ts` is the key of `counts` that an icon of R356 counts, for `[data-count]` (R367). `countsText` keeps its shape.
- **R377. The eggs of one's own dates are not read** (R332, R336, D-E08-47), so they take none of the 200 places. Without this, 200 of them in a row left nothing to tell and no «¡Vale!» to touch, and what came after was never told. A read takes an egg only with its date, which is of somebody else and always comes before it, so **whatever is read has somebody in `people`**: an answer without news has read nothing, its `upToSeq` is the mark and nothing has to be marked (R345). Reworded in the fix pass: it was a known limit.

## Rulings of the fix pass

By the orchestrator, on 2026-12-31, after the review and the browser QA. Those with a decision, which is in the design: Decidido por el orquestador; pendiente de revisión del responsable de producto.

- **R379. `upToSeq` goes no further than what they can be told of** (D-E08-49): up to the mark, or up to the last fact of R330 and R377, whether or not it is in a read of 200. Over that it is `validation_failed`, the same whoever has done something meanwhile. Compared with the last `seq` of the whole Activity, it said live that somebody had done anything; with that of the last fact of one's own, how many there had been between two cares of one's own. Every `upToSeq` of an answer can be marked for ever, also after another device has marked less or more. It costs two queries, by the key of the mark and by `activity_owner_seq`, and only one if the mark does not go up.
- **R381. A date of this screen takes neither a touch nor a key for its first 1000 ms** (D-E08-50), as the prize that comes after a date (R256). «Saltar» is where «Ver huevo» was: at 360×740 a second touch 450 ms later left out every date. That of a visit is still held 400 ms, and Esc and the back of the browser never wait.
- **R384. A touch that is dropped moves no focus** (D-E08-53). The browser gives the focus to what is pressed before its click comes. Everything that is held, with `HELD_WITH_TABS` or with `settling`, keeps it now where the screen has put it (R364): the steps of this screen, Casa after them, the prize, «¡Nueva especie!», the helps and the sends of a visit, Clan, the Muro, the segments, the cards of the Carodex, the sheets, the questions and the bar.
- **R385. The ring of the pet goes around its whole sky** (D-E08-54), in Casa and in a visit, in `ink`, outside its border. By night it is still `sun`, which does not stand out on the frame, so it is just inside the border. With forced colours the one outside has the colour of the text.
- **R386. The summary takes no touch for its first 1000 ms when it comes after an egg or a date** (D-E08-55, over D-E08-38), and for its first 400 ms when it is the first screen. «¡Vale!» is where «Saltar» was: at 360×740 a second touch 450 ms later marked everything as seen. The keyboard still does not wait, and Casa after it is still held 400 ms (R363). Ruled in the simplify pass.
