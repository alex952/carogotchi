# Contracts for the three tracks – story 8.1

What the tracks of story 8.1 share: «El Muro cuenta lo que pasa en la Familia y en el Clan», E08-REQ-01 to 29. The design is `arch-epic-vida-del-clan.md` (AD-110 to AD-112 and AD-115 to AD-117), the shapes are in its `contract.yaml`, the texts in `EXPERIENCE.md` and the anatomy in `DESIGN.md`. The decisions D-E08-01 to D-E08-20 of the epic and of its design hold here. The contracts of earlier stories, up to [CONTRACTS-7.2.md](./CONTRACTS-7.2.md) with its rulings, still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` beyond what this file names.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree. The product owner has yet to review it.
- The rules go on from those of 7.2, **R260** to **R326**, so that a number names one rule in the whole project. The fix pass added **R378**, **R380**, **R382** and **R383**, at the end.
- An **entry** is one line of the Muro. The **actor** of an entry is who did it, and the **owner**, that of its Carogotchi. **Who reads** is the Member of the session.
- The invented names of the examples: Noa, Gil and Iris are Members, Brisa and Musgo, Carogotchis.

Of other stories and not of this one: «Mientras no estabas» and «Responder» (8.2), and the segment «Ranking» (8.3), which is not painted, not even disabled. Text at 200 % is not a requirement (D-E05-47).

## The rulings

By the orchestrator, on 2026-12-31. Each one: Aprobado por el responsable de producto el 2026-12-31. Their whole text is in the design, «Decisiones al empezar a construir».

| Decision | What it says                                                                                       | Rules        |
| -------- | -------------------------------------------------------------------------------------------------- | ------------ |
| D-E08-16 | «ha enfermado» is there only while that Carogotchi is still sick. There is no history of sickness  | R272 to R277 |
| D-E08-17 | «Ver más» goes back 30 Clan days at most                                                           | R269         |
| D-E08-18 | The whole Clan sees that somebody has an egg that waits, drawn as an egg. Nothing says its Species | R267, R299   |
| D-E08-19 | The whole Clan sees which Emote was sent                                                           | R267, R297   |
| D-E08-20 | A date that gives eggs leaves three entries. Their order is always the same                        | R270         |

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track         | Files                                                                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API**       | `packages/contracts/src/**` and `apps/api/src/**`, each with its `*.unit.test.ts`                                                                     |
| **Web + art** | `apps/web/**`, with its five new icons, and `docs/art/hoja-de-contacto.png`                                                                           |
| **Tests**     | `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                                  |
| **Nobody**    | `apps/api/migrations/**`, `apps/api/vitest.config.ts`, every `package.json`, `pnpm-lock.yaml` and what the next table calls complete: it is escalated |

**The test track runs no browser test** (`docs/process/epic-loop.md`): its spec files pass the type check and `playwright test --list`, and run for the first time when the tracks meet.

## What this commit has

| Complete: it only changes by escalation                                                                             | Without logic                                                                                         |
| ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `0014_activity_wall_indexes.sql`: two indexes                                                                       | `GET /api/wall`: it checks the query and the session, and then answers `internal`. It is in `PENDING` |
| `packages/contracts/src/wall.ts`: the query, the answer, `wallPayloadSchemas`, `WALL_PAGE`, `WALL_DAYS`, `dayLabel` | `readWall` (`features/wall/wall.ts`)                                                                  |
| The action `wall.read` and its rows in `policy.unit.test.ts`                                                        | `listWallFacts`, `listSickFacts` and `findWallInstant` (`features/activity/wall-facts.ts`)            |
| The folder `wall` in `vitest.config.ts`                                                                             | `readWallCarogotchis` (`features/care/queries.ts`) and `describeMembers` (`features/clan/roster.ts`)  |
| The seeds of «Seeds and time», `exampleQuery` and the `LABELS` of story 8.1                                         | The screen, the fifth tab and the icons: nothing of the web is here                                   |

There is no new table, so the lists of tables that the tests empty do not change. **Nothing is left red.**

`activity` imports no other module of `features`, and none imports `wall` (D-E08-10).

It was checked on 2026-12-31 with a whole implementation of the API, since thrown away: the types, the scopes, the pages, the cursors, the table of sickness and the number of queries are what came out of it.

## Who may read it

- **R260.** `GET /api/wall?scope=family|clan&cursor=…`, action `wall.read`. It has no `{id}`, and no id of a Family is taken: a key too many is `validation_failed`.

| Who asks                                                      | `scope=family`                | `scope=clan`                                               |
| ------------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------- |
| No session, only a pass, or a retired Member                  | 401 `unauthenticated`         | The same                                                   |
| A session with a temporary PIN                                | 403 `forbidden`               | The same                                                   |
| A Member, a family admin or the clan admin, recent PIN or not | 200, that of **their** Family | 200, the same for everybody but `visitable` and `memberId` |

- **R261. No role adds anything**: an administrator sees what any Member sees.
- **R262. The query goes first**, before the session, as in every route. These are 422 `validation_failed`, with `details.fields`:

| Query                                                           | `fields`     |
| --------------------------------------------------------------- | ------------ |
| Without `scope`, with another one, with it twice                | `["scope"]`  |
| `cursor` empty, of more than 100 characters or twice            | `["cursor"]` |
| Any other key, `familyId` for example                           | That key     |
| With a session: a `cursor` that the server has not given (R378) | `["cursor"]` |

- **R263. It never writes**: neither a row of the game nor the transitions that it works out. Only the session is renewed, as in any `GET`, and not even that with `X-Refresh: auto`.

## What an entry is

- **R264. The answer**: `{ serverNow, memberId, today, entries, nextCursor }`. `memberId` is who reads. `today` is the Clan day of `serverNow`.
- **R265. An entry**: `{ id, type, clanDay, actor, carogotchi, other, owner, detail, visitable }`, always with the nine keys. A person is `{ id, displayName, avatarId }` and a Carogotchi, `{ id, name, speciesId, stage }`, and nothing more.
- **R266. No time goes out** (D-E08-03): no `occurredAt`, `recordedAt` nor `seq`, at any depth. The only one that is left is inside the id of a sickness, which is accepted.
- **R267. The nine types**, and no other. `carogotchi` is always of the owner.

| `type`                   | `actor`                                        | `carogotchi`                               | `other`                  | `owner`            | `detail`                        |
| ------------------------ | ---------------------------------------------- | ------------------------------------------ | ------------------------ | ------------------ | ------------------------------- |
| `visit.made`             | Who visits                                     | The visited one                            | Null                     | Its owner          | `{}`                            |
| `interaction.help`       | Who helps                                      | The helped one                             | Null                     | Its owner          | `{ kind }`                      |
| `interaction.gift`       | Who gives                                      | The one that it was given to               | Null                     | Its owner          | `{}`, and not which item (R319) |
| `interaction.emote`      | Who sends it                                   | The one that it was sent to                | Null                     | Its owner          | `{ emoteId }`                   |
| `interaction.date`       | Who had it                                     | The **visited** one                        | That of who had the date | Of the visited one | `{ level }`, and not `points`   |
| `carogotchi.hatched`     | The owner                                      | The one that was born                      | Null                     | The owner          | `{ origin }`                    |
| `carogotchi.evolved`     | The owner                                      | The one that grew                          | Null                     | The owner          | `{}`                            |
| `egg.granted`            | The owner; **null** with `origin` `friendship` | That of its fact: only an adoption has one | Null                     | Who gets it        | `{ origin, speciesId }`         |
| `carogotchi.became_sick` | Null                                           | The sick one                               | Null                     | The owner          | `{}`                            |

`origin` comes from its column, `normal` or `friendship`, and the rest of `detail` from the payload. In an egg of friendship `carogotchi` and `other` are null although its payload has two ids, and nothing says whose friend it is.

- **R268. What is never there**: `care.performed`, `carogotchi.adopted`, `carogotchi.became_sad`, `carogotchi.recovered`, `friendship.level_up`, `item.granted`, `item.used`, and any type that a later story adds. A fact whose payload cannot be read is an entry all the same, without what the payload would have said: `detail` `{}`, or `{ origin }` if its column has one. Never `internal`.

## Which ones, and in what order

- **R269. 30 Clan days** (D-E08-17): `today` and the 29 before it. An entry whose `clanDay` is older is on no page, a sickness included (PINNED). With `today` `2027-01-30` the oldest day is `2027-01-01`. When only older ones are left, `nextCursor` is null.
- **R270. The order**: by the instant of the fact, from the newest, and with the same instant, by `id` from the highest, compared character by character as `<` does and never by language. Pages of 20. The facts of one command have the same instant, so a date with a milestone leaves three entries whose order their ids decide: it is any of the six, and **the same in every read**, in both segments and across two pages (D-E08-20). `seq` never decides.
- **R271. The cursor** is the `id` of the last entry of a page and the signature of the server (R378), and `nextCursor` is null when nothing is left after it. The next page starts right after its place, whether or not that entry is still there. Reworded in the fix pass: it was the bare `id`, and that of any sickness or fact was taken.

| `cursor`                                                                                            | What it is                                                                                              |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| One given for a sickness                                                                            | The place `(ms, id)` of its `id`: also if it has been healed since, or its Carogotchi is not seen now   |
| One given for a fact                                                                                | Its place, which is read from what is stored: also in the other segment or if it is older than R269 now |
| Anything else: `abc`, any `id` without its signature, a cursor with another `id` or another instant | `validation_failed`, `["cursor"]`                                                                       |

With 41 entries, two of them with the same instant at the cut: 20, 20 and 1, each once. With exactly 20, one page and `nextCursor` null. One that is stored later with an instant before the cursor is on the next page; one after it, in the next read of the first.

- **R272. «ha enfermado», only while it is** (D-E08-16). There is one entry for each Carogotchi that is `sick` at `serverNow` and that the Clan sees: at home, of an active Member, of a Species that the content knows. None for one that is not, whatever is stored about it.
- **R273. When it fell sick**: that of the change that time has made and nobody has saved yet or, if it is already saved, that of its **latest** `carogotchi.became_sick`. An earlier sickness of the same one is never there. Its `id` is that of `transitionId` in both cases, so it is the same before and after a command saves it, with the same `clanDay` and the same place.
- **R274. As soon as it is healed** by a help, a gift or its owner, the next read has no entry of its sickness, on any page. The help or the gift that healed it is there, as any other.
- **R275.** One that is `sick` in its row, without a pending change nor a stored one, has no entry: only a seed can leave it so.
- **R276. One that goes to rest, or whose owner is retired**, takes its sickness out of the Muro (PINNED). The rest of its entries stay (R280).
- **R277.** It takes its place among the others by its instant before the page is cut: it can be on the second one.

| Moment, for a baby with its four stats at 7200 at `L` and nobody near it | In the Muro                            |
| ------------------------------------------------------------------------ | -------------------------------------- |
| `L` + 3359 min                                                           | Nothing                                |
| `L` + 3360 min                                                           | One, of that minute                    |
| `L` + 4320 min                                                           | The same `id`, `clanDay` and place     |
| Its owner cares for it and it is still sick                              | The same one, once                     |
| It is healed                                                             | None. Nor for its next read by anybody |
| It falls sick again, days later                                          | One, with the new minute and `id`      |

- **R278. `scope=family`**: those whose actor **or** owner was of the Family of who reads. An `egg.granted` only by its owner (D-E08-13): the egg of a friend from another Family is not there. A sickness, by its owner. One with both of that Family is there once.
- **R279. `scope=clan`**: those of every Family, without a filter. Each entry of `family` is also in `clan`, equal in every key.

| What Noa, of «Olivo Uno», did or got        | «Familia» of Noa | «Familia» of Iris, of «Olivo Dos» | «Clan» |
| ------------------------------------------- | ---------------- | --------------------------------- | ------ |
| Noa helps Brisa, of Iris                    | Yes              | Yes                               | Yes    |
| Noa helps Musgo, of Gil, of her same Family | Yes, once        | No                                | Yes    |
| Their date gives an egg to each of the two  | That of Noa      | That of Iris                      | Both   |
| Brisa is sick                               | No               | Yes                               | Yes    |
| An egg of Noa hatches                       | Yes              | No                                | Yes    |

- **R280. Names are of now** (E08-REQ-12): `displayName`, `avatarId`, `name`, `speciesId` and `stage` are read with each answer. Renaming changes every entry of that one; the Family of a fact is the one that it was saved with. **A retired Member** keeps their entries, as actor and as owner, with their name and avatar. One that rests keeps its entries too.
- **R281. `visitable`**: true only if there is a `carogotchi`, it is not of who reads and `GET /api/carogotchis/{id}` would show it to them. So it is false for one's own, one that rests, one of a retired Member, one of an unknown Species, and in every egg that has no Carogotchi. It never says why. It is of now, and it is the only key of an entry that depends on who reads.
- **R282. A Species that the content does not know**: its entries stay, with its `speciesId` as it is and `visitable` false, and it has no sickness. One that is retired is as any other.
- **R283. An egg that is an entry's `carogotchi`** has `name` null while it has not hatched, and its name afterwards.

## At the same time as something else

| Rule     | What happens                                                                           | What comes of it                                                                      |
| -------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **R284** | A command saves the sickness between the read of the Carogotchis and that of the facts | One entry, once. The Carogotchis are read **first** (`hookedStore({ read })`)         |
| **R285** | It is saved between the first page and the second                                      | It is neither repeated nor lost                                                       |
| **R286** | It is healed between the two pages                                                     | It is not on the second one. Nothing else moves, also if it was the cursor            |
| **R287** | A Member is retired, or a Carogotchi goes to rest, while somebody reads                | The answer before or the one after. In the next read, `visitable` false               |
| **R288** | The day changes between two pages                                                      | The second one counts its 30 days from its own `today`: the oldest day may be missing |

## What it costs

- **R289.** Besides those of the session, as many queries whatever the size of the Clan or of its history (AD-116): at most **5** for the Clan (the Carogotchis, the facts, the sicknesses, the Members, the names of the Carogotchis) and **7** for a Family (`listRoster` and the second half of the facts besides), and **one more** with a cursor that is not of a sickness. A cursor that is refused costs the same whatever it is, because its signature goes first (R378). Never one for each entry.
- **R290. Every query over `activity` goes in by an index**, bounded by the 30 days, and sorts nothing apart: `activity_occurred` for the Clan, `activity_owner_family` and `activity_actor_family` for the two halves of a Family, `activity_day_type` for the sicknesses and the primary key for the cursor. No query has more than 100 parameters.
- **R291. The migration** adds those two indexes, on `(owner_family_id, occurred_at, id)` and `(actor_family_id, occurred_at, id)`, and nothing else.

## What it shows of a child, and what not

- **R292.** All that R267 has is seen by any Member of the Clan, of any Family (R-E08-01). The segment «Familia» says what is read and not what can be known. Nothing of it goes out without a session (INV-1).
- **R293. INV-7 and INV-3**: the Muro changes nothing of anybody. A Carogotchi is touched only from its visit, with the routes and the limits of E06 and E07. As it is a `GET`, it has no row in `social/inv7.test.ts`.
- **R294. The log** has the route without its query: neither `scope` nor the cursor, nor any name (AD-16).

## Web

### The tab and the segments

- **R295. The bar has five tabs**, all of the same width: «Casa», «Mochila», «Clan», «Muro» and «Carodex» (E08-REQ-16). «Muro» has the icon `tab-wall`, which is already drawn, and never a news mark nor a number (E08-REQ-26). At 320 px no word is cut.
- **R296. The screen**: with the bar and «Yo», without a red frame. The title (`h1`, and the name of `main`) is `wall` in «Familia» and **the saved name of the Clan** in «Clan», from `clanName` of `GET /api/me`. Then a `tablist` named `wall` with two `tab`, `ofFamily` and `clanTab`, and a `tabpanel` named by its tab. They behave as those of the Carodex (5.3): one stop for Tab, the arrows change it at once and go round, Home and End, 48 px high at least, half the width each, in view while the entries scroll except in a window lower than 560 px. Changing segment is not a step of the history. Since story 8.3 there is a third tab and each one is a third of the width (R403 of [CONTRACTS-8.3.md](./CONTRACTS-8.3.md)), and after a touch that changes it no other is taken for 400 ms (R433).

It opens in «Familia» the first time. The segment, its entries and its scroll are kept in memory, by Member, while the page is open: also on changing tab. A reload and «Salir» start again (R382).

### The entries

- **R297. The sentences** (E08-REQ-18, 19). One for each type, always with the name of now, also when it is one's own: there is no «tú». **None has a plural or a gender**: «ya es adulto» is said of any name. An egg without a name is `anEgg`, «un huevo».

| Entry                                 | Sentence                                 | Example                         | Icon                  | Drawing                          |
| ------------------------------------- | ---------------------------------------- | ------------------------------- | --------------------- | -------------------------------- |
| `visit.made`                          | {actor} visitó a {carogotchi}            | Noa visitó a Brisa              | `wall-visit`          | Its stage of now                 |
| The same, of an egg                   | {actor} visitó a un huevo                | Noa visitó a un huevo           | `wall-visit`          | Egg                              |
| `interaction.help`, `feed`            | {actor} dio de comer a {carogotchi}      | Noa dio de comer a Brisa        | `help-feed`           | Its stage of now                 |
| `interaction.help`, `clean`           | {actor} limpió a {carogotchi}            | Noa limpió a Brisa              | `help-clean`          | Its stage of now                 |
| `interaction.help`, `cheer`           | {actor} animó a {carogotchi}             | Noa animó a Brisa               | `help-cheer`          | Its stage of now                 |
| `interaction.help`, any other or none | {actor} ayudó a {carogotchi}             | Noa ayudó a Brisa               | `help-cheer` (PINNED) | Its stage of now                 |
| `interaction.gift`                    | {actor} hizo un regalo a {carogotchi}    | Noa hizo un regalo a Brisa      | `gift`                | Its stage of now                 |
| `interaction.date`                    | {other} y {carogotchi} tuvieron una cita | Musgo y Brisa tuvieron una cita | `date`                | The visited one, of now          |
| `interaction.emote`                   | {actor} saludó a {carogotchi}            | Noa saludó a Brisa              | `emote-{id}`          | Its stage of now                 |
| The same, to an egg                   | {actor} saludó a un huevo                | Noa saludó a un huevo           | `emote-{id}`          | Egg                              |
| The same, of an unknown Emote or none | {actor} saludó a {carogotchi}            | Noa saludó a Brisa              | `emote`               | Its stage of now                 |
| `carogotchi.hatched`                  | Ha nacido {carogotchi}                   | Ha nacido Brisa                 | `wall-hatch`          | Baby, also if it is an adult now |
| `carogotchi.evolved`                  | {carogotchi} ya es adulto                | Brisa ya es adulto              | `wall-evolve`         | Adult                            |
| `egg.granted`                         | {owner} tiene un huevo nuevo             | Iris tiene un huevo nuevo       | `wall-egg`            | Egg, also if it has hatched      |
| `egg.granted`, `origin` `friendship`  | {owner} tiene un huevo de amistad        | Iris tiene un huevo de amistad  | `wall-egg`            | Egg                              |
| `carogotchi.became_sick`              | {carogotchi} ha enfermado                | Brisa ha enfermado              | `wall-sick`           | Its stage of now                 |

A gift does not say which item. A date says neither hearts nor points, nor its actor by name: only their avatar is there.

- **R298. An unknown `type`** is not painted, and leaves no gap (AD-44). If nothing is left to paint and `nextCursor` is null, R310.
- **R299. An egg never names its Species**, neither in what is seen nor in what is heard nor in a `title` (D-E08-18). It is drawn as the egg of `detail.speciesId` or, without it, of `carogotchi.speciesId`. No other entry names a Species either.
- **R300. The day** (E08-REQ-20) is `dayLabel(clanDay, today)`, with the `today` of the last answer, and never the clock of the device nor an hour. Up to 29 days ago:

| `today`      | `clanDay`    | Is read |
| ------------ | ------------ | ------- |
| `2027-01-10` | `2027-01-10` | Hoy     |
| `2027-01-10` | `2027-01-09` | Ayer    |
| `2027-01-10` | `2027-01-08` | viernes |
| `2027-01-10` | `2027-01-04` | lunes   |
| `2027-01-10` | `2027-01-03` | 3 ene   |
| `2027-01-10` | `2026-12-30` | 30 dic  |

- **R301. The anatomy** (`DESIGN.md`, «Entrada del Muro»): the avatar of the actor or, without one, that of the owner, at 32 px, and under it the icon ×2; the sentence and, under it, the day; the drawing ×2, still. If the middle is narrower than 9rem, the drawing goes under the words.

### What can be touched

- **R302. With `visitable`**, the whole entry is one button that opens the visit of `carogotchi`, named by its sentence and its day. In a sickness, the button is seen as `visitSomebody`, «Visitar», is named `visitPet`, «Visitar a Brisa», and the whole entry takes its touch. There is never more than one button in an entry.
- **R303. Without it** there is no button, no shadow and no reason: touching it does nothing and the keyboard does not stop there. It is read the same.
- **R304. There is no «Responder»** in 8.1, nor anything that sends from here.

### The visit from the Muro

- **R305.** A visit remembers which tab opened it. From the Muro, all that E06 and E07 say of Clan is said of the Muro:

| Touch or answer                                                               | From a visit that the Muro opened                                                                                             |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| The bar                                                                       | «Muro» is the current tab                                                                                                     |
| «Atrás», back of the browser                                                  | The Muro **as it was left**: segment, entries, scroll, and the focus on the button that opened it                             |
| The tab «Muro»                                                                | The Muro at its top, in the same segment. Nothing is ahead in the history                                                     |
| The tab «Clan», «Mochila» or «Carodex»                                        | That tab, and back from there goes to Casa                                                                                    |
| `not_found`, on opening it, on refreshing it or on doing anything             | The Muro at its top, in the same segment, read again, with `gone` in a `toast`, once, and the focus on the tab of the segment |
| A date or a prize that is closed with the visited one gone (R200, R243, R253) | The same                                                                                                                      |
| Forward from the Muro                                                         | The visit, read afresh, as from Clan                                                                                          |
| The session ends in the visit                                                 | The PIN, and then the visit, with the Muro under it                                                                           |

A visit from Clan changes in nothing. If the button that opened it is not there any more, the focus goes to the tab of the segment.

- **R306. Double touches**: on coming back to the Muro from a visit, for 400 ms neither the entries nor the bar take a touch (D-E06-95). Nor do they after «Ver más» has brought its page, because an entry comes under the finger (PINNED). Both times the wait also covers «Yo» and the segments (R322, D-E08-29: Decidido por el orquestador; pendiente de revisión del responsable de producto). It is `holdTabs` and `dropHeld`: the keyboard never waits, and nothing says `aria-disabled`.

### Reading, and «Ver más»

- **R307. When**: the segment on the screen, as it opens or is chosen, without a cursor. Then with `X-Refresh: auto` when the person comes back to the app and every 60 s with the page visible (E08-REQ-25), always the first page only. Nothing is read of the other segment. A refresh moves neither the focus nor what is being looked at, says nothing, and a failure of one is not told. An answer with a lower `serverNow` than what is seen is dropped; with another `memberId`, or `forbidden`, the web starts again; `unauthenticated` asks for the PIN.
- **R308. How the first page joins what was loaded**: all of it and, after it, those already loaded that were after the deepest `id` that both share and are not in it. The `nextCursor` of before is kept. If they share none, the page and its cursor take the place of everything.

| On the screen, with cursor `d` | Arrives, with cursor `y` | Stays                 |
| ------------------------------ | ------------------------ | --------------------- |
| `a b c d`                      | `x a c`                  | `x a c d`, cursor `d` |
| `a b c d`                      | `x y`                    | `x y`, cursor `y`     |
| `a b c d`                      | `a b c d`                | The same              |
| `a`, with cursor null          | `x a`                    | `x a`, cursor null    |

So a sickness of the first page goes as soon as it is healed. One that is further down stays on the screen until its segment is loaded again from the start: a visit from it is as any other (PINNED).

- **R309. «Ver más»** (E08-REQ-23): `seeMore`, under the entries, only while there is a `nextCursor`. It adds the next page under the last one and moves nothing above. While it waits it is sunken, says `loading` and takes no other touch. Then the focus goes to the first new entry: to its button or, if it has none, to the entry itself. If it fails, or after 10 s, `actionFailed` and `retry` in its place, and what was loaded stays. Without a connection it is disabled. If a refresh has changed the cursor meanwhile, its answer is dropped and «Ver más» is there again (PINNED). An `id` that is already on the screen is not painted twice. At the end nothing says that there is no more.
- **R310. Nothing yet** (E08-REQ-24): `nothingYet` and the button `visitSomebody`, which opens the tab Clan, in either segment. Only once it has been read, and never with a failure.
- **R311. The first time** of each segment: boxes with the shape of the entries, and `loading` for the screen reader only. After 10 s, `retry`. If it fails, `actionFailed` and `retry`, and not `nothingYet`. Without a connection, the band, and what was read stays: the entries, the segments and the tabs work.

### Heard, focus and layout

- **R312. Each segment is a list** (E08-REQ-27), the only one of its `tabpanel`, with an item for each entry. The name of the button of one that can be visited is `wallEntry(sentence, day)`: «Noa animó a Brisa, Ayer». With an Emote, which one is heard too, by its name in the content: «Noa saludó a Brisa: Risa, Ayer». In one that cannot be visited, and in a sickness, the sentence and the day are read as text, and the name of the Emote is there for the screen reader only. Avatars, icons and drawings are hidden from it.
- **R313. The focus**: it opens on `main`, as Mochila. The order is «Yo», segments (one stop), the entries with a button, «Ver más» and the bar. If a refresh takes away the entry with the focus, it goes to the tab of its segment. Everything works with Tab, Enter and Space, with a ring in view.
- **R314. Layout** at 360×740, 320×480 and 1280×800: nothing scrolls sideways, no word or name is cut, the last entry and «Ver más» can be scrolled to whole over the bar, and what is touched is 48 px at least. At 1280×800 it is one column, centred, as Clan. There are no side panels (UXQ-129).
- **R315. Forced colours**: the segment that is chosen, the edge of each entry, «Visitar» and the ten kinds of icon can be told apart. On a dark page the outline of the five `wall-*` takes the colour of the text and what is inside them stays as it is, as R259 says of the Emotes. With less motion nothing changes: nothing moves here.
- **R316. No counters** (E08-REQ-26): neither how many there are, nor how many somebody did, nor when somebody was last here.

### For the tests

- **R317 (PINNED).** How each thing is found, always inside the `tabpanel`:

| What                      | How                                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| An entry                  | `li[data-entry]`, whose value is its `id`, with its `type` in `data-type`                                          |
| Its sentence and its day  | Its text, each whole in an element of its own; the day in `[data-day]`                                             |
| Its icon                  | `[data-wall-icon]`, with the name of the table of R297                                                             |
| Whose avatar it is        | `[data-avatar]`, with its `avatarId`                                                                               |
| Its drawing               | `data-testid="pet-sprite"`, as everywhere, with `data-species` and `data-stage` (`egg`, `baby`, `adult`), 64×64 px |
| Its button                | The only `button` in it, if there is one                                                                           |
| «Ver más» and its failure | The button `seeMore`; `retry`, after the list                                                                      |

- **R318. Texts.** All of them are in `LABELS`, «Story 8.1».

| Label                       | Text                                                        |
| --------------------------- | ----------------------------------------------------------- |
| `wall`                      | Muro                                                        |
| `wallVisited` … `wallSick`  | The sentences of R297                                       |
| `anEgg`                     | un huevo                                                    |
| `today`, `yesterday`        | Hoy, Ayer                                                   |
| `wallEntry`                 | «Noa animó a Brisa, Ayer», «Noa saludó a Brisa: Risa, Ayer» |
| `visitSomebody`, `visitPet` | Visitar, «Visitar a Brisa»                                  |
| `seeMore`                   | Ver más                                                     |
| `nothingYet`                | Aún no ha pasado nada                                       |

`ofFamily`, `clanTab`, `loading`, `actionFailed`, `retry`, `gone` and `offline` are those of before.

- **R319. The entry of a gift carries no item**: its `detail` is `{}`. The payload of the fact keeps its `itemId`, which never goes out, and the tests of the API prove it on the JSON as it was sent. The schema with which the web reads the answer does not refuse one: it leaves out any key of `detail` that it does not know (R320). By ruling of the orchestrator (D-E08-26): Decidido por el orquestador; pendiente de revisión del responsable de producto.

### Art

Five icons of 16×16, letter by letter from `DESIGN.md`, «Iconos del Muro (16×16)»: `wall-visit`, `wall-hatch`, `wall-evolve`, `wall-egg` and `wall-sick`. They go on the contact sheet. `tab-wall`, the three of the helps, `gift`, `date`, `emote` and the six Emotes are built. There is no new sprite, sky nor layer. The product owner approved the five on 2026-12-31, as drawn in commit `84c7c9b` (D-E08-27, UXQ-131).

## Rulings of the convergence

By the orchestrator, on 2026-12-31. The decisions are in the design; each one: Decidido por el orquestador; pendiente de revisión del responsable de producto.

- **R320. The web tolerates what it does not know** (AD-44): an unknown key in the `detail` of an entry is left out and the answer is read all the same, so that an open page of an older web takes the answer of a newer server. The query stays strict (R262).
- **R321. A refresh with the page at its very top** shows the new entries under the segments and pushes the list down. Anywhere further down nothing moves (R307, D-E08-28).
- **R322. The 400 ms of R306** on coming back to the Muro from a visit, and after «Ver más» has brought its page, also cover «Yo» and the segments, as in Clan (D-E08-29).
- **R323. An entry deeper than the first page keeps its `visitable`** until its segment is loaded again (R308). If it cannot be visited any more, its visit ends in `gone` (D-E08-30).
- **R324. A payload that is not JSON at all** is one that cannot be read (R268): its entry is there, with `detail` `{}` or `{ origin }`.
- **R325. One that has been sick for more than 30 Clan days has no entry**, although Clan shows it sick (R269, R273, D-E08-31). It is a point for the product owner.
- **R326. What a refresh lacks is gone** (R308). Settled by the convergence, because R308 said both things. If the first page comes without a `nextCursor`, or goes further down than the only page that was loaded, it takes the place of everything, with its cursor: a sickness that was the last one of the page goes as the others do.

## Rulings of the fix pass

By the orchestrator, on 2026-12-31, after the review and the browser QA. Those with a decision, which is in the design: Decidido por el orquestador; pendiente de revisión del responsable de producto.

- **R378. A cursor is only what the server has given** (D-E08-48). It is `{id}.{signature}`, with the first 128 bits of an HMAC of `cursor:v1:{id}` with `AUTH_PEPPER`, in base64url: 96 characters at most. Whoever could write an instant of their own in one found out by halves, in 26 questions, the millisecond of anything that the Muro tells (D-E08-03); and an `id` that can be built, as that of a `became_sad`, said whether it had happened (R268). The signature is checked first and in constant time, and whatever does not have it gets the same answer with the same queries. A cursor does not expire, and it is of no Member nor segment: it only says a place. It is never in the log (R294). To the web it is a text that it sends back.
- **R380. The people of an answer are tolerant** (AD-44, R320): an unknown key in `actor`, in `owner` or in the `member` of «Mientras no estabas» is left out. They are `personSchema` of `clan-view.ts`, as in Clan.
- **R382. The Muro of a Member is forgotten** when they leave with «Salir» and when another Member is on the screen (D-E08-51), and so is when «Mientras no estabas» was last read (R348). A session that ends by itself forgets nothing if the same Member returns with their PIN (R305).
- **R383. The band «No hay conexión» is always seen whole**: the segments that stay at the top, in the Muro and in the Carodex, stay under it (D-E08-52).

## Seeds and time

**API**, in `support/wall.ts`:

- `wallOf(phone, { scope, cursor })`: the answer as it was sent, with no key left over. `everyPage(phone, scope)`: its pages, until `nextCursor` is null. `WALL` is the path.
- `seedWallFact(type, { actor, owner, pet, other, at, id, payload, origin })`: any fact of R267 or R268, with the payload that `newFact` would save. `actor` and `owner` are rows of `members`. `id` is for the ties. `at` is `TEST_NOW` without it. A sickness takes the `id` of `transitionId` by itself.
- `seedDateWithEggs({ actor, owner, own, visited, at })`: the three facts of R270.
- `seedNeglectedPet(ownerId, sickAt)` and `phoneAt` of `support/metrics.ts`: one that falls sick at that instant, only in memory. `seedSick` of `support/social.ts` has no stored sickness: seed its fact too, or it has no entry (R275).
- `exampleQuery(path)` of `support/examples.ts`: what a `GET` needs in its query. A walk over every route adds it.
- `hookedStore({ read })`: something between the Carogotchis and the facts (R284). `watched(phone)` of `support/carodex.ts`: every query that a request makes, for R289 and R290.

**Browser**, in `e2e/support/database.ts`:

- `giveFacts([{ type, actor, owner, pet, other, daysAgo, payload, origin }, …])`: facts already saved, **from the newest to the oldest**, by the names of Members and Carogotchis. It returns their ids. After `givePet`, which forgets those of that Member. For a sickness that is seen, a `sick(…)` and its fact; or `minutesAlone` in the seed, for one that nobody has saved.
- Nobody moves the clock of the server there: the days are counted from today with `daysAgo`, and what is read is `dayLabel` of the contracts.

## Tests to write

### API, `apps/api/test/wall/` unless it says otherwise

| File                              | What it has                                                                                                                                                                                                                                                                      | E08-REQ        |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `access.test.ts`                  | R260 to R263 and R294: each role; no session, a pass, a temporary PIN, retired; each query that is refused; that nothing is written, with and without `X-Refresh: auto`; the log                                                                                                 | 01, 02, 09, 28 |
| `entries.test.ts`                 | R264 to R268, R282 and R283: each type whole, compared as it was sent; what is never there; a payload that cannot be read; no time at any depth; facts left by the real commands, one of each type, and not only by the seeds                                                    | 01, 05, 06     |
| `cursor.test.ts`                  | R378: a binary search of an instant learns nothing in 26 nor in 200 questions; a cursor that was given, with another instant or id; what is stored and hidden gets the answer and the queries of what is not; one that was given serves when saved, healed or of a retired owner | 08, 09         |
| `pages.test.ts`                   | R269 to R271: 0, 20, 21 and 41; ties at the cut; both sides of the 30 days, in Madrid; each cursor; a late fact on each side of it; the three entries of a date                                                                                                                  | 07, 08, 09     |
| `scopes.test.ts`                  | R278 and R279: the table, from both Families; an egg of friendship; both of one Family, once                                                                                                                                                                                     | 03, 04         |
| `sickness.test.ts`                | R272 to R277: the table of moments; before and after it is saved; healed by a help, a gift and its owner; sick for the second time; resting, retired; in the second page; older than 30 days                                                                                     | 10, 11         |
| `names.test.ts`                   | R280 and R281: renamed Member and Carogotchi, another avatar, grown; retired as actor and as owner, and back; each reason for `visitable` false, against `GET /api/carogotchis/{id}`                                                                                             | 12, 13, 14     |
| `races.test.ts`                   | R284 to R288                                                                                                                                                                                                                                                                     | 11, 28         |
| `cost.test.ts`                    | R289 and R290: as many queries with 3 Members and 10 facts as with 40 and 500; the plan of each one                                                                                                                                                                              | 15             |
| `node/sql-and-migrations.test.ts` | R291: `0014` has only those two indexes                                                                                                                                                                                                                                          | 15             |
| `node/art/wall-icons.test.ts`     | The five icons against `DESIGN.md`                                                                                                                                                                                                                                               | 21             |

**Mutations worth trying** once it is built: `<=` in place of `<` in the cursor; `localeCompare`; ordered by `seq`; the page cut before the sicknesses join it; the first stored sickness in place of the latest; that of one that is well; the bound of 30 days on one half only, or 31; the facts read before the Carogotchis; the actor of an egg of friendship; that egg in the Family of the friend; an entry twice with both of one Family; `visitable` true for one's own; the names of active Members only; `points` or `applied` in `detail`; a write in the `GET`.

### Browser, `e2e/specs/wall.spec.ts`

| Test                                                                                                                                         | Tag        | E08-REQ          |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------- |
| **The Muro of the Clan shows «ha enfermado», of a sickness that nobody has saved, and «Visitar» opens the visit** (UJ-3)                     | `@ci`      | 10, 19, 22, 29   |
| **The Muro without a session answers `unauthenticated`**, asked from the page                                                                | `@ci`      | 02, 29           |
| At 360×740, 320×480 and 1280×800: five tabs, the segments, the longest names, the last entry and «Ver más» over the bar                      | `@desktop` | 16, 17           |
| With the keyboard: the order, the arrows, an entry, a visit and back, «Ver más» and where the focus goes                                     | `@desktop` | 16, 22, 23       |
| Forced colours: the segment, the edges, the icons, light and dark                                                                            | `@desktop` | 21               |
| Each sentence of R297, with its icon, its drawing, its avatar and its name; an unknown help, Emote and type, with the answer altered         | –          | 17 to 19, 21, 27 |
| Eggs: no Species is named, seen or heard                                                                                                     | –          | 17, 19           |
| The days: today, yesterday, 4 and 10 days ago; no hour, no counter                                                                           | –          | 20, 26           |
| The segments: which entries, the title of each, what is kept on changing segment and tab                                                     | –          | 03, 04, 16       |
| What cannot be visited: one's own, resting, retired; touching it does nothing                                                                | –          | 13, 14, 22       |
| «Ver más» with 25 and with 45; two quick touches; it fails, is late, offline, `retry`; a refresh meanwhile                                   | –          | 23               |
| The empty one in both segments, and «Visitar» to Clan                                                                                        | –          | 24               |
| The refresh on coming back and after 60 s: the header, only the first page, the table of R308; a sickness that is healed goes; nothing moves | –          | 25               |
| R305 whole: back, the tab «Muro», the other tabs, `gone`, forward, the session that ends; and that a visit from Clan still goes back to Clan | –          | 22               |
| First read slow, failed, `retry`, offline, another profile, in each segment                                                                  | –          | 25               |

`pnpm e2e:ci` goes from 71 to **73**.

## What changes of earlier stories

| Test                                                                                                                                                           | Who   | Why                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | -------------------------------------------------------------------------------------------- |
| `policy.unit.test.ts`; `entry/all-routes.test.ts`                                                                                                              | Done  | One route and its rows                                                                       |
| `families/unimplemented-routes.test.ts`, `entry-notices/expired-session.test.ts`, `pin-session/session-lifetime.test.ts`, `items/only-by-playing.test.ts`      | Done  | The first `GET` that needs something in its query: they add `exampleQuery`                   |
| `support/pending.ts`                                                                                                                                           | Tests | Empty again, once the route has its logic                                                    |
| `expectBar` of `e2e/support/backpack.ts`                                                                                                                       | Tests | Five tabs: «Muro» is the fourth and «Carodex», the fifth                                     |
| `backpack.spec.ts`, «four tabs, icon over word, the same width, and not a `tablist`» and «in Mochila the focus goes «Yo», the items by rows and the four tabs» | Tests | Five, each a fifth of the bar                                                                |
| Whatever walks the bar with the keyboard: `adoption`, `care`, `carodex`, `clan`, `collection`, `eggs`, `friendship`, `gifts-emotes`, `scene` and `visit`       | Tests | One stop more between Clan and the Carodex. The list comes from reading them, not from a run |
| `node/art/contact-sheet.test.ts`                                                                                                                               | Tests | Five drawings more, once the web track adds them                                             |

One that breaks and is not here is a fault of the track that broke it.

## Where the documents disagree (PINNED)

| What                                                                            | Which holds                                                                    |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `EXPERIENCE.md`, «Segmentos del Muro»: three                                    | Two in this story. «Ranking» comes with 8.3                                    |
| `EXPERIENCE.md`, «Entrada del Muro»: without an author, the avatar of the owner | The same, and so in an egg of friendship, although its fact has one (D-E08-13) |
| The mockup `muro`: «Lunes», «Luna ya es adulta», the title «Muro» in «Clan»     | «lunes», «ya es adulto», the name of the Clan                                  |
| `EXPERIENCE.md`, «Ya no se ve»: back to Clan                                    | To the Muro, if it opened the visit                                            |

## Requirement → who builds it and who tests it

«Browser» is `e2e/specs/wall.spec.ts`, whose tests carry the number of their requirement.

| E08-REQ  | Rules                      | Built by             | Tested in                                                                 |
| -------- | -------------------------- | -------------------- | ------------------------------------------------------------------------- |
| 01, 02   | R260 to R264               | API; its shape, done | `access.test.ts`, `entries.test.ts`, `wall.unit.test.ts` of the contracts |
| 03, 04   | R278, R279                 | API                  | `scopes.test.ts`; browser                                                 |
| 05, 06   | R265 to R268               | API                  | `entries.test.ts`                                                         |
| 07 to 09 | R262, R269 to R271         | API                  | `pages.test.ts`, `access.test.ts`                                         |
| 10, 11   | R272 to R277, R284 to R286 | API                  | `sickness.test.ts`, `races.test.ts`; browser                              |
| 12 to 14 | R280, R281                 | API                  | `names.test.ts`; browser                                                  |
| 15       | R289 to R291               | Done; API            | `cost.test.ts`, `node/sql-and-migrations.test.ts`                         |
| 16       | R295, R296                 | Web                  | Browser                                                                   |
| 17 to 19 | R297 to R299, R301         | Web                  | Browser                                                                   |
| 20       | R300                       | Done; web            | `wall.unit.test.ts` of the contracts; browser                             |
| 21       | R297, «Art»                | Web                  | `node/art/wall-icons.test.ts`; browser                                    |
| 22       | R302 to R306               | Web                  | Browser                                                                   |
| 23 to 25 | R307 to R311               | Web                  | Browser                                                                   |
| 26, 27   | R312, R316                 | Web                  | Browser                                                                   |
| 28       | R260 to R291               | Tests                | Those of the API                                                          |
| 29       | –                          | Tests                | Browser (`@ci`)                                                           |

## Not testable here

- The CPU of the first page of the Clan with 120 Carogotchis, and the rows that it really reads (AD-116): only the panel of Cloudflare says it.
- That `0014` is applied to a D1 that already has facts.
- What a real screen reader says of the list, and the back of a real phone from a visit.
- Whether a family misses a sickness that is gone from the Muro once it is healed (D-E08-16): people tell.
