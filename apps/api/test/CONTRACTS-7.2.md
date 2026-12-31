# Contracts for the three tracks – story 7.2

What the tracks of story 7.2 share: «La Amistad entre familias distintas concede huevos de amistad», E07-REQ-35 to 56. The design is `arch-epic-amistad-entre-carogotchis.md` (AD-102 to AD-106), the shapes are in its `contract.yaml`, the texts in `EXPERIENCE.md` and the anatomy in `DESIGN.md`. The decisions D-E07-01 to D-E07-28 of the epic hold here. The contracts of earlier stories, up to [CONTRACTS-7.1.md](./CONTRACTS-7.1.md) with its rulings, still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` or `packages/rules/src` beyond what this file names.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree. The product owner has yet to review it.
- The rules go on from those of 7.1, **R203** to **R259**, so that a number names one rule in the whole project.
- **Actor** is whoever has the date and **the other owner**, that of the visited one. **Own** and **visited** are the two Carogotchis, as in 7.1. A **milestone** is one egg for each of the two owners.

Of E08 and not of this story: «Mientras no estabas», the Muro and any notice to the other owner. Nothing here waits for it. Text at 200 % is not a requirement (D-E05-47).

## The three rulings

By the orchestrator, on 2026-12-31. Each one: Decidido por el orquestador; pendiente de revisión del responsable de producto.

| Decision | What it says                                                                                                                                              | Rules      |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| D-E07-21 | In «Huevos esperando» the row of an egg of friendship says «Por una amistad». The prize says no reason, as `EXPERIENCE.md` asks                           | R240, R244 |
| D-E07-22 | If the visited one is gone while the scene or the prize is open, the prize is still shown, and only «Luego» goes to Clan with «Ya no está»                | R243       |
| D-E07-23 | The icon of the egg and its line are only on the card of the visit. Neither the scene nor the sheet «¿Quién va a la cita?» has them, nor says an egg came | R236, R237 |

Three more came as the tracks met: D-E07-24 to D-E07-26, in «What was ruled when the tracks met». D-E07-27 and D-E07-28 are of the product owner, on 2026-12-31: the number of the line of the card (R255) and the approval of the art. D-E07-29 to D-E07-32 came after the review and the QA (R255 to R258).

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track           | Files                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API + rules** | `packages/rules/src/**`, `packages/content/src/**`, `packages/contracts/src/**`, `apps/api/src/**`, each with its `*.unit.test.ts`                                  |
| **Web**         | `apps/web/**`, with its new icon, and `docs/art/hoja-de-contacto.png`                                                                                               |
| **Tests**       | `packages/rules/test/**`, `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                      |
| **Nobody**      | `apps/api/migrations/**`, `apps/api/vitest.config.ts`, every `package.json`, `pnpm-lock.yaml` and what the next table calls complete: a change to them is escalated |

## What this commit has

| Complete: it only changes by escalation                                                                  | Without logic                                                                            |
| -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `friendship` in `eggGrantReasonSchema`, and the payload of `egg.granted` as a strict union of two shapes | `milestoneEggs` (`apps/api/src/features/friendship/eggs.ts`): it throws, nobody calls it |
| `counters.okr4TopFamilyPair` in the answer of the metrics                                                | `speciesHeld` (`features/collection/eggs.ts`): the same                                  |
| `friendshipEggKey`, and `grantEgg` that takes the new reason (`features/grants/grants.ts`)               | `okr4FamilyPairs` (`features/metrics/queries.ts`): the same                              |
| `date` takes the `seed` of the request, which its route already gives it                                 | `date` (`features/friendship/date.ts`): it answers `granted: []` and grants nothing      |
| The seeds of «Seeds and time» and the `LABELS` of story 7.2                                              | `okr4TopFamilyPair` of the metrics: always `{ topCount: 0, total: 0, alarm: false }`     |

There is **no migration**: `friendships.milestones_granted` is there since 7.1. There is nothing new in the rules nor in the content: `milestonesReached`, `nextEggAt`, `pick` and `nextSeed` are built, and so are the two Species of friendship with their art. No route is new, so `PENDING` stays empty, and **nothing is left red**.

It was checked on 2026-12-31 with a whole implementation of the API, since thrown away.

## When there is an egg

- **R203. When** (E07-REQ-35). A date that is accepted, between two of **different Families** (`cross_family` 1), and `milestonesReached(points after it) > milestones_granted`. Then it grants the milestone `milestones_granted + 1`, and `milestones_granted` goes up by 1. Otherwise it grants nothing and leaves the column as it was.
- **R204. One for each date** (D-E07-10): whatever is overdue comes one by one, in the next dates, whoever of the two has them. A pair that reached 20 points before this story has its first egg with its next date.

| Points before | `milestones_granted` | Visited one     | Points after | `level` | Fills a heart | Milestone | `nextEggAt` |
| ------------- | -------------------- | --------------- | ------------ | ------- | ------------- | --------- | ----------- |
| 18            | 0                    | `sad` or `sick` | 19           | 4       | No            | –         | 20          |
| 18            | 0                    | `well`          | 20           | 5       | Yes           | 1         | 50          |
| 19            | 0                    | `sad` or `sick` | 20           | 5       | Yes           | 1         | 50          |
| 19            | 0                    | `well`          | 21           | 5       | Yes           | 1         | 50          |
| 21            | 1                    | `well`          | 23           | 5       | No            | –         | 50          |
| 48            | 1                    | `well`          | 50           | 5       | No            | 2         | 80          |
| 49            | 1                    | `sick`          | 50           | 5       | No            | 2         | 80          |
| 30            | 0                    | `well`          | 32           | 5       | No            | 1         | 50          |
| 56            | 0                    | `well`          | 58           | 5       | No            | 1, not 2  | 80          |

With `firstEggAt` and `eggEvery` at 10, from 48 points with the milestone 1, and the visited one `well` (E07-REQ-54):

| Date                 | 1   | 2   | 3   | 4   | 5   | 6   |
| -------------------- | --- | --- | --- | --- | --- | --- |
| Points               | 50  | 52  | 54  | 56  | 58  | 60  |
| `milestonesReached`  | 5   | 5   | 5   | 5   | 5   | 6   |
| Milestone            | 2   | 3   | 4   | 5   | –   | 6   |
| `milestones_granted` | 2   | 3   | 4   | 5   | 5   | 6   |

- **R205. Within a Family** (E07-REQ-37): points and hearts as ever, never an egg, and `milestones_granted` stays 0, at 20, at 50 and beyond.
- **R206. What does not matter:** whether a heart fills; the Alegría that either gains; the streak, the items and the commands that either has left today; whether the other owner has ever had a date; and **how many either has at home** (E07-REQ-41): nobody counts them, and the date is never refused for a full house.
- **R207. What is never taken back** (E07-REQ-38, R-E07-02): with other figures in the content, the points, `milestones_granted` and every egg stay. If the thresholds go up, `milestones_granted` can be over `milestonesReached`: no egg until it is passed again. `nextEggAt` comes only from the points (A-E07-7).

## Which Species

- **R208. Among which** (E07-REQ-39, D-E07-06). For each owner by themselves: the Species of `origin` `friendship` that are not retired, in the order of the catalogue, without those that **that** owner has in any form. If none is left, all of them. Each weighs 1. What counts as having it:

| What the owner has of that Species                                 | Counts |
| ------------------------------------------------------------------ | ------ |
| A Carogotchi, baby or adult, at home or resting, however old       | Yes    |
| An egg at home that has not hatched                                | Yes    |
| An egg that waits (`grants`, `kind` `egg`, `pending`), however won | Yes    |
| A grant already `delivered`, by itself                             | No     |
| Whatever somebody else has, also of the same Family                | No     |

- **R209. With which seed** (E07-REQ-40): `pick` with the seed of the request for the egg of the **actor**, and with `nextSeed(seed)` for that of the other owner. A date draws nothing else. The seed is the same in the three attempts, and what each has is read again in each one.

| Seed       | `nextSeed` | Actor, without any | The other owner, without any |
| ---------- | ---------- | ------------------ | ---------------------------- |
| 0          | 1013904223 | `trenzo`           | `farolete`                   |
| 1          | 1015568748 | `farolete`         | `trenzo`                     |
| 2          | 1017233273 | `trenzo`           | `farolete`                   |
| 7          | 1025555898 | `farolete`         | `trenzo`                     |
| 4294967295 | 1012239698 | `farolete`         | `trenzo`                     |

- **R210.** With both of them to choose from, the two owners always get different ones, because `nextSeed` changes the parity. With one left it is that one, whatever the seed. The Species is fixed as the egg is granted and never drawn again. Tests work it out with `friendshipSpecies` of the support, not with these names. That there is one Species of friendship at least that is not retired is of the content: with none, the rule says nothing.

## What it saves

- **R211. Two rows in `grants`** (E07-REQ-36), that of the actor first:

| Column                          | What it has                                                                                          |
| ------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `id`                            | A new UUID: the `grantId`                                                                            |
| `grant_key`                     | `friendship:{friendshipId}:{milestone}:{memberId}`, with the `id` of the pair and of whoever gets it |
| `member_id`                     | Whoever gets it                                                                                      |
| `kind`, `reason`, `status`      | `egg`, `friendship`, `pending`                                                                       |
| `content_id`                    | Its Species                                                                                          |
| `carogotchi_id`, `delivered_at` | Null                                                                                                 |
| `clan_day`, `created_at`        | Those of `now`                                                                                       |
| `version`                       | 1                                                                                                    |

- **R212. The row of the pair.** In place of the last sentence of R156: a later date writes `milestones_granted` too, with R203. The first date of a pair writes it as it creates the row, 0 with the content of today: with a `firstEggAt` of 2, that date already grants the milestone 1, with the `id` that the row gets.
- **R213. One batch**, that of R157 with this more. The guards are the same: nothing counts who is at home, and nothing reads whether the key is there.

| Part                      | What it has                                                                                                                                                                                  |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guards, in this order     | `memberActive` of the actor, `memberActive` of the other owner, `versionIs` of own, `versionIs` of the visited one, `versionIs` of `friendships` if there is a row, `usageBelow` (`date`, 1) |
| Statements, in this order | Own; the visited one; the pair; **the egg of the actor; that of the other owner**; the use; the receipt                                                                                      |
| Facts, in this order      | The pending transitions of own; those of the visited one; `interaction.date`; `friendship.level_up`, if it fills a heart; **`egg.granted` of the actor; that of the other owner**            |

- **R214. The facts** (E07-REQ-44). One `egg.granted` for each egg, with the `occurred_at` of the other facts of the date (R159), `carogotchi_id` and `other_carogotchi_id` null and `origin` `friendship`:

|                         | Of the egg of the actor                                                                                      | Of that of the other owner         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| `owner_*`               | The actor and their Family                                                                                   | The other owner and theirs         |
| `actor_*`               | The **other** owner and theirs                                                                               | The actor and theirs               |
| `ownCarogotchiId`       | Own                                                                                                          | The visited one                    |
| `otherCarogotchiId`     | The visited one                                                                                              | Own                                |
| The rest of the payload | `speciesId`, that of its row; `reason` `friendship`; `friendshipId`; `milestone`, the same number as its key | The same, with its own `speciesId` |

- **R215.** The payload is strict: with `reason` `friendship` the four keys of the pair are compulsory, and with `adoption`, `streak` or `evolve` none of them is taken.
- **R216. What it is not:** no care, item, streak nor visit; no `members.version`; no command of the 400. `egg.granted` makes nobody active and is in no figure but that of R231, although it names as its actor somebody who did nothing.
- **R217. INV-7 and INV-3.** What a date may leave to the other owner is that of R161 and, with a milestone, one row more in `grants`. Nothing that they had changes or is spent: the egg takes no place at home until they bring it, never expires and does not take away another one. Nobody can ask for an egg, choose its Species nor say whose it is: the request is that of 7.1.

## The answer, twice and at once

- **R218. `granted`** (E07-REQ-43): `[{ kind: "egg", grantId, speciesId, reason: "friendship" }]`, that of the actor and nothing more, or `[]`. No answer to the actor says that the other owner has got one, nor which. The rest of the answer is that of R142.
- **R219. The same `commandId`** gives back the answer saved, with its egg, also after that egg has been brought home or has hatched. Ten at once: two rows, two facts and one answer.
- **R220. A refusal grants nothing**, whatever the points: the order is that of R149. A date refused by the limit of the day at 19 points leaves the pair at 19.

| Rule     | Between the read and the batch                                                                           | What decides                     | What comes of it                                                                                                                                                                                       |
| -------- | -------------------------------------------------------------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **R221** | The other owner has their date with the same pair, at 19 points, both `well` (E07-REQ-47)                | `versionIs`                      | 200 for both. The first one answers its egg; the one that starts again, `granted: []`, 23 points and `leveledUp` false. **Two rows and not four**, `milestones_granted` 1, and both owners have theirs |
| **R222** | The same at 18, both `sad` because of their Comida                                                       | `versionIs`                      | The first one leaves 19 and no egg; the one that starts again leaves 20, and the egg is in **its** answer. Two rows                                                                                    |
| **R223** | Another Member has the date of a milestone with the **same** visited one                                 | `versionIs` of the visited one   | It starts again and sees the egg that waits: the other owner gets two eggs, of different Species if they had neither                                                                                   |
| **R224** | The same with **another** one of the same owner                                                          | Nothing: they share no row       | Both are saved at the first attempt, and that owner may get two of the same Species. It is accepted (race 13 of the design)                                                                            |
| **R225** | Either owner fills their house: an adoption, an egg brought home or one that comes back from its rest    | Nothing                          | 200 at the first attempt, with both eggs. The egg waits, and bringing it home is `home_full`                                                                                                           |
| **R226** | Either owner brings home, or hatches, an egg of friendship that they already had                         | Nothing                          | 200 at the first attempt. That Species counts as held, before and after                                                                                                                                |
| **R227** | The other owner, or the actor, is retired                                                                | `memberActive`                   | `not_found`, or `unauthenticated`. No egg for either of the two, and the pair as it was                                                                                                                |
| **R228** | The key of either egg is already there, with `milestones_granted` behind: only a fault could leave it so | The unique key, the last defence | `conflict` after three attempts, and nothing saved                                                                                                                                                     |

## After it is granted

- **R229. Bringing it home** (E07-REQ-42) is `POST /api/eggs/{id}/claim` as 5.2 left it, for each owner with their own `grantId`: that of the other is `not_found`. Until then it is in `pendingEggs` of `GET /api/carogotchis`, with `reason` `friendship`, by `created_at` and `id` among the rest. It then needs its warmth, with four hours between touches. As it hatches, `carogotchi.hatched` has `origin` `friendship`, which `okr4.friendshipEggsHatched` counts (E07-REQ-45), and its Species is discovered. **Nothing of this is new code**: a fault in it is escalated.
- **R230. Resting and retiring.** They touch neither the pair nor the eggs that wait. A retired owner finds theirs on coming back.

`GET /api/carogotchis/{id}` **does not change**: `friendships` and `crossFamily` are those of 7.1. It never tells `milestones_granted`, nor that somebody has an egg.

## Metrics

- **R231. `counters.okr4TopFamilyPair`** (E07-REQ-46): `{ topCount, total, alarm }` over every `egg.granted` with `origin` `friendship`, by its **unordered** pair of `actor_family_id` and `owner_family_id`. `total` is how many there are, `topCount` those of the pair of Families with the most, and `alarm` is true with `total` of 6 or more and `topCount × 2 > total`. Whoever has been retired still counts, and so does an egg that was never brought home. No other origin nor type does.

| Eggs of each pair of Families | `okr4TopFamilyPair` |
| ----------------------------- | ------------------- |
| None                          | `{ 0, 0, false }`   |
| 2                             | `{ 2, 2, false }`   |
| 2 and 2                       | `{ 2, 4, false }`   |
| 6                             | `{ 6, 6, true }`    |
| 4 and 2                       | `{ 4, 6, true }`    |
| 2, 2 and 2                    | `{ 2, 6, false }`   |
| 4 and 4                       | `{ 4, 8, false }`   |

- **R232. Up to when**: those whose `clan_day` is not after the Sunday of the week asked for, or that of week 8 if it is earlier, without a lower limit: the window of `okr4` (E05-REQ-63). Without a closed week the answer does not change. «Cómo va el clan» shows nothing of it (D-E05-34).

## Seeds and time

**API**, in `support/friendship.ts`:

- `seedFriendship(one, other, points, changes)` now leaves the pair **as its dates would have**: `milestones_granted` is `milestonesReached(points)`, or 0 with `cross_family: 0`. So from 19 the next date gives the first egg, from 20 it gives none and from 48, the second. For one that is behind, `{ milestones_granted: 0 }`. `cross_family` always has to agree with the two Families.
- `friendshipEggsOf(memberId)`: its rows of `grants` with a key of friendship. `FRIENDSHIP_SPECIES`, and `friendshipSpecies(seed, held)`: which one a seed gives to somebody who has those.
- `phone.app.seed.value` is the seed of the request. `eggFacts` and `overtaken` of `collection/setup.ts`, `claimEgg`, `seedPendingEgg(memberId, { content_id })` and `species_id` of the seeds of Carogotchis say the rest.
- For other figures, or a retired Species, replace the content before the app is loaded (`vi.mock` of `content/data`), as `collection/retired-species.test.ts` does.
- `seedFact` of `support/metrics.ts` with `type` `egg.granted`, `origin` `friendship`, `actor` and `owner`.

**Browser**, in `e2e/support/database.ts`:

- `giveFriendship(name, name, points, milestones?)`, with the same rule: with 19 the next date gives an egg.
- `almostHatch(displayName)`: every egg that the Member has at home needs one touch more, and takes it now. The page has to read it: come back to the app, or reload.
- Nobody chooses the seed there: the Species is read from `grants`.

## Web

### The card «Amistad» (E07-REQ-48, 49)

R172 no longer holds. The rest of R170, R171 and R173 does.

- **R233. With one of another Family** (`crossFamily` true): after the five hearts, in their same line, the icon `friendship-egg` ×2, with a gap of 8 px; and under them, `datesToGo` with its number (R255). Always, also with no heart, with the five full and with none of one's own at home: a pair wins more eggs.
- **R234. With one of the same Family**: no icon, and under the hearts `onlyAcrossFamilies`.
- **R235.** Only `crossFamily` decides which line it is and whether there is an icon, and never `nextEggAt`. No figure is seen but the number of dates of R255: neither the points nor `nextEggAt`. The icon is hidden from a screen reader and out of the `meter`, which is still heard «Amistad, 2 de 5»; the line is read as text, with its number. The card cannot be touched. In an egg there is neither the card nor the line.
- **R236. Only there** (D-E07-23): the five hearts of the scene and those of each row of the sheet have neither the icon nor the line, with either Family.

### From the scene to the prize (E07-REQ-50)

- **R237. The scene is that of 7.1**, letter by letter, also with an egg in `granted`: nothing on it, seen or heard, says that an egg comes.
- **R238. The step.** With an egg in `granted`, the three ways of closing the scene, «¡Vale!», Esc and back, go on to the prize, which takes its place without the visit being seen between them. Without one, R192. It opens once: neither a reload nor forward in the history brings it back, and the egg waits.
- **R239. The list.** With the answer, while the scene is open, the web reads `GET /api/carogotchis` again with `X-Refresh: auto`, so that the prize knows whether there is room. If it fails, nothing is said; while no list has said it, the house is not full and the server decides, as in 5.2.
- **R240. The prize** is that of 5.2 with everything that its contract says: the egg of its Species in `wobble`, `seeEgg`, `later`, `retry`, the ten seconds, the connection and the wait of its buttons, for touch and key, which is here of one second (R256). What changes, for an egg whose `reason` is `friendship`: its title, and so the name of its `main`, is `friendshipEgg`; and there is **no line of a reason**, nor a gap in its place. One of any other reason is as before.
- **R241. With the house full** (E07-REQ-51), as in 5.2: `myPets` in place of `seeEgg`, and the text in its card, `sendOneToRest` with an adult at home and two at least that are not eggs, or `waitUntilGrown`. A `home_full` of the server changes the screen to this one.
- **R242. Where each one goes:**

| Touch or answer                                            | What happens                                                                                                                                                           |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `seeEgg`, accepted                                         | Casa, with the new egg on the screen. Nothing says so                                                                                                                  |
| `already_claimed`; `not_found`, still the same Member      | Casa, with `alreadyClaimed`; with `hasChanged`                                                                                                                         |
| `daily_limit_reached`                                      | `dailyLimit` there, and it stays                                                                                                                                       |
| `myPets`                                                   | Casa, with «Todos» open and the focus on «Cerrar»                                                                                                                      |
| `later`, Esc, back                                         | **The visit**, at the same scroll, with the focus on «Cita», its use spent and the card right, and without boxes. Nothing is said. The egg waits in «Huevos esperando» |
| `forbidden`, or a list of another Member; the session ends | The web starts again; the PIN                                                                                                                                          |

After any of them the bar takes no touch for 400 ms and, back in the visit, neither do the six buttons (R192). The keyboard does not wait. Another back leaves the visit.

- **R243. The visited one is gone meanwhile** (D-E07-22, with R200): the scene stays, and with an egg it goes on to the prize all the same. Then `later`, Esc and back go to Clan with `gone`; `seeEgg` and `myPets`, to Casa, where nothing is said of it.

### «Huevos esperando», and whoever was away

- **R244. The row** of an egg of friendship says `becauseFriendship` where the others say `becauseStreak` or `becauseGrown` (D-E07-21), for both owners. Its button, its name and its order are those of 5.2, and neither the row nor its name says the Species.
- **R245. The other owner** is told nothing as it happens. On their next read of Casa they have the gift mark on «Todos», which is then named `allPetsNews`, also with only one Carogotchi, and the egg in «Huevos esperando». No prize opens for it. The same goes for an actor whose answer brought no egg (R221) and for one who left before the prize.
- **R246. An answer that nobody waits for** (R186), with the visit closed or after 10 s: neither the scene nor the prize. `retry` gets the same answer, with its egg, and then come both. If the egg had already been brought home from another device, `seeEgg` says so in Casa.
- **R247. The Carodex** (E07-REQ-52): once it hatches, its card is discovered, with «¡Nueva especie!» if it is the first of its Species. While the egg waits, or is an egg at home, its card still says `bornOfFriendship`. Nothing here is new code.

### Layout, and for the tests

- **R248 (PINNED).** At 360×740, 320×480 and 1280×800 no word is cut and nothing scrolls sideways. In the card, the icon does not part from its hearts: if the line does not fit beside the word, both go under it. The three send buttons are where R173 says. The prize keeps the layout of 5.2, with its longer title whole and its two buttons in sight, also with the house full. With forced colours, the line of the icon takes the colour of the text, as that of the hearts. Revised by R252: at 320×480 the prize may scroll.

| What                      | How it is found                                                                                                                    |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| The icon of the egg       | `[data-friendship-egg]`, one in the card, out of `role="meter"`, inside `aria-hidden="true"`; its `svg` of 32×32 is it or is in it |
| The line under the hearts | Its text, once                                                                                                                     |
| The prize                 | `main` named `friendshipEgg`, with its first heading; inside it, all as in 5.2                                                     |
| The scene and the visit   | As in 7.1 (R194). While the scene or the prize is open, the visit is not seen and cannot be reached                                |
| A row that waits          | As in 5.2, with `becauseFriendship` in it                                                                                          |

### Texts

All of them are in `LABELS`, «Story 7.2».

| Label                | Text                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| `datesToGo`          | Faltan N citas para el huevo; Falta 1 cita para el huevo. Not that of `EXPERIENCE.md` (D-E07-27) |
| `onlyAcrossFamilies` | Los huevos de amistad nacen entre familias distintas                                             |
| `friendshipEgg`      | ¡Huevo de amistad!                                                                               |
| `becauseFriendship`  | Por una amistad. New: in no document yet (D-E07-21)                                              |

`seeEgg`, `later`, `myPets`, `sendOneToRest`, `waitUntilGrown`, `alreadyClaimed`, `waitingEggs`, `allPetsNews`, `bornOfFriendship` and `gone` are those of before.

### Art

One icon of 16×16, `friendship-egg`, letter by letter from `DESIGN.md`, «Amistad y Cita (E07)», with 4 colours. In the code it is `FRIENDSHIP_EGG` of `visit-icon-maps.ts`, and on the contact sheet it is the last one of the line of the visit, after that of the date (R196). It is not in this commit. There is no new sprite, sky nor layer: `pnpm art:build` writes nothing new. The product owner approved it on 2026-12-31, with the rest of the art of E07 (D-E07-28).

### What was ruled when the tracks met

By the orchestrator, on 2026-12-31, where this file said nothing or said it in two ways. Those with a decision: Decidido por el orquestador; pendiente de revisión del responsable de producto.

- **R249. A list of another Member** (R242), read with the scene or with the prize open: the web does what it already does when the session is of another profile, as in the prize of 5.2. Nothing is sent nor shown for the wrong Member.
- **R250. Behind the prize** (R243) the visit need not be read again. If it is and the visited one is gone, nothing is seen of it until the prize is left.
- **R251. A reload with the prize open** (R238, D-E07-25) starts the app as ever, without the prize, and the egg waits in «Huevos esperando».
- **R252. At 320×480** (R248, D-E07-26) the prize may scroll, as that of 5.2 does. It opens at its top, with its title in view, and both buttons can be reached. At 360×740 and 1280×800 they are in sight as it opens.
- **R253. The visited one is gone while the date waits for its answer** (D-E07-24): straight to Clan with `gone`, as in 7.1, with neither the scene nor the prize, also if the answer brings an egg. The egg waits in «Huevos esperando», with the mark on «Todos».
- **R254. Forced colours.** On a dark page the line of the icon of the egg and those of «Regalo» and «Emote» take the colour of the text, as R132 and R202 say of the rest. On a light one, and without forced colours, all of them keep `ink`: «the colour of the text» of R248 is of a dark page. In the face of «Emote» only its outline changes. Its eyes and its mouth stay `ink`, because white on `cream` is not seen.

By the product owner, on 2026-12-31:

- **R255. How many dates are left** (D-E07-27, revised by D-E07-29). With one of another Family, the line is `datesToGo(N)`. N is `nextEggAt` less `points`, divided by the most that a date gives and rounded up: the larger of `pointsWell` and `pointsUnwell` of `friendship.json`, never a copied number. So it is exact while both are well, and a minimum otherwise: a date with one that is not well may leave it as it was. Until the egg it never goes up for the same pair. The pair is the one whose hearts are seen (R171); without any, N is that of a pair without points. After a date it is worked out with the `friendship` of the answer, before the visit is read again. On reaching an egg it starts again for the next one. As `nextEggAt` comes only from the points (R207), a pair whose eggs are overdue reads the dates to the next one all the same. If an answer had no `nextEggAt`, the line would be «Faltan citas para el huevo», without a number: the server never sends that with `crossFamily`. The web takes the figures from `@caromagotchi/content/friendship`, a file like `items.ts`, and never from `content/data`. **No answer of the API changes.** At the three sizes the line takes two lines at most with two digits.

  **Revised on 2026-12-31 (D-E07-29)**, by the orchestrator and to be reviewed by the product owner: N was divided by the least that a date gives, so it said 20 where 10 were enough and went down by two with each date.

| Points | 0   | 1   | 17  | 18  | 19  | 20  | 48  | 49  | 50  |
| ------ | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| N      | 10  | 10  | 2   | 1   | 1   | 15  | 1   | 1   | 15  |

By the orchestrator, on 2026-12-31, after the independent review and the QA in a browser. Those with a decision: Decidido por el orquestador; pendiente de revisión del responsable de producto.

- **R256. The first second of the prize** (D-E07-30, revises R240). The prize that takes the place of the scene holds its buttons for 1000 ms and not for 400: neither a touch nor a key, with `aria-disabled` and looking as always (`settling`). If the list says meanwhile that the house is full, `myPets` does not come before that second either; a change after it waits the 400 ms of 5.2. `seeEgg` has the focus from the start, and Esc and back close it from the start. After it, R242: for 400 ms neither the bar nor any of the six takes a touch. The figure is one constant, `AFTER_SCENE_MS` of `use-settled.ts`. A prize that opens anywhere else is that of 5.2, with its 400 ms.
- **R257. A taller header** (D-E07-31, revises R173 and completes R128). At 360×740, as the visit opens, the three buttons are whole over the bar with up to two lines of the name and two of «de {dueño} – {Familia}». `pet-screen` gives what the header has over 80 px, which is a name of one line and an owner of two, down to the height of its scene: 244 px up to there, 212 with two and two, 200 at least. With a header of up to 80 px no pixel changes. With one of more than 124 px the sky gives no more, and the buttons are reached by scrolling. The web measures the header (`useHeaderHeight`, `--visit-header`); hidden under the scene of a date it keeps the last measure, so the visit is where it was.
- **R258. «Elige otro», only if there is another** (D-E07-32, revises R185). After `own_unavailable` or `validation_failed`, once the list of theirs has been read again, in the sheet as on the page. If the list cannot be read, or takes 10 s, what was known decides.

| Of theirs, at home                                    | What is said                    |
| ----------------------------------------------------- | ------------------------------- |
| Another one that can go                               | `chooseAnother`                 |
| No other one, and the one that was asked about sleeps | `isAsleep`                      |
| The same, and it is sick and awake                    | `unwell`                        |
| The same, and it has gone to rest                     | `isResting`, «Está descansando» |
| The same, and it is gone, or nothing says why         | `hasChanged`                    |

- **R259. The six icons of «Envía un emote»** (completes R254 and R132). With forced colours on a dark page, the outline of each one takes the colour of the text, as that of «Emote». What is inside it stays `ink`: eyes, mouths, fingers and the folds of the letter are on a light colour. On a light page, and without forced colours, nothing changes.

## Tests to write

### Rules, `packages/rules/test/friendship.test.ts`

E07-REQ-53, with the functions of 7.1: 18 to 19 and 18 to 20, 19 to 21, 48 to 50, with `levelOf`, `milestonesReached` and `nextEggAt`; that with the content of today no date passes two milestones, from any points; the table of R204 with the thresholds at 10. In `pick.test.ts`, the table of R209.

### API, `apps/api/test/friendship/` unless it says otherwise

| File                           | What it has                                                                                                                                                                                                                                                       | E07-REQ              |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `eggs.test.ts`                 | R203 to R207 and R211 to R220: both rows and both facts whole, crossed between the two owners; the batch in its order; from either side; the same Family at 20 and at 50; both houses full; every other table as it was, `members` included; the log says nothing | 35 to 38, 41, 43, 44 |
| `eggs-species.test.ts`         | R208 to R210: the five seeds; each way of having one, for each of the two owners; with both; what somebody else has does not count                                                                                                                                | 39, 40               |
| `eggs-races.test.ts`           | R221 to R228                                                                                                                                                                                                                                                      | 47, 54               |
| `eggs-backlog.test.ts`         | With the content replaced: the six dates of R204, a first date that grants, a threshold that goes up, a retired Species of friendship                                                                                                                             | 35, 38, 54           |
| `eggs-home.test.ts`            | R229 and R230: `pendingEggs` of both, each one brings theirs and not the other’s, days later; it hatches, is counted in `okr4` and is in the Carodex                                                                                                              | 42, 45               |
| `social/inv7.test.ts`          | A date that reaches a milestone: over R161, the other owner has one row more in `grants`, and nothing else                                                                                                                                                        | 36, 41               |
| `node/dates-to-egg.test.ts`    | R255: the table; without a pair; with other figures, by the most that a date gives; that a date with one that is well takes one off and no other adds one; the two texts                                                                                          | 48                   |
| `metrics/family-pairs.test.ts` | R231 and R232: the table, both directions as one pair, the weeks as in `friendship-eggs.test.ts`, somebody retired; and through the API                                                                                                                           | 46                   |

**Mutations worth trying** once it is built: all that is overdue at once; `>=` in place of `>`; the points before the date; without `cross_family`; the seeds the other way round, or the same twice; without the eggs that wait, or those that rest, among what is held; `not_found` for a full house; both eggs in `granted`; the actor of a fact as its owner; the two Carogotchis of a payload swapped; without `versionIs` of the pair; `milestones_granted` as `milestonesReached`; `members.version` written; the pair of Families in its order; `total > 6`.

### Browser, `e2e/specs/friendship.spec.ts`

| Test                                                                                                                                                                                                                                                 | Tag        | E07-REQ        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------- |
| **Two Members of different Families reach the milestone, and each one gets and hatches an egg of friendship that is in their Carodex**: from 19 points, with one date; the actor by the prize and the other owner by «Todos»; `almostHatch` for both | `@ci`      | 55, 42, 50, 52 |
| At 360×740, 320×480 and 1280×800: the card with either line, and the prize with room and with the house full                                                                                                                                         | `@desktop` | 48 to 51       |
| With the keyboard: from the scene to the prize, `later`, and the focus on «Cita»; Esc in both                                                                                                                                                        | `@desktop` | 50             |
| Forced colours: the icon of the egg beside the hearts                                                                                                                                                                                                | `@desktop` | 48             |
| The card: another Family with 0 and with 5 hearts and with none of one’s own; the same Family; an egg; no figure; what a screen reader has                                                                                                           | –          | 48, 49         |
| The scene with an egg on its way is the same, and the sheet has no icon                                                                                                                                                                              | –          | 50             |
| «¡Vale!», Esc and back lead to the prize; `later`, Esc and back, to the visit where it was; the second back, to Clan                                                                                                                                 | –          | 50             |
| Quick second touches: over the prize, after closing it, on the bar and on the six                                                                                                                                                                    | –          | 50             |
| R256: the prize takes nothing for a second, also if the house turns out to be full, nor from somebody who touches twice a second                                                                                                                     | –          | 50, 51         |
| R257: at 360×740, the three buttons whole and the height of the sky with four headers, also after a date                                                                                                                                             | –          | 26             |
| R258: each reason without «Elige otro», in the sheet and on the page; the list that cannot be read                                                                                                                                                   | –          | 30             |
| R259: the six icons of the Emotes with the colours forced and without                                                                                                                                                                                | –          | E06-REQ-86     |
| The house full, with a rest that can be and without it; `myPets`; it fills from another device before `seeEgg`                                                                                                                                       | –          | 51             |
| The visited one gone with the scene open: the prize, and then Clan or Casa                                                                                                                                                                           | –          | 50             |
| An answer that is lost, and `retry`: the same request, the scene, the prize, one egg; one that comes late, neither; brought home from elsewhere, `alreadyClaimed`                                                                                    | –          | 43, 50         |
| The other owner: the mark, `becauseFriendship`, no prize; the same for an actor whose answer has no egg                                                                                                                                              | –          | 42             |
| 50 points of the same Family: no prize, and nothing in «Huevos esperando»                                                                                                                                                                            | –          | 37, 49         |
| The Carodex says `bornOfFriendship` while it is an egg, and is discovered once it hatches                                                                                                                                                            | –          | 52             |

`pnpm e2e:ci` goes from 70 to **71**.

## What changes of earlier stories

With what is marked «Done» in place, **no earlier acceptance test of the API failed** with the whole implementation; the two unit tests that did are here. The list of the browser and of `node/art` comes from reading them.

| Test                                                                                                                                                                     | Who   | Why                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- | -------------------------------------------------------------------------------------------------------------- |
| `collection.unit.test.ts` and `metrics.unit.test.ts` of the contracts; `metrics/query.test.ts` and `metrics/figures.test.ts`; `inventedWeek` of `e2e/support/metrics.ts` | Done  | A reason, a payload and a counter more                                                                         |
| `friendship/date.test.ts`, the table of points of R142                                                                                                                   | Done  | Its pairs have had their eggs, so that it is still about the points                                            |
| `friendship.spec.ts`, «that fills the fifth»                                                                                                                             | Done  | The same: with its first egg given, the scene leads back to the visit                                          |
| `friendship/date.unit.test.ts`, «R142: two of one Family have no next egg, and 20 points give none yet»                                                                  | API   | 20 points give one now                                                                                         |
| `metrics/metrics.unit.test.ts`, «reads a week with 6 queries…»                                                                                                           | API   | They are 7, with an index each: `activity_day_type` once more                                                  |
| `node/art/visit-icons.test.ts`, `ICONS_E07`; `node/art/contact-sheet.test.ts`, `REAL_VISIT`                                                                              | Tests | One icon more, once the web track adds it: red with the web, not with the API                                  |
| `friendship.spec.ts`, «under the buttons, its word and its hearts, and neither an egg nor a line nor a figure»                                                           | Tests | R172 no longer holds: six drawings and a line                                                                  |
| `friendship.spec.ts`, the layout at the three sizes                                                                                                                      | Tests | The card is taller. What it checks still has to hold as it is                                                  |
| `visit.spec.ts`, «nothing says how many are left to heal it»; `clan.spec.ts`, «a sick baby: its head, its drawing and its squares»                                       | Tests | They ban any figure in a visit: the line with the dates that are left is taken out once, by its pattern (R255) |
| `prize`, `prizeTitle` and `watchPrize` of `e2e/support/eggs.ts`                                                                                                          | Tests | They look for `newEgg`: another title has to be possible, without changing what the tests of 5.2 check         |

One that breaks and is not here is a fault of the track that broke it.

## Where the documents disagree (PINNED)

| What                                                                                                                                      | Which holds                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `EXPERIENCE.md`, «Medidor de Amistad» and UXQ-109: «Faltan citas para el huevo», without figures                                          | With its number, by the product owner (R255, D-E07-27 and D-E07-29) |
| `EXPERIENCE.md`, «Sheet "Todos"», has only two reasons, and no line for one that the web does not know. From now on it knows `friendship` | A line of its own (R244, D-E07-21)                                  |
| `EXPERIENCE.md`, «Amistad en la misma Familia», names «Visita y escena de Cita» for the icon and the line; its card row, only the card    | Only the card (R236, D-E07-23)                                      |
| `EXPERIENCE.md`: `later` of the prize «vuelve a la Visita». D-E07-19: a visited one that is gone leads to Clan as the scene closes        | The prize goes first, and Clan comes with `later` (R243, D-E07-22)  |
| The design has the example 18, `sad`, to 19, and 19, `well`, to 21; E07-REQ-53 says «a 21» of a pair with 18                              | From 19: 18 and 2 are 20. Both give the milestone 1 (R204)          |
| `EXPERIENCE.md`, UXQ-125: `seeEgg` in «Mientras no estabas» does not bring it home                                                        | It is of E08. Here it does (R242)                                   |

## Requirement → who builds it and who tests it

«Browser» is `e2e/specs/friendship.spec.ts`, whose tests carry the number of their requirement.

| E07-REQ | Rules              | Built by             | Tested in                                                            |
| ------- | ------------------ | -------------------- | -------------------------------------------------------------------- |
| 35      | R203, R204         | API                  | `eggs.test.ts`, `eggs-backlog.test.ts`                               |
| 36      | R211 to R213       | API                  | `eggs.test.ts`, `social/inv7.test.ts`                                |
| 37      | R205               | API                  | `eggs.test.ts`; browser                                              |
| 38      | R207, R230         | API                  | `eggs-backlog.test.ts`, `eggs-home.test.ts`                          |
| 39, 40  | R208 to R210       | API                  | `eggs-species.test.ts`, `packages/rules/test/pick.test.ts`           |
| 41      | R206, R225         | API                  | `eggs.test.ts`, `eggs-races.test.ts`                                 |
| 42      | R229, R244, R245   | Done in 5.2; web     | `eggs-home.test.ts`; browser                                         |
| 43      | R218, R219         | API                  | `eggs.test.ts`                                                       |
| 44      | R214, R215         | API; its shape, done | `eggs.test.ts`, `collection.unit.test.ts` of the contracts           |
| 45      | R229               | Done in 5.3          | `eggs-home.test.ts`                                                  |
| 46      | R231, R232         | API                  | `metrics/family-pairs.test.ts`                                       |
| 47      | R221, R222, R228   | API                  | `eggs-races.test.ts`                                                 |
| 48, 49  | R233 to R236, R255 | Web                  | Browser, `node/art/visit-icons.test.ts`, `node/dates-to-egg.test.ts` |
| 50, 51  | R237 to R243, R246 | Web                  | Browser                                                              |
| 52      | R247               | Done in 5.3          | Browser                                                              |
| 53      | R203, R204         | Tests                | `packages/rules/test/friendship.test.ts`                             |
| 54      | R203 to R228       | Tests                | Those of the API                                                     |
| 55      | –                  | Tests                | Browser (`@ci`)                                                      |
| 56      | –                  | A person             | The real figures of weeks 2 and 4                                    |

## Not testable here

- Two dates at the same instant on a deployed D1: local D1 is one process.
- The CPU of a date with a milestone and the rows that it writes (AD-106).
- The sixteen hours of warmth of an egg of friendship, on `preview`.
- What a real screen reader says as the prize takes the place of the scene, and the back of a real phone in both.
- Whether the pace of the eggs is right, and whether a child understands «Faltan N citas para el huevo» with the five hearts full, or why it stays the same after some dates (E07-REQ-56, R-E07-01).
