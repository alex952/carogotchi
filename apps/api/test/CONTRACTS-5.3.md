# Contracts for the three tracks – story 5.3

What the tracks of story 5.3 share: «El Carodex enseña lo descubierto por mí y por mi Familia», E05-REQ-55 to 76. The design is `arch-epic-coleccion-y-carodex.md` (AD-74 and «Carodex derivado»), the shapes are in its `contract.yaml`, the texts in `EXPERIENCE.md` and the anatomy in `DESIGN.md`. The decisions D-E05-01 to D-E05-68 of the epic hold here. The contracts of earlier stories, up to [CONTRACTS-5.2.md](./CONTRACTS-5.2.md) with its rulings, still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` or `packages/rules/src` beyond what this file names.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree. It was decided during the build and the product owner has yet to review it.

Of E07 and not of this story: any egg of friendship, and with it any friendship between Carogotchis. Here friendship is only the `origin` of two Species, their hearts and their count in the metrics. There is no Carodex of another Family, for anybody. «Cómo va el clan» does not show `okr4` (D-E05-34).

**Text at 200 % is not a requirement** (D-E05-47): no rule and no test of this story is about it. The sizes that count are 360×740, 320×480 and 1280×800, and forced colours.

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track           | Files                                                                                                                                                                                                 |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API + rules** | `packages/rules/src/**`, `packages/content/src/**`, `packages/contracts/src/**`, `apps/api/src/**`, each with its `*.unit.test.ts`                                                                    |
| **Web**         | `apps/web/**`                                                                                                                                                                                         |
| **Tests**       | `packages/rules/test/**`, `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                                                        |
| **Nobody**      | `apps/api/migrations/**`, `apps/api/vitest.config.ts`, every `package.json`, `pnpm-lock.yaml`, `docs/art/hoja-de-contacto.png`, and what the next table calls complete: a change to them is escalated |

In practice: the API writes `features/collection/{carodex,streaks}.ts`, `features/care/{queries,commands}.ts` and `features/metrics/**`; the rules need nothing new. The web writes `features/carodex/**`, `features/entry/entry.tsx`, `features/home/hatch-screen.tsx` and `app/styles.css`, with a component for the signs of rarity.

## What this commit has

| Complete: it only changes by escalation                                                                    | Without logic: the body throws `not implemented`                                                      |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `myCarodexSchema`, `familyCarodexSchema`, `hatchResponseSchema` and `okr4` of `metricsWeekSchema`          | `readMyCarodex`, `readFamilyCarodex` (`apps/api/src/features/collection/carodex.ts`)                  |
| The two routes (`apps/api/src/http/carodex-routes.ts`), their actions and their rule                       | `streakShown` (`apps/api/src/features/collection/streaks.ts`)                                         |
| `restedAt` in what `listCarogotchisForMetrics` gives                                                       | `listDiscoveries`, `listFamilyDiscoveries`, `hasDiscovered` (`apps/api/src/features/care/queries.ts`) |
| `apps/web/src/app/rarity-icon-maps.ts`, its place on the contact sheet and `node/art/rarity-icons.test.ts` |                                                                                                       |
| `apps/web/src/features/carodex/carodex-api.ts`; `hatch` of `home-api.ts`, which reads `newSpecies`         |                                                                                                       |
| The `LABELS` of story 5.3, `e2e/support/carodex.ts` and `origin` of `seedFact`                             |                                                                                                       |

**Already true:** `carogotchi.hatched` has the `origin` of its Species (E05-REQ-62): it only has to be shown with one of friendship. `sprite` paints `unknown` for a sheet that is missing or fails (E05-REQ-73).

**Present in the types and not obeyed yet:** `hatch` does not send `newSpecies`, `okr4.friendshipEggsHatched` is always 0 and resting changes nothing in the sicknesses (API); there is no tab, no Carodex and no «¡Nueva especie!» (web).

Both routes answer `internal`, so they are in `PENDING` of `families/unimplemented-routes.test.ts`. The test track empties that list; it is red there until the merge. Nothing else is left red.

There is **no migration and no new table**: everything comes from `carogotchis`, `members`, `streaks` and `activity`. There is no new error code, fact, security event or figure of the content.

## Routes

| Route                     | Action               | Answer                                                                                                                 |
| ------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `GET /api/carodex`        | `carodex.readMine`   | 200 `{ serverNow, memberId, total, discovered: [{ speciesId, discoveredAt, owned }], streak: { current, nextEggAt } }` |
| `GET /api/carodex/family` | `carodex.readFamily` | 200 `{ serverNow, memberId, total, species: [{ speciesId, members: [{ id, displayName, avatarId }] }] }`               |

Both only read: apart from renewing the session, nothing is written, and with `X-Refresh: auto` nothing at all. `memberId` is the Member of the session in both (D-E05-22). `Cache-Control: no-store`, as every route.

### Who sees what

| Who asks                                   | `carodex.readMine` | `carodex.readFamily`         |
| ------------------------------------------ | ------------------ | ---------------------------- |
| Without a session, or with only a pass     | `unauthenticated`  | `unauthenticated`            |
| With a temporary PIN, whatever the role    | `forbidden`        | `forbidden`                  |
| A Member, a family admin or the clan admin | Their own          | That of **their own** Family |

- **Whose it is comes from the session and from nowhere else.** Neither route takes an id. A query is not looked at: `?memberId=`, `?familyId=` and the like change nothing (PINNED).
- No role reaches further: the clan admin sees the Family that they belong to, as anybody.
- `/api/carodex/family/{id}`, `/api/members/{id}/carodex` and `/api/families/{id}/carodex` do not exist: `not_found`, also for the clan admin.
- «Familia» says who has a Species and nothing more: no name, id, stage, state, count or instant of a Carogotchi. It counts **one that rests too** (D-E05-61), without saying that it rests. An egg says nothing to anybody, not even that it is there.
- A retired Member is in no answer, and is there again once reactivated, with the same `discoveredAt` of before for themselves (E05-REQ-74).

### What each field is

| Field              | Rule                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `total`            | The Species of the content that are not retired: 8                                                                        |
| `discovered`       | Those with a Carogotchi of the Member that has `hatched_at`, in the order of the content                                  |
| `discoveredAt`     | The lowest `hatched_at` of that Species. Retiring, resting and coming home do not move it                                 |
| `owned`            | How many of that Species have hatched, at home or resting. An egg does not count                                          |
| `species`          | Those that some active Member of the Family has discovered, in the order of the content. One that nobody has is not there |
| `members`          | Once each, by `display_name_key` and `id`, the one who asks included                                                      |
| `streak.current`   | `effectiveStreak` on the Clan day of `now`: 0 without a row or with a `last_day` before yesterday                         |
| `streak.nextEggAt` | `nextEggAt(current, best)` with that `current`: the table of [CONTRACTS-5.2.md](./CONTRACTS-5.2.md)                       |

A **retired** Species is in neither `total`, `discovered` nor `species`, whoever has it. One that the content does not know is left out in the same way, and is not a fault here (PINNED).

The queries are those of the design, in the public queries of `care`, with every aggregate explicit. `collection/carodex.ts` puts them in the order of the content. It imports `care/queries.ts` and nothing else of `care`, and nothing of `care` imports it: that is how the rule of 5.2 («`collection` does not import `care`») and AD-74 hold together, without a circle of files (PINNED).

## `newSpecies`

`POST /api/carogotchis/{id}/hatch` always answers `newSpecies`: `true` if, when it was read, no **other** Carogotchi of that Species had hatched for its owner, at home or resting. It is only in `hatch`.

| Case                                                            | `newSpecies`                        |
| --------------------------------------------------------------- | ----------------------------------- |
| The first of its Species; another egg of it waits or is at home | `true`                              |
| Another one has hatched, also if it rests                       | `false`                             |
| Another Member has it, of the same Family too                   | `true`                              |
| Two of the same Species, one after the other                    | `true` and `false`                  |
| Two of the same Species at the same time                        | Both hatch, and both may say `true` |
| The same `commandId` again, also after another has hatched      | The answer saved                    |

The batch of `hatch` does not change: the same guards, statements and facts. A receipt older than this story has no `newSpecies`, and the web takes that as `false`.

## Metrics

`GET /api/admin/metrics` gains `okr4: { friendshipEggsHatched }` in a closed week; without one, the answer does not change. OKR-1 and OKR-2 do not change.

- **`friendshipEggsHatched`**: the facts `carogotchi.hatched` with `origin` `friendship` whose `clan_day` is not after the Sunday of the week asked for, or that of week 8 if it is earlier. There is no lower limit: week 5 has those of weeks 1 to 5. Of everybody, retired or not. Weeks 9 and later say the same as week 8.
- Nothing gives such an egg until E07: tests seed the facts with `seedFact({ type: 'carogotchi.hatched', origin: 'friendship', at })`, or hatch a seeded egg of a Species of friendship.
- It is one query more for each week, the same for any week, and it needs a `LIMIT`: `metrics/access.test.ts` asks for one in every read of `activity`.

**Sickness and rest** (E05-REQ-58, D-E05-25). `okr2LongSick`, with `restedAt` as it is when the figures are read:

| The Carogotchi                                                    | `carogotchis` | Its sickness                                                               |
| ----------------------------------------------------------------- | ------------- | -------------------------------------------------------------------------- |
| Rests, with `restedAt` at the first instant of the week or before | Not counted   | Not counted                                                                |
| Rests since later in the week, or since after it                  | Counted       | One that is open ends at `restedAt`, if that is before the end of the week |
| Is at home, whatever it rested before                             | Counted       | As in E02: the rests that are over are not taken off                       |

So **a closed week can change** when somebody comes home, unlike what 2.6 said (D-E05-63). Retiring and reactivating a Member changes none: the reactivation moves the saved `rested_at` and not the facts, so `restedSince` takes that back first, with every retirement of the Member, those of after the week included (ruling 11). In the table `restedAt` is that instant.

## Seeds and time

**API.** `seedCarogotchi` and those built on it take `species_id`, `hatched_at` and, in `seedResting`, `restedAt`. `seedStreak` and `forgetStreak` are those of 5.2, and every seeded Carogotchi still leaves a streak of 1 on the day of `TEST_NOW`: a test of «0 days» calls `forgetStreak`. Read the Species from the content: no test names one.

**Browser.** `givePets` takes `speciesId`; `giveStreak`, `giveEggs` and `retireProfile` are those of `e2e/support/database.ts`. `e2e/support/carodex.ts` has the Family «Olivo Veintitrés» with the code `2323CARD23`, «Noa 23» and «Gil 23» with the PIN `4071`, and `setWaitingSpecies`, `warmUp` and `hatchedOf`. No test chooses the seed or moves the clock of the server.

## Web

### The tab

- The bar has three tabs, in this order: «Casa», «Mochila» and «Carodex» (`tab-carodex`), all the same width. «Carodex» never has the gift mark.
- The Carodex is a screen with the bar: «Yo», the title «Carodex» (`h1`, and the name of `main`), the segments and the panel. It has no red frame.
- **It always opens in «Mío»**, also from «Yo», after writing the PIN again and with forward (D-E05-59). `carodex` is among the screens to which a person returns when their session ended.
- **Back goes to Casa** from Mochila and from the Carodex, whichever tab came before: going from one to the other takes its place in the history (D-E05-59). Changing segment is not a step.

### What is read, and when

- On opening, `GET /api/carodex`; on showing «Familia», each time, `GET /api/carodex/family`. When the person comes back to the app, that of the segment on the screen, with `X-Refresh: auto`.
- What was read is kept in memory, by Member, and is shown at once while it is read again. An answer with a lower `serverNow` is dropped.
- With another `memberId`, or `forbidden`, the web starts again; `unauthenticated` asks for the PIN. As in Mochila.
- **The first time**: boxes with the shape of the counter and of the cards, and «Un momento…» for the screen reader only. After 10 s, `retry`. If it fails, `actionFailed` and `retry`, without a counter or cards. Each segment has its own. With something to show, a failure says nothing.
- Without a connection the band is shown, and tabs, segments, cards and sheet work with what there is.

### The segments

`tablist` named «Carodex», with two `tab`, `mine` and `ofFamily`, and a `tabpanel` named by its tab. One stop for the Tab key. The left and right arrows move the focus and change the segment at once, and go round; Home and End go to the first and the last (PINNED). Half the width each, 48 px high at least. Each segment keeps its own scroll, and both stay in view while the cards scroll, except in a window lower than 560 px (ruling 3).

### What is in «Mío»

1. `discovered(n, total)`, centred, with `number`: «3 de 8».
2. `daysInARow(current)`, and under it `nextEggAt(nextEggAt)` with `BADGE_EGG` ×1 before it. Two lines of text in `ink`. The figures are in bold Atkinson Hyperlegible. Nothing is red, nothing counts down, and with 0 it says «Días seguidos: 0» and no more.
3. The cards: a list of `total`, in the order of the content.

### What is in «Familia»

1. `discovered(n, total)`, with the number of `species`. No streak.
2. With none, `nobodyBorn` under it.
3. The same cards. One that somebody has looks as discovered, though the Member does not have it.

### A card

The whole card is one button, 176 px high at least, in an item of the list.

|                          | Discovered                                                                                                                        | To be discovered                                                                 |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Drawing                  | The baby ×3, the first frame of `idle`, still                                                                                     | The silhouette of the baby ×3                                                    |
| In the place of the name | Its name                                                                                                                          | `unknownSpecies`, «?»                                                            |
| Rarity                   | Its signs and its word                                                                                                            | The same                                                                         |
| Under it                 | In «Familia», the avatars at 24 px of the first 4 who have it, in their order and in one line, and «+N» for the others (ruling 1) | In one of friendship, `bornOfFriendship`                                         |
| Name of the button       | `discoveredCard`                                                                                                                  | `undiscoveredCard`                                                               |
| Description              | In «Familia», `whoHasIt` (D-E05-57), or `howManyHaveIt` with more than 4 (ruling 1)                                               | In one of friendship, `bornOfFriendship`                                         |
| Touching it              | Opens its sheet                                                                                                                   | «Mío»: `notDiscovered`. «Familia»: `nobodyHasIt`. A message of 3 s, and no sheet |

- **Rarity**: 1 star `common`, 2 `rare`, 3 `very_rare`, one drawing of two hearts for friendship, at ×1, and the word of `rarities`, under them if it does not fit beside them. The drawings are hidden from a screen reader.
- The name of the Species that is to be discovered is nowhere: neither seen, nor in a name, nor in a description. Its `data-species` may be there (PINNED).
- One that cannot be painted uses the sheet `unknown`, with its name, its rarity and its button as always. A silhouette without a sheet is `unknown` too.
- **For the tests** (PINNED): the drawing is the `pet-sprite` of 3.2, with `data-species`, `data-stage="baby"` and `data-animation="idle"`, and a silhouette is told by its class `sheet-{species}-baby-silhouette`. The signs are in one element with `data-rarity` (`common`, `rare`, `very_rare` or `friendship`) and an `svg` for each drawing. An avatar is `.avatar`.

### The sheet of a Species

A `sheet` named with the Species. «Cerrar»; the egg, the baby and the adult in a row, still and on `cream`, each an image named `egg`, `baby` or `adult` with that word under it; the rarity; and one line:

|                             | «Mío»            | «Familia»                                                 |
| --------------------------- | ---------------- | --------------------------------------------------------- |
| The Member has it           | `youHave(owned)` | The same. Without an `owned` read yet, no line (D-E05-60) |
| The Member does not have it | –                | `notDiscovered`                                           |

«Familia» says whether the Member has it, by whether they are among its `members`; how many is only said by «Mío». Then, in «Familia», the heading `membersWithIt` and a list named by it, with the avatar and the name of each one. There is no button but «Cerrar». Back and Esc close it, and the focus goes back to its card.

### «¡Nueva especie!»

After «Listo» and the animation of the birth (with less motion, after its still image, as today), if the answer has `newSpecies: true`. The whole window, without the bar. `main` is named `newSpecies`, its title. From top to bottom:

1. The title.
2. `pet-screen` by day with the baby in `idle`; with less motion, its first frame. The drawing is named as in Casa: `babyAlt(name)`. It takes no touch.
3. The name of the Species, and its rarity as on a card.
4. The main button, `seeInCarodex`; and `okay`, «¡Vale!».

| Touch             | What happens                                                                                       |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| `seeInCarodex`    | The Carodex, in «Mío», with the card of that Species in view and with the focus. Back goes to Casa |
| `okay`, back, Esc | Casa, with the one just born on the screen as today                                                |

- It opens once: neither a reload nor forward brings it back, and it does not close by itself. There is no «Atrás» on the screen.
- **As the prize of 5.2** (D-E05-58): its buttons take no touch in its first 400 ms and look as always, and when it closes the bar takes none for 400 ms, nor do the cards and the segments of the Carodex (ruling 6).
- «¡Hola, {nombre}!» and then the items won are said on the screen that it goes to, the Carodex included, 3 s each. With no item behind it, the greeting stays in Casa, as in E04, and goes from the Carodex after its 3 s (ruling 4). The mark of Mochila turns on with the answer, as in E04.
- With a Species that is retired, or that this web does not know, there is no such screen: straight to Casa (D-E05-62). The same without `newSpecies`.
- The card takes the focus as soon as the cards are drawn: if nothing had been read, after the read. If the person has moved the focus by then, it stays where they put it (PINNED).
- It needs nothing of the server, so it works without a connection.

### Focus

The order is «Yo», segments, cards and bar. The Carodex opens with the focus on `main`, as Mochila; the sheet, on «Cerrar»; «¡Nueva especie!», on `seeInCarodex`. A read that comes in moves no focus and no scroll. When Casa opens after «¡Vale!», back or Esc, the focus is on the pet; so it is after the prize of 5.2 (ruling 5).

### Layout

- **At 360×740 and at 320×480**, two columns with 8 px between them, and no scroll sideways: at 320 a column is exactly `9rem`. If it were less, one column.
- **At 1280×800** it has the width of the other screens, centred, in two columns.
- No name or word is cut. The last row can be scrolled to whole over the bar. Everything that is touched is 48 px at least.
- **The three drawings of the sheet** are ×3 at 360 and 1280, and ×2 at 320, always in one row.
- «¡Nueva especie!» fits whole at 360×740. At 320×480 it may scroll down, and opens with its title in view.
- **Forced colours**: the segment that is chosen, the cards and the buttons can be told apart.

### Texts

All of them are in `LABELS`, «Story 5.3», each with its section of `EXPERIENCE.md`.

| Label                                | Text                                                                              |
| ------------------------------------ | --------------------------------------------------------------------------------- |
| `carodex`, `mine`, `ofFamily`        | Carodex, Mío, Familia                                                             |
| `discovered(3, 8)`                   | 3 de 8                                                                            |
| `daysInARow(2)`, `nextEggAt(3)`      | Días seguidos: 2, Huevo nuevo a los 3                                             |
| `rarities`                           | Común, Rara, Muy rara, De amistad                                                 |
| `discoveredCard`, `undiscoveredCard` | «Musguín, común, descubierta», «Por descubrir, rara», «Por descubrir, de amistad» |
| `bornOfFriendship`                   | Nace de una amistad                                                               |
| `whoHasIt`                           | «La tiene Leo», «La tienen Leo y Marta», «La tienen Leo, Marta y Sara»            |
| `howManyHaveIt`, `moreAvatars(1)`    | «La tienen 5: Ana, Eva, Gil, Ian y Lia», +1                                       |
| `notDiscovered`, `nobodyHasIt`       | Aún no la has descubierto, Aún no la tiene nadie                                  |
| `nobodyBorn`                         | Aún no ha nacido ninguno                                                          |
| `egg`, `baby`, `adult`               | Huevo, Cría, Adulto                                                               |
| `youHave(2)`, `membersWithIt`        | Tienes 2, Quién la tiene                                                          |
| `newSpecies`, `seeInCarodex`, `okay` | ¡Nueva especie!, Ver en el Carodex, ¡Vale!                                        |

`close`, `retry` and `actionFailed` are those of before.

## Tests to write

### API, `apps/api/test/collection/` unless it says otherwise

| File                                | What it has                                                                                                                                                                                                                                                                                                                  | E05-REQ        |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `carodex.test.ts`                   | Who asks, for each role; `discovered`, its order, `discoveredAt` and `owned` with two hatched, one resting and an egg; the streak: without a row, today, yesterday, broken, and each `nextEggAt`; that it writes nothing                                                                                                     | 55, 57, 59, 61 |
| `family-carodex.test.ts`            | Who asks; only the active of their own Family, with another Family full of Species; order of Species and of names; one with several of a Species, once; one resting; an egg; retired and back; a query with the id of another Family; the routes that do not exist; the exact keys, so that nothing of a Carogotchi goes out | 57, 60, 61, 74 |
| `new-species.test.ts`               | The table of `newSpecies`; the batch as before; the `origin` of the fact with a Species of friendship and with a normal one                                                                                                                                                                                                  | 56, 62         |
| `retired-species.test.ts`           | A retired Species in neither answer nor in `total`, with the content replaced                                                                                                                                                                                                                                                | 59, 60         |
| `metrics/friendship-eggs.test.ts`   | Weeks 1, 5, 8 and 9; the Sunday of week 8 and the Monday after; normal ones; of somebody retired; without a closed week                                                                                                                                                                                                      | 63             |
| `metrics/rest-and-sickness.test.ts` | The table of «Sickness and rest», at both ends of the week, with the alarm                                                                                                                                                                                                                                                   | 58             |

### Browser, `e2e/specs/carodex.spec.ts`

| Test                                                                                                                                                                                                                                                                                         | Tag        | E05-REQ      |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------ |
| **«una racha concede un Huevo, eclosiona y su Especie aparece en el Carodex y en la vista de Familia»**: `giveStreak` of 2, a care, the prize, `setWaitingSpecies`, `seeEgg`, `warmUp`, «¡Va a nacer!», «Listo», «¡Nueva especie!», `seeInCarodex`, the counter, and the avatar in «Familia» | `@ci`      | 76, 71, 64   |
| At 360×740, 320×480 and 1280×800: the cards, the bar, the sheet and «¡Nueva especie!»                                                                                                                                                                                                        | `@desktop` | 64, 69, 71   |
| The whole journey with the keyboard: arrows, one stop for the segments, cards, sheet and its focus, Esc                                                                                                                                                                                      | `@desktop` | 72           |
| Forced colours                                                                                                                                                                                                                                                                               | `@desktop` | 72           |
| «Mío» with 1 of 8: the 8 cards in order, counter, streak, silhouettes, signs and words, names and descriptions                                                                                                                                                                               | –          | 64 to 67, 72 |
| A new Member: «0 de 8», «Días seguidos: 0», «Huevo nuevo a los 3». A broken streak says the same, without red                                                                                                                                                                                | –          | 65           |
| «Familia»: avatars in order, its counter, one that only another has, nobody, a retired Member                                                                                                                                                                                                | –          | 68, 74       |
| The sheet in both segments, with and without having it, and before «Mío» has been read                                                                                                                                                                                                       | –          | 69           |
| Touching one to be discovered, in both                                                                                                                                                                                                                                                       | –          | 70           |
| «¡Vale!», back, Esc, reload and forward; second hatching of a Species: no screen; an answer without `newSpecies`                                                                                                                                                                             | –          | 71           |
| What is said after it, in Casa and in the Carodex; quick second touches                                                                                                                                                                                                                      | –          | 71           |
| A sheet of sprites that fails: `unknown`                                                                                                                                                                                                                                                     | –          | 73           |
| First read slow, failed and `retry`, in each segment; with something to show; offline; another profile                                                                                                                                                                                       | –          | 64           |
| Back to Casa from the Carodex after Mochila; the scroll of each segment; the session that ends                                                                                                                                                                                               | –          | 64           |

One `@ci` and no other: `pnpm e2e:ci` goes from 65 to **66**.

## What changes of earlier stories

It was checked on 2026-12-29 with a whole implementation of the API, since thrown away. With the changes marked «Done» in place, of its 5370 tests only four gave something else: `care/queries.unit.test.ts`, now done too, `metrics.unit.test.ts` and the two of the test track that are not of the browser. The list of browser specs came from reading them; it was corrected when the tracks met.

| Test                                                                                                                                                                | Who   | Why                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `metrics/{access,figures,query}.test.ts`, `metrics.unit.test.ts` of the contracts, `e2e/support/metrics.ts`                                                         | Done  | `okr4` in exact answers                                                                                                                                                                           |
| `metrics/care-query.test.ts`, `care/queries.unit.test.ts`                                                                                                           | Done  | `restedAt`                                                                                                                                                                                        |
| `node/art/contact-sheet.test.ts`                                                                                                                                    | Done  | The four signs, at the end of the line of the items                                                                                                                                               |
| `families/unimplemented-routes.test.ts`                                                                                                                             | Tests | `PENDING` is empty again                                                                                                                                                                          |
| `items/milestones.test.ts`, «hatch»                                                                                                                                 | Tests | Its exact keys gain `newSpecies`                                                                                                                                                                  |
| `features/metrics/metrics.unit.test.ts`                                                                                                                             | API   | One query more: 5 and not 4                                                                                                                                                                       |
| `expectBar` of `e2e/support/backpack.ts`                                                                                                                            | Tests | Three tabs                                                                                                                                                                                        |
| Whatever hatches through the screen, in `adoption`, `backpack`, `growth-names`, `scene` and `scene-states`. `collection.spec.ts` hatches nothing and did not change | Tests | «¡Nueva especie!» comes between the birth and Casa. A test that is about something else closes it with «¡Vale!», in one shared step. Those that time the birth in Casa answer `newSpecies: false` |
| `care.spec.ts`, the screen that offers an adoption                                                                                                                  | Tests | It goes through the bar, which has one tab more                                                                                                                                                   |
| `backpack.spec.ts`, the width of the tabs                                                                                                                           | Tests | Each is a third of the bar, and not a half                                                                                                                                                        |
| `eggs.spec.ts`, what closes the prize                                                                                                                               | Tests | The focus goes to the pet (ruling 5)                                                                                                                                                              |

One that breaks and is not here is a fault of the track that broke it.

## Ruled when the tracks met

The orchestrator ruled on what the tracks had left open or had read in two ways. Code and tests agree with it.

1. A card of «Familia» draws 4 avatars at most, in one line, and «+N» for the others. The whole list is in the sheet of the Species. «+N» is hidden from a screen reader: the name of the card stays that of `EXPERIENCE.md`, and its description says how many before who, «La tienen 5: Ana, Eva, Gil, Ian y Lia». With 4 or fewer, that of D-E05-57 (D-E05-64). Acordado por el responsable de producto el 2026-12-29.
2. With large text the word of a tab grows only as far as three tabs fit in 320 px without a scroll sideways. The tests of 200 % of earlier stories still hold; nothing new is asked for at that size (D-E05-68). Decidido por el orquestador; pendiente de revisión del responsable de producto.
3. The segments stay in view at the top while the cards scroll. Not in a window lower than 560 px: at 320×480 they would leave 348 px between them and the bar, and two rows of cards need 360, so there they go with the cards, as before (D-E05-65). Decidido por el orquestador; pendiente de revisión del responsable de producto.
4. «¡Hola, {nombre}!» with no item behind it stays in Casa until the next action, as in E04 (D-E04-14: «un mensaje sin nada detrás se comporta como hasta ahora»), and goes from the Carodex after 3 s. `EXPERIENCE.md` gives it no time in Casa, so nothing there disagrees. With items behind it, 3 s each in both (D-E05-67). Decidido por el orquestador; pendiente de revisión del responsable de producto.
5. When Casa opens after «¡Vale!», back or Esc the focus goes to the pet, as `EXPERIENCE.md` says in «E05 – foco». That sentence covers «¡Huevo nuevo!» too, so the prize of 5.2 does the same: after «Luego», back, Esc and a claim that is refused. After «Ver huevo» there is an egg, which is not a control: the screen keeps it. After «Mis Carogotchis», the sheet has it. Back in Mochila, its screen. The focus does not scroll Casa.
6. After «Ver en el Carodex» its cards and segments take no touch for 400 ms either. The keyboard is not held (D-E05-66). Decidido por el orquestador; pendiente de revisión del responsable de producto.
7. For a retired Species the API answers `newSpecies: true` and the web shows no «¡Nueva especie!» (D-E05-62). Both halves are tested: the API with the content replaced, and the page with that Species retired in what it is served and the real answer of the API. No published Species is retired, so there is no such journey without replacing the content.
8. Both routes are `forbidden` with a temporary PIN, whatever the role. The test track had written it (`REFUSED` in `support/carodex.ts`). What was added is that the same session reads both once it has chosen its PIN.
9. The map below and the list of earlier tests above are complete.
10. After «Ver en el Carodex» the card that takes the focus shows its outline also after a touch, when `:focus-visible` would not, and until the focus moves (`data-arrived`). It is the same outline as with the keyboard, and no other card changes (D-E05-72). Decidido por el orquestador; pendiente de revisión del responsable de producto.
11. `okr2LongSick` counts the sickness of one that rests up to the instant at which it went, also once its owner has been retired and has come back. Before, an hour of sickness became long and closed weeks changed. That a rest which is over is not taken off stays as it was (D-E05-25): who rested sick for 10 days and is healed an hour after coming home counts as long.

## Requirement → where it is tested

In `apps/api/test/collection/` unless it says otherwise. «Browser» is `e2e/specs/carodex.spec.ts`.

| E05-REQ | Where                                                                                                                                                                |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 55      | `carodex.test.ts`; Browser, «an egg, at home or waiting, discovers nothing»                                                                                          |
| 56      | `new-species.test.ts`, `retired-species.test.ts`; Browser, «the second one of a Species goes straight to Casa»                                                       |
| 57      | `carodex.test.ts`, `family-carodex.test.ts` (the index and the columns)                                                                                              |
| 58      | `metrics/rest-and-sickness.test.ts`, `figures.unit.test.ts` of `features/metrics`                                                                                    |
| 59      | `carodex.test.ts`, `retired-species.test.ts`, `carodex.unit.test.ts` and `streaks.unit.test.ts` of `features/collection`; Browser, «the Carodex of another Member»   |
| 60      | `family-carodex.test.ts`, `retired-species.test.ts`; Browser, «Familia» and «nothing of another Family is asked for or shown»                                        |
| 61      | `carodex.test.ts`, `family-carodex.test.ts`, `entry/all-routes.test.ts`, `policy.unit.test.ts` of `http`; Browser, «nothing of another Family is asked for or shown» |
| 62      | `new-species.test.ts`                                                                                                                                                |
| 63      | `metrics/friendship-eggs.test.ts`                                                                                                                                    |
| 64      | Browser: `@ci`, «Mío», «reading», «moving», layout                                                                                                                   |
| 65      | Browser, «Mío»: with 1 of 8, the egg before its line, «Días seguidos: 0»                                                                                             |
| 66      | `node/art/rarity-icons.test.ts`, `node/art/contact-sheet.test.ts`; Browser, «the stars and the hearts…»                                                              |
| 67      | Browser, «Mío»: with 1 of 8, an egg discovers nothing                                                                                                                |
| 68      | Browser, «Familia»: who has each one, with two, four avatars and «+N», nobody                                                                                        |
| 69      | Browser, «the sheet of a Species», and its layout                                                                                                                    |
| 70      | Browser, «touching one that is to be discovered»                                                                                                                     |
| 71      | Browser: `@ci`, «¡Nueva especie!», «what is said after it», «touches that come twice», «touches on the Carodex as it opens», layout                                  |
| 72      | Browser: «keyboard and colours», layout, and the names in «Mío» and «Familia»                                                                                        |
| 73      | Browser, «sheets of sprites that fail»                                                                                                                               |
| 74      | `family-carodex.test.ts`; Browser, «a Member who is retired goes»                                                                                                    |
| 75      | The files of the API above                                                                                                                                           |
| 76      | Browser, `@ci`                                                                                                                                                       |

The focus on the pet after the prize (ruling 5): `e2e/specs/eggs.spec.ts`. The word of a tab with large text (ruling 2): `e2e/specs/backpack.spec.ts`, at 320 px with text at 200 %.

## Not testable here

- That the star and the hearts are original and are understood: a person, on the contact sheet, before the first push (D-E05-42).
- What a real screen reader says of the segments, of a card with its description and of «¡Nueva especie!» as it opens.
- Two hatchings at the same instant on a deployed D1.
