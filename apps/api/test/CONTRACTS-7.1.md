# Contracts for the three tracks – story 7.1

What the tracks of story 7.1 share: «Dos Carogotchis tienen una Cita y su Amistad sube», E07-REQ-01 to 34 and 57. The design is `arch-epic-amistad-entre-carogotchis.md` (AD-100 to AD-102, AD-105 and AD-106), the shapes are in its `contract.yaml`, the texts in `EXPERIENCE.md` and the anatomy in `DESIGN.md`. The decisions D-E07-01 to D-E07-20 of the epic hold here. The contracts of earlier stories, up to [CONTRACTS-6.3.md](./CONTRACTS-6.3.md) with its rulings, still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` or `packages/rules/src` beyond what this file names.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree. The product owner has yet to review it.
- The rules go on from those of E06, **R133** to **R202**, so that a number names one rule in the whole project.
- **Own** is the Carogotchi of whoever visits, the one that goes (`withCarogotchiId`). **Visited** is the `{id}` of the route.

Of story 7.2 and not of this one: every egg of friendship, `milestones_granted` over 0, the icon of the egg and the two lines under the hearts, «¡Huevo de amistad!» and `okr4TopFamilyPair`. Of E08: that the owner is told of a date. Text at 200 % is not a requirement (D-E05-47).

## The five rulings

By the orchestrator, on 2026-12-30. Each one: Decidido por el orquestador; pendiente de revisión del responsable de producto.

| Decision | What it says                                                                                                                                                                                           | Rules      |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| D-E07-12 | Both gain Alegría up to the cap of D-E06-93, worked out from the rule of the full meter: own too, and never 7200. A date is never refused for a meter. Points, use, facts and eggs do not depend on it | R138, R139 |
| D-E07-13 | The card «Amistad» goes **under** the row of «Regalo», «Cita» and «Emote», so that D-E06-94 holds                                                                                                      | R170, R173 |
| D-E07-14 | «¡Vale!» of the scene waits 400 ms, as the prize screen does                                                                                                                                           | R192       |
| D-E07-15 | «Cita» is one more of «one interaction at a time», with the single «Reintentar», which repeats the `commandId`                                                                                         | R176, R187 |
| D-E07-16 | The scene says nothing of Alegría, not even when the visited one gains none                                                                                                                            | R190       |

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track           | Files                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API + rules** | `packages/rules/src/**`, `packages/content/src/**`, `packages/contracts/src/**`, `apps/api/src/**`, each with its `*.unit.test.ts`                                  |
| **Web**         | `apps/web/**`, with the maps of its new art, what `pnpm art:build` writes and `docs/art/hoja-de-contacto.png`                                                       |
| **Tests**       | `packages/rules/test/**`, `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                      |
| **Nobody**      | `apps/api/migrations/**`, `apps/api/vitest.config.ts`, every `package.json`, `pnpm-lock.yaml` and what the next table calls complete: a change to them is escalated |

## What this commit has

| Complete: it only changes by escalation                                                                                                                                             | Without logic                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `0013_friendships.sql`                                                                                                                                                              | The five functions of `packages/rules/src/friendship.ts`: they throw                       |
| `friendship.json`, its schema and `friendship` of `content/data`; `date` in `limits.json`                                                                                           | `planDateCare` (`apps/api/src/features/care/date.ts`): it throws                           |
| The request and the answer of a date, `interactions.date`, `friendships` and `crossFamily` of a visit, both payloads and `own_unavailable`                                          | `date` (`features/friendship/date.ts`) and `joining` (`http/social-routes.ts`): they throw |
| `friendships` in `VersionedTable`, `date` in `SocialUse`, in `dailyUsage` and in every `interactions`; `otherCarogotchiId` of `newFact`                                             | `readFriendships` (`features/friendship/queries.ts`): it throws, and nobody calls it yet   |
| The route, both actions and their rows in the policy, `CALLS`, `exampleBody` and `inv7.test.ts`                                                                                     | `friendships` of a visit: always `[]`. `crossFamily` is already right                      |
| `raisedByRelative` and `settled`, exported by `care.ts`                                                                                                                             | `CROSS_FAMILY_TYPES` (`features/metrics/queries.ts`): it does not count dates yet          |
| `sendDate` of `visit-api.ts`; the `LABELS` of story 7.1, `DATE`, `giveUses` with `date` and `giveFriendship`; `support/friendship.ts` of the API; the start of `friendship.spec.ts` |                                                                                            |

The route answers `internal`, so it is in `PENDING` (`support/pending.ts`): `unimplemented-routes.test.ts` is red once it has its logic, until the test track empties the list at the merge, and `inv7.test.ts` leaves it out of its walk until then and by itself. Nothing else is left red.

It was checked on 2026-12-30 with a whole implementation of the API, since thrown away.

## Rules

```ts
datePoints(partner: Wellbeing, rules: FriendshipRules): number
levelOf(points: number, rules): number
milestonesReached(points: number, rules): number
nextEggAt(points: number, rules): number
applyDate(own: CareState, partner: CareState, care: CareRules, rules: FriendshipRules):
  | { ok: true; own: CareState; partner: CareState; points: number }
  | { ok: false; reason: 'own_unavailable' | 'egg' | 'asleep' }
```

The figures always come from `friendship` and `care` of `@caromagotchi/content/data`.

- **R133. Points of a date** (E07-REQ-02): `well` 2, `sad` 1, `sick` 1. Never 0.
- **R134. Hearts, milestones and the next egg** (E07-REQ-03 to 05). All of `levelOf`, `milestonesReached` and `nextEggAt` are here, although only 7.2 gives eggs:

| `points`            | 0   | 3   | 4   | 7   | 8   | 11  | 12  | 15  | 16  | 19  | 20  | 21  | 49  | 50  | 57  | 79  | 80  | 109 | 110 |
| ------------------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `levelOf`           | 0   | 0   | 1   | 1   | 2   | 2   | 3   | 3   | 4   | 4   | 5   | 5   | 5   | 5   | 5   | 5   | 5   | 5   | 5   |
| `milestonesReached` | 0   | 0   | 0   | 0   | 0   | 0   | 0   | 0   | 0   | 0   | 1   | 1   | 1   | 2   | 2   | 2   | 3   | 3   | 4   |
| `nextEggAt`         | 20  | 20  | 20  | 20  | 20  | 20  | 20  | 20  | 20  | 20  | 50  | 50  | 50  | 80  | 80  | 80  | 110 | 110 | 140 |

- **R135.** With the content of today, no date goes past two hearts or two milestones at once, whatever the points before it.
- **R136. Why there is no date**, for two states already advanced to `now`: the first of `own_unavailable` (own rests, is an egg, sleeps or is `sick`), `egg` and `asleep` (both of the visited one). Own `sad` can go. The visited one can be `sad` or `sick`. No meter is a reason, of either. A visited one that rests never gets here: the policy has said `not_found`, and the rules say nothing of it.
- **R137.** The points are worked out from the visited one **before** the Alegría of the date: one that was sad and stops being so with it gives 1. How own is does not count.
- **R138. The Alegría** (D-E07-12): each of the two goes from `v` to `max(v, min(v + dateHappiness, cap))`, with the cap of R127, `(meters of statMax - 1) * segment`. The same function for both, and never the figure 5760 written down anywhere but in tests. With the content:

| Alegría before | Own and visited, after | Meter before and after | What happens                     |
| -------------- | ---------------------- | ---------------------- | -------------------------------- |
| 0              | 1440                   | 0, 1                   | Still low                        |
| 1              | 1441                   | 1, 2                   | Not low any more                 |
| 1000           | 2440                   | 1, 2                   | Not low any more                 |
| 1440           | 2880                   | 1, 2                   | Not low any more                 |
| 4319           | 5759                   | 3, 4                   | A whole segment                  |
| 4320           | 5760                   | 3, 4                   | A whole segment, just to the cap |
| 4321           | 5760                   | 4, 4                   | Less than a segment              |
| 5000           | 5760                   | 4, 4                   | Less than a segment              |
| 5760           | 5760                   | 4, 4                   | Nothing                          |
| 5761           | 5761                   | 5, 5                   | Nothing: it is never lowered     |
| 7200           | 7200                   | 5, 5                   | Nothing                          |

- **R139.** Whatever both meters are, the date is accepted and all the rest is the same: points, the use of the day, the row, the facts, `version + 1` of both. So `play` of its owner is never refused with `not_needed` because of a date, for either of the two.
- **R140.** Then the wellbeing of each is worked out as after any care: one that is `sick` stays so, with its `sickHelpCount` as it was; otherwise `well` with `sadSince` null if no stat is low, or `sad` with the `sadSince` that it had. A date takes out of `sad` and never out of `sick`. It makes no transition of its own.
- **R141.** Nothing else of either changes: no energy, food, hygiene, sleep, growth nor `lastUpdatedAt` beyond that of `advance`. No function changes the state that it receives.

With `advance`, from 7200 in all four at `L`, a baby of the content; it is the same for both, but own cannot go in the last one:

| `now`          | After `advance`                                       | Points of the visited one | After the date                                                   |
| -------------- | ----------------------------------------------------- | ------------------------- | ---------------------------------------------------------------- |
| `L + 1919 min` | 1443/3362/1443/3362, `well`                           | 2                         | 1443/3362/2883/3362, `well`                                      |
| `L + 1920 min` | 1440/3360/1440/3360, `sad`, with `became_sad` to save | 1                         | 1440/3360/2880/3360, still `sad` because of its Comida           |
| `L + 3360 min` | 0/480/0/480, `sick`, with both transitions to save    | 1                         | 0/480/1440/480, `sick`. Own: `own_unavailable`, nothing is saved |

## The route

| Route                             | Action            | Request, strict                             | Answer, 200                                                         |
| --------------------------------- | ----------------- | ------------------------------------------- | ------------------------------------------------------------------- |
| `POST /api/carogotchis/{id}/date` | `carogotchi.date` | `{ commandId, memberId, withCarogotchiId }` | `{ serverNow, carogotchi, own, friendship, granted, interactions }` |

It has a receipt.

- **R142. The answer** (E07-REQ-10). `carogotchi` is the visited one as it is left, with `version` + 1 and never with `actions`. `own` is own as it is left, with `version` + 1 and with its seven `actions`. `friendship` is `{ level, points, crossFamily, nextEggAt, leveledUp }` with this date counted: `nextEggAt` is `null` for two of one Family, and `leveledUp` says whether `level` is over that of the points of before. `granted` is always `[]` in this story, also when 20 points are reached. There are no `transitions`. In 7.2, `granted` has the egg of whoever asks when there is one (R218 of 7.2).
- **R143.** `interactions` are the uses of whoever asks: `date.used` is what was read before the batch, plus 1, and `help.kinds` is of the visited one as it is left. `date` is `{ used, max }`, with `max` of `limits.json`.
- **R144.** `interactions.date` now goes in every answer that has `interactions`: a visit, a help, a gift and an Emote. In the schema it may be absent, only for a receipt saved before E07: such a receipt is given back as it was, without `date`.

### Who may, and with whom

- **R145.** For every role, with no exception for an administrator, and for both Families (E07-REQ-11, 12):

| Who asks, and what `{id}` is                                                           | Answer                       |
| -------------------------------------------------------------------------------------- | ---------------------------- |
| Without a session, or with only a pass                                                 | `unauthenticated`            |
| With a temporary PIN                                                                   | `forbidden`                  |
| One of their own, at home or resting                                                   | `forbidden`                  |
| One of another Member at home, of the same Family or of another                        | Goes on                      |
| One of another that rests, or of a retired Member                                      | `not_found`                  |
| An id that does not exist or is not a UUID, or of a Species without content (D-E06-54) | `not_found`                  |
| Any that goes on, with the `memberId` of somebody else                                 | `forbidden`, nothing is done |

- **R146. What `withCarogotchiId` is** (E07-REQ-11, 13, 14):

| `withCarogotchiId`                                                                                         | Answer                                                         |
| ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Own, at home, awake, not an egg and not `sick`                                                             | Goes on                                                        |
| Own that rests, is an egg, sleeps or is `sick`, by now and not only as it was saved                        | `state_changed`, `own_unavailable`                             |
| Of another Member and at home, the visited one included, of either Family                                  | `forbidden`                                                    |
| Of another that rests, of a retired Member, that does not exist or of a Species without content (A-E07-14) | `validation_failed`, `["withCarogotchiId"]`, all four the same |
| Missing, or not a UUID                                                                                     | The same, but with the body: before the session                |

- **R147.** `carogotchi.joinDate` is the rule of an owner in `policy.ts`, without a route: its `not_found` is told as `validation_failed`, and own that rests passes it, for the rules to say `own_unavailable`.
- **R148.** `memberId` is a check and never who acts: the use, the Family and own are of the session (D-E06-12).

### In what order it refuses

- **R149.** `Origin`; the body (`validation_failed` with its field, or with the key too many); the session; the temporary PIN; whether there is a visited one; whose it is; the receipt; `memberId`; `withCarogotchiId` (R146: not there, and then of another); `own_unavailable`; `egg`; `asleep`; `daily_limit_reached` (E07-REQ-16).
- **R150.** So, with everything wrong at once, each reason comes before all those that go after it: an own that is sick with a visited one that is an egg is `own_unavailable`, and a visited one that sleeps with the date of the day spent is `asleep`.
- **R151.** `daily_limit_reached` comes without `details`, and only for what would have been accepted otherwise.
- **R152.** A refusal saves nothing: no use, no row, no receipt, no fact and not even the transitions that were pending of either (D-E06-08). It only renews the session.

### The limit of the day

- **R153.** One for each Member and Clan day, whichever goes and whoever it is with: `limits.date`, in `daily_usage` with `usage_type` `date` (D-E07-03). The Clan day is that of `now`, by R19.
- **R154.** It does not count for the other four limits of `social`, nor for the 400 commands, in either direction: with all the others spent, a date is accepted. It spends nothing of the owner of the visited one, who can have their own date with the same pair on the same day.
- **R155.** It is read last, by the same `nextUse` as the others, and `usageBelow` says it again inside the batch.

### What it saves

- **R156. The row of the pair** (E07-REQ-08, 09): one, whoever visits whom. `carogotchi_a_id` is the lower of the two ids as texts. `cross_family` is fixed as it is created, `milestones_granted` is 0, `created_at` and `last_date_at` are `now` and `version` is 1. A later date adds its points, writes `level` of the new ones and `last_date_at`, and adds 1 to `version`. It touches neither `created_at`, `cross_family` nor `milestones_granted`. Revised by R212 of 7.2: a date that reaches a milestone writes `milestones_granted` too.
- **R157. One batch** (E07-REQ-17), through `save`: With a milestone, 7.2 adds two rows and two facts to it (R213 of 7.2).

| Part                      | What it has                                                                                                                                                                                              |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guards, in this order     | `memberActive` of who asks, `memberActive` of the owner of the visited one, `versionIs` of own, `versionIs` of the visited one, `versionIs` of `friendships` if there is a row, `usageBelow` (`date`, 1) |
| Statements, in this order | Own, with `version + 1`; the visited one, with `version + 1`; the `INSERT` of the pair, without `ON CONFLICT`, or its `UPDATE`; the use, plus 1; the receipt                                             |
| Facts, in this order      | The pending transitions of own; those of the visited one; `interaction.date`; `friendship.level_up`, if it fills a heart                                                                                 |

- **R158.** The pending transitions have no author, and each has as owner that of its own Carogotchi, with its exact minute and the id of every transition.
- **R159. The two facts** (E07-REQ-18, 19): who asks and their Family as actor; the owner of the visited one and theirs as owner; `carogotchi_id`, the visited one; `other_carogotchi_id`, own; `origin` null; `occurred_at` of `max(now, last_updated_at of both)`, the same in both facts. The payload of `interaction.date` is `{ points, level }`, the **total** and the hearts after it, and that of `friendship.level_up`, `{ level }`. In every other fact `other_carogotchi_id` is still null.
- **R160. What it is not** (AD-101): no `visit.made`, `care.performed`, `interaction.help` nor item; nothing for the streak, `grants`, `item_stacks`, `visits` nor `members.version`. It makes the Family of who asks active in OKR-1, which already counts it. Revised by R213 and R216 of 7.2: with a milestone it writes two rows in `grants`.
- **R161. INV-7.** `date` joins the closed list of R40 and R109. On a sick one it changes `happiness` and `version` and nothing more; on another, also `wellbeing` and `sad_since`; and whatever time had left to save. Nothing else of the owner of the visited one changes, nor any other Carogotchi of whoever asks. With a milestone, the other owner has one row more in `grants` (R217 of 7.2).

### Twice, and at once

- **R162.** The same `commandId` with the same body gives the answer saved: one use, one effect, one fact (E07-REQ-21). Also on another day, and when own could not go any more. With another `withCarogotchiId`, `memberId` or `{id}`, `validation_failed` with `["commandId"]`. The permission on the visited one goes before the receipt: if it cannot be seen any more, `not_found`, although the date was had (race 14 of the design).
- **R163.** Three attempts, and then `conflict`, which has saved nothing and is repeated with the same `commandId`.

| Rule     | Race                                                                          | What decides                                | Answers                                                                                                                                                      |
| -------- | ----------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **R164** | The first date of a pair, from both sides (E07-REQ-23)                        | `versionIs`, and the unique key of the pair | 200 for both. One row with 4 points, `level` 1 and `version` 2; the second one says `leveledUp`. One `friendship.level_up`                                   |
| **R165** | Two Members with the same visited one                                         | `versionIs` of the visited one              | 200 for both, one row for each pair                                                                                                                          |
| **R166** | A help, a gift of food or a care of either meanwhile                          | `versionIs`                                 | It starts again on the new state: 200, or the reason that fits now                                                                                           |
| **R167** | Own goes to rest, sleeps or falls sick meanwhile                              | `versionIs` of own                          | `own_unavailable`, nothing saved                                                                                                                             |
| **R168** | The visited one goes to sleep, or to rest, or its owner is retired, meanwhile | `versionIs`; `memberActive` of its owner    | `asleep`, `not_found` and `not_found`, also in the last attempt. If who is retired is whoever asks, `unauthenticated`                                        |
| **R169** | Several dates of one Member at once; the same `commandId` ten times at once   | `usageBelow`; the key of the receipt        | Exactly one 200 and the rest `daily_limit_reached`, or `conflict` after three attempts; the same answer ten times. In both, one use, one fact and one effect |

## A visit

`GET /api/carogotchis/{id}` has two keys more, always (E07-REQ-24): `friendships` and `crossFamily`. It never writes. In code, `friendships` is what `readFriendships` answers.

- `friendships: { myCarogotchiId, level, points, nextEggAt }[]`: one for each of whoever asks that is **at home and not an egg**, also asleep or sick, by `created_at` and `id`. Without a row, `level` 0, `points` 0 and `nextEggAt` 20 or `null`. It is `level` of the points as they are read, whatever the column says.
- `crossFamily`: whether both owners are of different Families. It does not depend on there being a row. With `false`, every `nextEggAt` is `null`.
- With one's own, `friendships` is `[]` and `crossFamily` is `false`. Without any at home that is not an egg, `[]`, and `friendships` is not queried at all. An egg of another has its entries as any other: it is the web that does not paint them.
- One of whoever asks of a Species without content is left out, and the visit can still be read (PINNED, as D-E06-46).
- A pair with one that rests, or of a retired Member, is not told to anybody. Its row stays, and comes back with the same points (D-E07-08).

### Who is told what

- Nobody is told of the friendship of two Carogotchis of others: the answer has only those of whoever asks, and never the id of the row, `milestones_granted`, `created_at` nor `last_date_at`.
- The owner of the visited one is told nothing, in any answer, until E08. On their next read they see the Alegría and the `version`, and in their own visit to own, the points.
- The log has the route without its id, and no name, `commandId`, id nor body (AD-16).

## Metrics

`okr3CrossFamily` adds each `interaction.date` whose author and owner are of different Families, and with it `okr3TopMember` (E07-REQ-20). None within a Family. `friendship.level_up` counts for nothing.

## Seeds and time

**API**, in `support/friendship.ts`: `sendDate`, `dated`, `dateFacts`, `levelUpFacts`, `friendships`, `pairOf` and `seedFriendship(one, other, points, changes)`, whose `cross_family` is 1 unless `changes` says otherwise. `seedUsage(memberId, n, at, 'date')` for a spent limit. `exampleBody` has the route; its `withCarogotchiId` is of nobody, so a test that wants to get past R146 puts one of its own. `store-hooks.ts` interleaves, with nothing new: `before` is between the read and the batch.

**Browser**, in `e2e/support/database.ts`: `giveFriendship(name, name, points)`, `giveUses(name, 'date', 1)` and `givePets`. The Families are those of `e2e/support/social.ts`. No test moves the clock of the server.

## Web

### The card «Amistad» (E07-REQ-25, 31)

- **R170. Where** (D-E07-13): a `card` under the row of «Regalo», «Cita» and «Emote», the last thing over the bar. It cannot be touched and is no stop for the keyboard. In an egg, or with one's own, there is none.
- **R171. What**: the word `friendship` and five hearts, as many full as the `level` of the **best** of `friendships`: the one with the most `points` and, of two alike, the first of the list. It does not say whose it is. Without any, or with 0, the five are empty. The web works out no level.
- **R172.** In this story it has neither the icon of the egg nor a line under the hearts, whatever `crossFamily` and `nextEggAt` say: both are of 7.2 (E07-REQ-48, 49). No points and no figure are seen. Revised by R233 to R235 of 7.2, which add both.
- **R173.** As a visit opens, at 360×740 and 1280×800, the **three** buttons are whole over the bar, with a header of up to two lines, as R128 says of two: from D-E07-31 on, up to two of the name and two of whose it is (R257 of 7.2). The card may be under the bar, and is reached by scrolling.

### The button «Cita» (E07-REQ-26)

- **R174. Where**: between «Regalo» and «Emote», and like them (R111): `button-secondary`, 64 px high at least, `DATE_ICON` ×2, the word and its square under it, inside the button. Three columns, or one if a word does not fit. In an egg there is none, and «Emote» stays alone.

| State                                                                     | How it looks                                                       | Its name for a screen reader | Touching it                                    |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------- | ---------------------------------------------- |
| There is a use left, and the visited one is awake, whatever its wellbeing | As a button, with its square                                       | `sendButton('Cita', left)`   | Opens the sheet, also if none of theirs can go |
| No use left                                                               | Not available, with the moon and `tomorrow` in place of the square | `sendButton('Cita', 0)`      | `comeBackTomorrow`, without a sheet            |
| The visited one is asleep, and there is a use left                        | Not available, with its square                                     | `sendButton('Cita', left)`   | `isAsleep`, without a sheet                    |
| Something waits for its answer, whichever of the six sent it              | If it was a date, sunken                                           | The same                     | Nothing                                        |
| Without a connection                                                      | Disabled, with the band                                            | The same                     | Nothing                                        |

- **R175.** The moon goes before being asleep. The reason is said where R112 says, over the three buttons, and R128 holds for it.
- **R176. One at a time** (D-E07-15): R112 is now of **six**: while a help, a gift, a date or an Emote waits, none of the six sends, opens a sheet nor says anything. There is one `retry` for the six: opening a sheet leaves it, sending something else takes it away, and so does a button that cannot be used.
- **R177.** An answer without `interactions.date`, which can only be an old receipt, leaves the uses of the date as they were on the screen.

### «¿Quién va a la cita?» (E07-REQ-27)

- **R178.** A `Sheet` titled `dateSheet`, with «Cerrar» and a list: one row for each of theirs at home, eggs included, in the order of the strip of Casa, 64 px high at least: its thumbnail ×2, still, its name or «Huevo», and its five hearts with the visited one, from `friendships`. One that is not in `friendships` yet has them empty (PINNED). An egg has none.

| One of theirs          | Can go | Its name for a screen reader        | Its reason, seen under its name and said when touched |
| ---------------------- | ------ | ----------------------------------- | ----------------------------------------------------- |
| Awake, `well` or `sad` | Yes    | `dateOption(name, level)`           | –                                                     |
| An egg                 | No     | `dateEgg`                           | `isEgg`                                               |
| Asleep, also if `sick` | No     | `dateOption(name, level, isAsleep)` | `isAsleep`                                            |
| `sick` and awake       | No     | `dateOption(name, level, unwell)`   | `unwell`                                              |

- **R179.** One that cannot go stays in its place, looks not available and can be touched: its reason is said in a live region of the sheet, at its end and out of what scrolls, and nothing is sent. Said twice, it is announced twice. With none that can go, `nobodyCanGo` over the list. With none at home, only `noPetYet`.
- **R180. What it reads** (as R113): `GET /api/carogotchis`, each time that it opens. What the web already knew is shown meanwhile, and then a read that fails says nothing. With nothing known, boxes and «Un momento…» for the screen reader only; after 10 s, or if it fails, `actionFailed` and `retry` inside the sheet, and neither `noPetYet` nor `nobodyCanGo`. With another `memberId` or `forbidden`, the web starts again; `unauthenticated`, the PIN. A refresh changes the rows in their place and closes nothing.
- **R181.** It opens with the focus on the first that can go, or on «Cerrar»; a read that comes in later does not move it. «Cerrar», Esc and back return to «Cita».

### The question (E07-REQ-28)

- **R182.** Touching one that can go opens `ConfirmDialog` over the sheet, with `dateQuestion(own, visited)`, `yes` `goOnDate`, `no` «No», `main="yes"`. The rest is that of R114 and R119: the focus is on «No»; `goOnDate` takes no touch for its first 400 ms; «No», Esc and back return to the row. While it waits, `goOnDate` is sunken, «No» disabled and nothing closes it; the sheet is behind and cannot be reached. A refresh does not change what was asked. If one says `not_found` meanwhile, R121 holds.

### What comes of it (E07-REQ-29, 30)

- **R183.** An answer, a failure or 10 s without one closes the question and the sheet first, except in R185.

| What comes                                                | What is seen                                                                      |
| --------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 200                                                       | The scene (R188). Nothing is said on the page of the visit                        |
| `state_changed` `own_unavailable`, or `validation_failed` | R185                                                                              |
| `asleep`, `egg`                                           | `isAsleep`, `isEgg`, without `retry`, and the visit is read again                 |
| `daily_limit_reached`                                     | `comeBackTomorrow`, without `retry`, and the visit is read again: «Cita» is spent |
| Another reason                                            | `hasChanged`, without `retry`, and the visit is read again                        |
| `not_found`                                               | Clan, with `gone`                                                                 |
| `forbidden`; `unauthenticated`                            | The web starts again, and says nothing; the PIN                                   |
| `rate_limited`                                            | The card of R62, with `retry`                                                     |
| `conflict`, any other failure, 10 s without an answer     | `actionFailed` and `retry`                                                        |

- **R184. 200**: the page takes `carogotchi`, `interactions` and `serverNow` by the rule of versions of AD-45, and `friendship` takes the place of the entry of own in `friendships`, so the square is spent and the card is right before anything is read again. What the web knows of Casa takes `own` by the same rule. The visit is read again while the scene is open (PINNED). An answer that is older than the screen still opens the scene.
- **R185. «Elige otro»**: only the question closes. Both the list and the visit are read again, and then `chooseAnother` is said in the live region of the sheet, or only the reason if no other one can go (D-E07-32, R258 of 7.2). The focus goes to the row that was asked about or, if it is not there any more, as in R181. If it comes from `retry`, with no sheet open, it is said on the page instead, without `retry` (PINNED).
- **R186.** The rules of an answer that is late are those of 6.2 (R51, R57, R59): with the visit closed, or after it has been given up, no scene opens. The use may have been spent: `retry`, or the next read, tells it.
- **R187.** `retry` sends the same request, `commandId` included, so a date is never spent twice (D-E07-15). The question does not come back: «Cita» is sunken until the answer. If it is 200, the scene opens.

### The scene «¡Cita!» (E07-REQ-29)

- **R188.** A screen in the place of the visit, without the frame or the bar, only once the server has answered. Its `main` and its first heading are `dateScene`. Then, in this order: the drawing, the five hearts, `closerFriends(own, visited)`, `leveledUp(level)` only if `leveledUp` is true, and «¡Vale!», `button-primary` and as wide as the screen. The names are those of the answer.
- **R189. The drawing** is one image named `onADate(own, visited)`: own on the left and the visited one on the right, both in `happy`, without any layer of their state although one is sad or sick, and `date-hearts` over them, once. **The hearts** are those of this pair and not of the best one. They are all empty at first and the n-th is full after n × 400 ms, 2 s at most, up to `level`. Then all is still. With less motion they are full from the start, both drawings and the layer are on their first frame, and `hearts(level)` is seen written.
- **R190.** It says nothing of Alegría, of points, of the next egg nor of why the visited one was worth 1 (D-E07-16). With 0 hearts, the text is the same.
- **R191.** As it opens, `dateHeard` is announced once, in a polite live region, and not heart by heart (PINNED).
- **R192. Closing it** (D-E07-14). It does not close by itself. For its first 400 ms «¡Vale!» takes neither a touch nor a key, with `aria-disabled` and looking as always (`settling`, as the prize screen). It has the focus from the start. Esc and back close it from the start. Then the visit is there, at the same scroll, with the focus on «Cita», which is still there without uses; for 400 ms neither the bar nor any of the six takes a touch, and the keyboard does not wait. With an egg in `granted`, closing it goes to the prize first (R238 of 7.2).
- **R193. Double touch and layout.** «Cita» waits the 400 ms of R117 too, after every answer. «Cerrar», «No» and a reason start no wait. The order of the keyboard is «Atrás», pet, «Dar comida», «Limpiar», «Animar», `retry` if it is there, «Regalo», «Cita», «Emote», bar. At 360×740, 320×480 and 1280×800 there is no scroll sideways, no word is cut and each control is 48 px at least; the sheet scrolls inside, with its title and «Cerrar» in sight, and the scene reaches «¡Vale!» by scrolling if it does not fit. With forced colours a full heart can be told from an empty one, and a spent button and a row that cannot go have a dashed border.

### For the tests

- **R194 (PINNED):**

| What                                  | How it is found                                                                                                                                                                                           |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The card, and the hearts of the scene | `role="meter"` named `friendship`, `aria-valuemin` 0, `aria-valuemax` 5, `aria-valuenow` the level from the start and `aria-valuetext` `hearts(level)`: it is heard «Amistad, 2 de 5». One on each screen |
| A heart                               | `data-heart` with `full` or `empty`, five in their order inside the meter, or inside the row of the sheet. Hidden from a screen reader                                                                    |
| «Cita»                                | Its name, and `data-interaction="date"` for when it changes. Its square: `[data-limit="date"] [data-full]`, not there without uses                                                                        |
| The sheet and the question            | `dialog` with their names; the rows, buttons inside `listitem`. One that cannot go has `aria-disabled="true"`                                                                                             |
| The scene                             | `main` named `dateScene`, and inside it the `img` named `onADate`, with two `[data-testid="pet-sprite"]` with `data-animation="happy"`, own first, and one `[data-layer="date-hearts"]`                   |
| «¡Vale!»                              | Its name, `okay`                                                                                                                                                                                          |

### Ruled when the tracks met

By the orchestrator, on 2026-12-30, where this file said nothing or said it in two ways. Those with a decision: Decidido por el orquestador; pendiente de revisión del responsable de producto.

- **R195. Where the hearts of the scene are** (D-E07-17, approved by the product owner on 2026-12-31, D-E07-28). The scene has a sun at its top left, and the heart of the left of `DESIGN.md` covered its lower half. In no frame does a heart cover or touch the sun of `sky-day` or the moon of `sky-night`: there is a pixel of sky between them at least, also in diagonal. The scene is always of day. The three are over the two and between them, in a triangle, each the heart of 7×6 of `DESIGN.md`. They come one by one, the last frame stays, and all is on rows 0 to 11:

| Frame | The one of the middle, columns 14 to 20 | Left, columns 10 to 16 | Right, columns 18 to 24 |
| ----- | --------------------------------------- | ---------------------- | ----------------------- |
| 0     | Rows 3 to 8                             | –                      | –                       |
| 1     | Rows 1 to 6                             | Rows 6 to 11           | –                       |
| 2     | Rows 1 to 6                             | Rows 6 to 11           | Rows 6 to 11            |
| 3     | Rows 0 to 5                             | Rows 6 to 11           | Rows 6 to 11            |

- **R196. Where the new art goes.** `date-hearts` is the last row of `layers.png`, row 11, and the sheet is 128×384. The three icons go at the end of the line of the visit in the contact sheet: full heart, empty heart, date.
- **R197. A malformed `withCarogotchiId`** is of the body, so R146 and R149 hold: `validation_failed` before the session, whose the visited one is and `memberId`. `contract.yaml` had it with those that depend on the session, and says now the same as here.
- **R198. An own of a Species without content** as `withCarogotchiId` is `validation_failed` with `["withCarogotchiId"]`, as that of another (R146, A-E07-14): nobody can see it, not even its owner.
- **R199. The connection goes with the sheet or the question open** (D-E07-18): nothing closes by itself, «¡A la cita!» sends nothing, and «No» and «Cerrar» still work.
- **R200. The visited one is gone while the scene is open** (D-E07-19): the scene stays as it is, because the date was had. Closing it, in any of the three ways, goes to Clan with `gone`. With an egg, the prize comes first (R243 of 7.2, D-E07-22).
- **R201. A visit whose `interactions` have no `date`** has no «Cita». The server always sends it (R144), so only an answer that a test writes by hand is like that; one of a command is of R177.

- **R202. The icon of «Cita»** (D-E07-20). Decided by the product owner on 2026-12-31: two overlapping hearts, one `sky` and one `blush`, in place of the two faces of `DESIGN.md`. With forced colours on a dark page its line takes the colour of the text of its button, as R132 says of those of the helps.

**`date`**, as approved:

```text
................
..KK..KK........
.KSSKKSSK.......
KSCSSSSSSK......
KSSSSSSSSK......
KSSSSSSSSK......
.KSSSSSSKK..KK..
..KSSSSKHHKKHHK.
...KSSKHCHHHHHHK
....KKKHHHHHHHHK
......KHHHHHHHHK
.......KHHHHHHK.
........KHHHHK..
.........KHHK...
..........KK....
................
```

### Texts

All of them are in `LABELS`, «Story 7.1», each with its section of `EXPERIENCE.md`.

| Label                                   | Text                                                                               |
| --------------------------------------- | ---------------------------------------------------------------------------------- |
| `friendship`, `hearts`                  | Amistad; «2 de 5»                                                                  |
| `dateRow`, `sendButton`                 | Cita; «Cita, queda 1 hoy», «Cita: vuelve mañana»                                   |
| `dateSheet`, `nobodyCanGo`              | ¿Quién va a la cita?; Ahora no puede ir ninguno                                    |
| `dateOption`, `dateEgg`                 | «Musgo, Amistad 2 de 5», «Musgo, Amistad 0 de 5. Está dormido»; Huevo. Es un huevo |
| `unwell`                                | Está malito                                                                        |
| `dateQuestion`, `goOnDate`              | «¿Musgo queda con Brisa?»; ¡A la cita!                                             |
| `dateScene`, `onADate`, `closerFriends` | ¡Cita!; «Musgo y Brisa en una cita»; «Musgo y Brisa son más amigos»                |
| `leveledUp`                             | ¡Ya tienen 1 corazón!; «¡Ya tienen 2 corazones!»                                   |
| `dateHeard`                             | «¡Cita! Musgo y Brisa son más amigos. ¡Ya tienen 1 corazón! Amistad, 1 de 5»       |
| `chooseAnother`                         | Elige otro                                                                         |

`okay`, `no`, `close`, `isAsleep`, `isEgg`, `noPetYet`, `tomorrow`, `comeBackTomorrow`, `hasChanged`, `actionFailed`, `retry`, `gone`, `loading` and `egg` are those of before.

### Art

Three icons of 16×16, `heart-full`, `heart-empty` and `date`, and the layer `date-hearts`, letter by letter from `DESIGN.md`, «Amistad y Cita (E07)», but for the drawing of `date` (R202) and for where the hearts of the layer are (R195). `friendship-egg` is of 7.2. The names in the code: `HEART_FULL`, `HEART_EMPTY` and `DATE_ICON` of `visit-icon-maps.ts`. None is in this commit. The product owner approved them on 2026-12-31 (D-E07-28).

## Tests to write

### Rules, `packages/rules/test/friendship.test.ts`

R133 to R141: the table of R134 and its three functions against their formulas for every `points` up to a few hundred; R135 for all of them with +1 and +2; the table of R138 for both; each reason of R136 against those that go after it; the three rows with `advance`. As a property, with random states: no date lowers a stat, fills a meter that was not full, changes a stat that is not Alegría, nor changes what it receives.

### API, `apps/api/test/friendship/` unless it says otherwise

| File                           | What it has                                                                                                                                                                                                    | E07-REQ              |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `schema.test.ts`               | The columns, `STRICT`, each `CHECK`, the unique key and the index                                                                                                                                              | 08                   |
| `date-access.test.ts`          | R145 to R148, with every role and both Families; that the four of `validation_failed` answer the same                                                                                                          | 11 to 14, 32         |
| `date.test.ts`                 | R142 to R144 and R156 to R160, every column and in its order: the first date, a later one, one that fills a heart, both with pending transitions; from both sides; R138 at its edges; a receipt without `date` | 06, 09, 10, 17 to 19 |
| `date-limit.test.ts`           | R149 to R155, each reason against all that go after it; a change of Clan day; a refusal saves nothing                                                                                                          | 13 to 16             |
| `date-races.test.ts`           | R162 to R169                                                                                                                                                                                                   | 21 to 23, 32         |
| `page.test.ts`                 | «A visit»: the order, without a row, one that rests, an egg, one's own, retiring and coming back; that nothing is written; that without any of theirs `friendships` is not queried                             | 24                   |
| `social/inv7.test.ts`          | Its row is written, and comes in once `PENDING` is empty. Add one that is sad and one with pending transitions, and that nothing else of either owner changes                                                  | 32                   |
| `metrics/cross-family.test.ts` | Dates between Families, through the API and seeded, and none within one                                                                                                                                        | 20, 32               |

**Mutations worth trying** once it is built: without `memberActive` of the owner; without `versionIs` of either, or of the pair; without `usageBelow`; own up to 7200; points after the Alegría; the pair in the order in which it is visited; `ON CONFLICT` in the insert; the limit before the reason; `not_found` or `forbidden` in place of `validation_failed` for an own that is hidden; the payload with what is added in place of the total.

### Browser, `e2e/specs/friendship.spec.ts`

| Test                                                                                                                                                                           | Tag        | E07-REQ  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | -------- |
| **The second date of the day is `daily_limit_reached`**: with the question open, the use is spent as if from another device; «Vuelve mañana», and nothing is saved             | `@ci`      | 30, 33   |
| **A date with the Carogotchi of another as own is refused**: sent with `fetch` from the page, with its session, because no screen offers it; `forbidden`, and nothing is saved | `@ci`      | 11, 33   |
| At 360×740, 320×480 and 1280×800: the three buttons whole as it opens, the card, the sheet with 3, the question and the scene                                                  | `@desktop` | 25 to 29 |
| With the keyboard: the order, the sheet, the question, the scene, Esc and the focus after each one                                                                             | `@desktop` | 27 to 29 |
| Forced colours: a full and an empty heart, the button spent, a row that cannot go                                                                                              | `@desktop` | 25 to 27 |
| The card: the best one, two alike, none, 0 and 5 hearts, an egg; neither an egg nor a line nor a figure                                                                        | –          | 25, 31   |
| The button: each state of R174, and that the moon goes first                                                                                                                   | –          | 26, 31   |
| The sheet: each reason, twice; none that can go; none at home; slow, failed and `retry`, and known from before                                                                 | –          | 27       |
| The question: «No», Esc and back; two quick touches send nothing; nothing closes it while it waits                                                                             | –          | 28       |
| A date from the first touch to the visit: request, scene, hearts one by one, square, card; with a heart filled and without; with less motion                                   | –          | 29       |
| The scene of one that gains nothing is the same as any other                                                                                                                   | –          | 29       |
| «¡Vale!» for its first 400 ms, by touch and by key; Esc and back do not wait; the bar and the six after it                                                                     | –          | 29       |
| Each refusal of R183 and R185, with the state changed under the question                                                                                                       | –          | 30       |
| `conflict`, 10 s and an answer that is lost: `retry` with the same `commandId`, one use and one row, and then the scene                                                        | –          | 21, 29   |
| One at a time, and one `retry` for the six                                                                                                                                     | –          | 26, 30   |
| Gone, another profile, the session that ends, the visit closed before the answer, no connection                                                                                | –          | 30       |
| Its owner sees the Alegría and, in their own visit, the hearts                                                                                                                 | –          | 24, 25   |

`pnpm e2e:ci` goes from 68 to **70** (D-E06-33).

## What changes of earlier stories

With what is marked «Done» in place, **no earlier test of the API failed** with the whole implementation. The list of browser specs and that of `node/art` come from reading them.

| Test                                                                                                                                                                                 | Who   | Why                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- | ------------------------------------------------------------------------------------------------ |
| `data.unit.test.ts` of the content; `carogotchi`, `clan-view` and `interactions.unit.test.ts` of the contracts; `policy.unit.test.ts`; `all-routes.test.ts`; `examples.ts`; `TABLES` | Done  | A limit, a content, a route, two rules, two payloads and a table more                            |
| `social/{page,help,gift,emote}.test.ts` and the unit tests of `social`                                                                                                               | Done  | `interactions.date` in every answer, `friendships` and `crossFamily` in a visit                  |
| `social/inv7.test.ts`                                                                                                                                                                | Done  | Its row, the closed list and which one of whoever asks goes                                      |
| `metrics/cross-family.test.ts`, «neither within a Family, nor Emotes…»                                                                                                               | Done  | Dates are not in its list any more: they count                                                   |
| `families/unimplemented-routes.test.ts`                                                                                                                                              | Tests | `PENDING` is empty again. What a date needs to be reached is done                                |
| `node/art/visit-icons.test.ts`; `node/art/layers.test.ts` and the tests of size and of the contact sheet                                                                             | Tests | Three icons and one layer more, once the web track adds them: red with the web, not with the API |
| `Send`, `SENDS`, `WORDS` and `sendsOf` of `e2e/support/social.ts`, and everything that goes through `SENDS`                                                                          | Tests | Three buttons. What is only of a sheet that gives or sends stays with two                        |
| `clan.spec.ts`: «with all of them spent…» (six moons), the heads of a visit, an adult asleep, the sizes and «the whole journey with the keyboard»                                    | Tests | A button more, between the two of before, and a card under them                                  |
| `visit.spec.ts` and `gifts-emotes.spec.ts`: the layout at the three sizes and the order with the keyboard; «while an Emote waits, no button sends…» and those of «the five»          | Tests | The same                                                                                         |
| `visit-defects.spec.ts`: «the two buttons are whole as the visit opens…»                                                                                                             | Tests | Now three. That of before still has to hold as it is                                             |
| `visit.spec.ts`, `clan.spec.ts` and `gifts-emotes.spec.ts`, where a test writes its own `interactions`                                                                               | Tests | Without `date` they are what an old receipt is (R177): add it where the button matters           |

One that breaks and is not here is a fault of the track that broke it.

## Where the documents disagree (PINNED)

| What                                                                                                                          | Which holds                                                       |
| ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `EXPERIENCE.md` and `DESIGN.md` put the card between the frame and «Ayudar»                                                   | Under the send buttons (D-E07-13)                                 |
| `EXPERIENCE.md`: «¡Vale!» of the scene «se puede tocar desde el principio»                                                    | It waits 400 ms (D-E07-14)                                        |
| `EXPERIENCE.md`: the owner who is away sees their Carogotchi «más alegre»                                                     | Only if its Alegría was under the cap (D-E07-12)                  |
| `EXPERIENCE.md` has the icon of the egg and the line under the hearts with the rest of the card; the stories give them to 7.2 | The stories (R172)                                                |
| «Any answer closes the sheet» of D-E06-75; «la hoja sigue» of `EXPERIENCE.md` for `own_unavailable`                           | `EXPERIENCE.md`, for that one alone (R185)                        |
| `DESIGN.md` puts the hearts of `date-hearts` at columns 3 to 28, with the one of the left over the sun                        | In a triangle over the two (R195, D-E07-17)                       |
| `DESIGN.md` draws `date` as two faces with a heart over them, and says that it is not two hearts                              | Two overlapping hearts, by the product owner (R202, D-E07-20)     |
| E07-REQ-57 asks for the scene in «Mientras no estabas» once 8.2 is built                                                      | It is not built: there is nothing to do here, and E08 connects it |

## Requirement → who builds it and who tests it

«Browser» is `e2e/specs/friendship.spec.ts`, whose tests carry the number of their requirement.

| E07-REQ  | Rules                         | Built by | Tested in                                                     |
| -------- | ----------------------------- | -------- | ------------------------------------------------------------- |
| 01       | –                             | Done     | `data.unit.test.ts` of the content                            |
| 02 to 05 | R133 to R135                  | API      | `rules/test/friendship.test.ts`                               |
| 06       | R136 to R141                  | API      | `rules/test/friendship.test.ts`, `date.test.ts`               |
| 07       | R133 to R141                  | Tests    | `rules/test/friendship.test.ts`                               |
| 08       | R156                          | Done     | `schema.test.ts`, `node/sql-and-migrations.test.ts`           |
| 09, 10   | R142 to R144, R156            | API      | `date.test.ts`, `interactions.unit.test.ts` of the contracts  |
| 11, 12   | R145, R148                    | API      | `date-access.test.ts`, `policy.unit.test.ts`; browser (`@ci`) |
| 13, 14   | R136, R146, R147              | API      | `date-access.test.ts`, `date-limit.test.ts`                   |
| 15, 16   | R136, R149 to R155            | API      | `date-limit.test.ts`                                          |
| 17 to 19 | R156 to R160                  | API      | `date.test.ts`                                                |
| 20       | «Metrics»                     | API      | `metrics/cross-family.test.ts`                                |
| 21 to 23 | R162 to R169                  | API      | `date-races.test.ts`                                          |
| 24       | «A visit»                     | API      | `page.test.ts` of `friendship/`                               |
| 25, 26   | R170 to R177                  | Web      | Browser                                                       |
| 27, 28   | R178 to R182                  | Web      | Browser                                                       |
| 29, 30   | R183 to R193                  | Web      | Browser                                                       |
| 31       | R174, R178, R191, R194, «Art» | Web      | Browser, `node/art/visit-icons.test.ts`                       |
| 32       | R145 to R169                  | Tests    | Those of the API                                              |
| 33       | –                             | Tests    | Browser (`@ci`)                                               |
| 34       | –                             | A person | `preview`, with two phones                                    |
| 57       | –                             | E08      | –                                                             |

## Not testable here

- Two dates at the same instant on a deployed D1: local D1 is one process, and the exact counts of R169 are those of D1.
- The CPU of a date and the rows that it writes (AD-106).
- A date between two phones of different Families, with Safari and with Chrome, and the back of the system in the sheet, the question and the scene (E07-REQ-34).
- What a real screen reader says of the card, of a row that cannot go and as the scene opens.
- Whether the pace of the friendship is right (R-E07-01).
