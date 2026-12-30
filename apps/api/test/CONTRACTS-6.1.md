# Contracts for the three tracks – story 6.1

What the tracks of story 6.1 share: «Cada Miembro ve el Clan y visita a los Carogotchis de otros», E06-REQ-01 to 26, 89 and 90. The design is `arch-epic-visitar-y-ayudar.md` (AD-90 and AD-94 to AD-99), the shapes are in its `contract.yaml`, the texts in `EXPERIENCE.md` and the anatomy in `DESIGN.md`. The decisions D-E06-01 to D-E06-45 of the epic hold here. The contracts of earlier stories, up to [CONTRACTS-5.3.md](./CONTRACTS-5.3.md) with its rulings, still hold except for «What changes of earlier stories». The test track does not read `apps/*/src` or `packages/rules/src` beyond what this file names.

- **PINNED**: not written in the documents in so many words, or written in two ways. This file fixes it so that the tracks agree. It was decided during the build and the product owner has yet to review it.

Of 6.2 and not of this story: the three buttons of help, `sick_help_count` in the code, «Mañana» and the moon, and `recovered` by somebody else. Of 6.3: the buttons «Regalo» and «Emote», both sheets and «Regalar» in Mochila. Here nobody can spend a use: the squares are only read.

**Text at 200 % is not a requirement** (D-E06-26): no rule and no test of this story is about it. The sizes that count are 360×740, 320×480 and 1280×800, and forced colours.

## Who writes what

No file is in two tracks. Each track formats only its own.

| Track           | Files                                                                                                                                                                                                 |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API + rules** | `packages/rules/src/**`, `packages/content/src/**`, `packages/contracts/src/**`, `apps/api/src/**`, each with its `*.unit.test.ts`                                                                    |
| **Web**         | `apps/web/**`                                                                                                                                                                                         |
| **Tests**       | `packages/rules/test/**`, `apps/api/test/**` (this file and `README.md` included) and `e2e/**`                                                                                                        |
| **Nobody**      | `apps/api/migrations/**`, `apps/api/vitest.config.ts`, every `package.json`, `pnpm-lock.yaml`, `docs/art/hoja-de-contacto.png`, and what the next table calls complete: a change to them is escalated |

In practice: the API writes `features/social/{clan,page,visit}.ts`, `features/clan/roster.ts`, `features/care/{queries,carogotchis}.ts`, `features/usage/daily-usage.ts` and `availableHelps` in `rules/src/care.ts`. The web writes `features/clan/**`, `features/visit/**`, `features/entry/entry.tsx`, `features/home/{home-screen,pet-thumb}.tsx`, `scene/{pet-scene,pet-text,state,look}.ts*`, `app/styles.css` and a hook for the refresh.

## What this commit has

| Complete: it only changes by escalation                                                                                                 | Without logic: the body throws `not implemented`                   |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `0012_social.sql`, whole: `visits` and `sick_help_count` (D-E06-42)                                                                     | `readClan` and `needHelp` (`apps/api/src/features/social/clan.ts`) |
| `clan-view.ts`, `interactions.ts` and the payload of `visit.made`                                                                       | `readPage` (`features/social/page.ts`)                             |
| `limits.json`, its schema and `limits` of `content/data`                                                                                | `visit` (`features/social/visit.ts`)                               |
| The three routes (`apps/api/src/http/social-routes.ts`), their actions and the two new rules                                            | `listRoster` and `readRosterMember` (`features/clan/roster.ts`)    |
| `UsageType` with the four types of `social`                                                                                             | `dailyUsage` and `consumeDaily` (`features/usage/daily-usage.ts`)  |
| `factsOf(carogotchi, { actor, owner }, now)` of `care/command-parts.ts`, with `alone(owner)` for the commands of an owner (D-E06-19)    | `listClanCarogotchis` (`features/care/queries.ts`)                 |
| `clan-api.ts` and `visit-api.ts` of the web                                                                                             | `availableHelps` (`packages/rules/src/care.ts`)                    |
| `visit-icon-maps.ts`, its line of the contact sheet and `node/art/visit-icons.test.ts`                                                  |                                                                    |
| The `LABELS` of story 6.1, `e2e/support/social.ts`, `seedUsage` with a type, `giveUses`, and `visits` in both clean-ups of the database |                                                                    |

The three routes answer `internal`, so they are in `PENDING` of `families/unimplemented-routes.test.ts`. The test track empties that list; it is red there until the merge. Nothing else is left red.

**That test now calls each route of a Carogotchi twice**, with one of the caller and with one of somebody else. A visit of one's own is `forbidden`, so with its own Carogotchi alone a route of `social` without logic would have looked finished.

`sick_help_count` exists and nobody reads or writes it until 6.2: every row has 0. Whoever compares whole rows of `carogotchis` finds it there.

There is no new error code, guard, reason or security event.

## Data

`visits`: primary key `(visitor_member_id, carogotchi_id, clan_day)` and `visited_at`, the `now` of the request. Only `features/social/visit.ts` writes it. `daily_usage` gains rows with `usage_type` `visit`; `help`, `gift` and `emote` are only read here.

The clean-up is written in the design, «Data schema and migrations», until story 1.6 has its file: `DELETE FROM visits WHERE visited_at <= :now - 604800000;`. One of exactly 7 days goes. It needs a scan as `node/receipt-clean-up.test.ts` and a run against real rows.

## Rules

```ts
availableHelps(state, now, species, care): Record<'feed' | 'clean' | 'cheer', 'ok' | 'resting' | 'egg' | 'asleep' | 'not_needed'>
```

For a state already advanced to `now`. The first reason of this order: `resting`, `egg`, `asleep`, and `not_needed` if the meter is at 5 **and it is not sick**. `feed` looks at `food`, `clean` at `hygiene` and `cheer` at `happiness`. Energy is never looked at, and there is no `too_tired`. It says nothing of the limit of the day.

| State                                   | `feed`       | `clean`      | `cheer`      |
| --------------------------------------- | ------------ | ------------ | ------------ |
| `well`, 7200 in all four                | `not_needed` | `not_needed` | `not_needed` |
| `sad`, 7000/1000/5000/5000              | `not_needed` | `ok`         | `ok`         |
| `sick`, 7200 in all four, awake         | `ok`         | `ok`         | `ok`         |
| `sick` and asleep                       | `asleep`     | `asleep`     | `asleep`     |
| `sad`, 5760/5761/0/0 (4 and 5 segments) | `ok`         | `not_needed` | `ok`         |
| An egg                                  | `egg`        | `egg`        | `egg`        |
| An adult that rests, sick or asleep     | `resting`    | `resting`    | `resting`    |

## Routes

| Route                              | Action             | Answer                                                                                                                                                                                                        |
| ---------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/clan`                    | `clan.read`        | 200 `{ serverNow, memberId, needHelp: [{ carogotchi: Mini, owner: { id, displayName, avatarId, familyId } }], families: [{ id, name, own, members: [{ id, displayName, avatarId, carogotchis: [Mini] }] }] }` |
| `GET /api/carogotchis/{id}`        | `carogotchi.read`  | 200 `{ serverNow, memberId, carogotchi, owner: { id, displayName, avatarId, family: { id, name } }, interactions }`                                                                                           |
| `POST /api/carogotchis/{id}/visit` | `carogotchi.visit` | 200 `{}`, whether or not it saves anything                                                                                                                                                                    |

`memberId` is always that of the session (D-E06-13). `Cache-Control: no-store`, as every route. The two reads write nothing apart from renewing the session, and with `X-Refresh: auto` nothing at all.

### Who may do what

| Who asks                                                | `clan.read`       | `carogotchi.read`         | `carogotchi.visit` |
| ------------------------------------------------------- | ----------------- | ------------------------- | ------------------ |
| Without a session, or with only a pass                  | `unauthenticated` | `unauthenticated`         | `unauthenticated`  |
| With a temporary PIN, whatever the role                 | `forbidden`       | `forbidden`               | `forbidden`        |
| One of their own                                        | –                 | 200, `interactions: null` | `forbidden`        |
| One of their own, resting                               | –                 | 200, `interactions: null` | `forbidden`        |
| One of another Member, of the same Family or of another | 200               | 200                       | 200                |
| One of another that rests                               | It is not there   | `not_found`               | `not_found`        |
| One of a retired Member                                 | It is not there   | `not_found`               | `not_found`        |
| An id that does not exist or is not a UUID              | –                 | `not_found`               | `not_found`        |

- **The role changes nothing**: a Member, a family admin and the clan admin get the same in every cell. In particular an administrator gets `not_found`, and not `forbidden`, for one that rests or of somebody retired (D-E05-20).
- **The Family changes nothing** in what is seen: it only decides which one has `own: true`.
- The order is session, temporary PIN, whether there is such a one, and whose it is. The body of a visit is `{}` and strict, and is looked at before the session: with any key, `validation_failed` with that key.
- A `POST` needs its `Origin`, as every one.
- A query is not looked at in either read: `?memberId=`, `?familyId=` and the like change nothing (PINNED).

### What each one learns of the others

| Of                               | Everybody in the Clan sees                   | Nobody else is told                                                                 |
| -------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------- |
| A Family                         | Its id and name, also without anybody active | Its code, how many have been retired                                                |
| An active Member                 | Their id, visible name, avatar and Family    | Role, PIN, whether they are connected, when they entered, their items, their streak |
| A Carogotchi at home, in a list  | The seven fields of `Mini`                   | Its figures, meters, when it was born                                               |
| A Carogotchi at home, in a visit | The view of E02 without `actions`            | What its owner can do with it                                                       |
| One that rests                   | Nothing, not even that it is there           | Its Species still counts in the Carodex of its Family, as in 5.3                    |
| A retired Member and theirs      | Nothing                                      | They are back in both answers once reactivated                                      |

- The answer of a visit has `stats` and `meters`, which the screen does not show (UXQ-102). The tests of the browser check that no figure is on it.
- The owner is **not told** of a visit, a help or a gift until E08, and no answer of this story says who has visited whom.
- **AD-16**: a visit saves ids, an instant and a Clan day. No name goes to `visits`, `activity` or a log. The log of a request has the route without its id: `/api/carogotchis/:id/visit`.

### `GET /api/clan`

- **Two queries of the game**, besides those of the access, whatever the size of the Clan: `listRoster` and `listClanCarogotchis`. That of the Carogotchis starts at the active Members, uses `carogotchis_member_home` and never reads a row that rests. Both have a `LIMIT` of 500.
- **`families`**: the own one first; the others by `name_key` and `id`. Members by `display_name_key` and `id`, whoever asks included. Carogotchis by `created_at` and `id`. A Family without anybody active has `members: []`. The own one always has at least whoever asks.
- **`Mini`** is as it is at `now`, with `advance` in memory and nothing saved: one that became sick an hour ago and that no command has touched is `sick`. Its `version` is that of the row. The name of an egg is `null`.
- **`needHelp`**: those of **other** Members, of any Family, that are `sick` or `sad`, asleep or not. The sick ones first; within each group by name with `localeCompare` in `es`, and then by `id`. Cut at 20 **after** ordering. An egg is never there, nor one's own.

### `GET /api/carogotchis/{id}`

- `carogotchi` never has `actions`, not even for its owner (E06-REQ-07 and 10).
- `interactions` are the uses of **whoever asks**, on the Clan day of `now`: `used` of `help`, `gift` and `emote`, 0 without a row, and `max` of `limits.json`. `visit` is not there (E06-REQ-09).
- `help.kinds` is `availableHelps` of the advanced state. With no uses left it does not change: the web crosses both.
- Between the permission and the read, the owner can be retired or the Carogotchi sent to rest: `not_found`, with the same look as in the table.

### `POST /api/carogotchis/{id}/visit`

In this order, on each attempt:

1. There is already a row of the visitor, the Carogotchi and `clanDay(now)`: 200, nothing saved.
2. The visitor has 20 visits on that day (`limits.visit`): 200, nothing saved, and nobody is told (E06-REQ-89).
3. One batch. **Guards**, in this order: `memberActive` of the visitor, `memberActive` of the owner, `usageBelow` (`visit`, 20). **Statements**: the row of `visits`; the use, plus 1. **Fact**: `visit.made`, with payload `{}`, the visitor and their Family as actor, the owner and theirs as owner, the Carogotchi, and `occurredAt` of `max(now, last_updated_at)`.

There is no `versionIs`, because a visit changes nothing of the Carogotchi; no receipt, no `commandId`, and it neither looks at nor counts in the 400 commands of the day. A visit does not make a Family active in OKR-1: `visit.made` is not among its facts.

`readJudged` gives the `last_updated_at`. If the Carogotchi has changed since the permission, the attempt starts again, as in every command (PINNED).

| Race                                                                                     | What decides                                | Answers                                     |
| ---------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------- |
| The same visit twice at once                                                             | The primary key of `visits`                 | 200 and 200; one row, one use, one fact     |
| Visits to two Carogotchis with 19 written down                                           | `usageBelow`                                | 200 and 200; 20 uses, one row more          |
| The owner is retired before the batch, also when the retirement wins in its last attempt | `memberActive` of the owner                 | `not_found`, nothing saved                  |
| The visitor is retired before the batch                                                  | `memberActive` of the visitor               | `unauthenticated`, nothing saved            |
| The Carogotchi goes to rest before the batch                                             | Nothing: the visit is written down          | 200 (as race 16 of the design, of an Emote) |
| The Clan day changes meanwhile                                                           | The day comes from the `now` of the request | One row of each day                         |

Two visits on both sides of midnight in Madrid are two; on both sides of midnight UTC in winter, at 23:30 and 00:30 UTC, they are of the same day.

## Seeds and time

**API.** `seedCarogotchi`, `seedAdult`, `seedResting`, `seedInOrder` and the others of `support/carogotchis.ts`; `seedUsage(memberId, count, at, type)` for a limit; `seedRoles` for one Member of each role in two Families. The seams export `listClanCarogotchis`, `listRoster`, `readRosterMember`, `needHelp`, `dailyUsage` and `consumeDaily`, and `guards.usageBelow` takes the type last. The hook `read` of `hookedStore` runs after the first query that reads `carogotchis`, also with a `JOIN`: in `GET /api/clan` it is that of the list.

**Browser.** `givePets` for what each one has, `giveUses` for squares already spent, `retireProfile` for an owner who goes. `e2e/support/social.ts` has the Families «Olivo Veinticinco» («Noa 25» and «Gil 25») and «Olivo Veintiséis» («Iris 26»), and the paths. No test moves the clock of the server: the states are seeded. The Family of the clan admin is there too, so no test asserts the whole list.

## Web

### The bar

- Four tabs, all the same width: «Casa», «Mochila», «Clan» and «Carodex» (D-E06-29). «Clan» has the icon `tab-clan`, no news mark, and is among the tabs of `tabsFor`. Look for its name with `exact`.
- The word of a tab is sized for five: `min(0.875rem, 4.5vw)` in the place of `6vw`. At 320 px its normal size does not change: a fifth has 60 px inside and «Carodex» takes 58 with the fallback font.

### Where back goes

| From                                                  | To                                             | How                                                                                                                                        |
| ----------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Clan                                                  | Visita                                         | A step on top: `home`, `clan`, `visit`                                                                                                     |
| Visita, «Atrás» or back of the browser                | Clan, **as it was left**                       | One step back                                                                                                                              |
| Visita, the tab «Clan»                                | Clan, at its top, with what was unfolded       | Back to that step                                                                                                                          |
| Visita, «Mochila» or «Carodex»                        | That tab, and from there back goes to **Casa** | Back to `home` first, and then the step on top (PINNED). Taking the place of `visit`, as `toTab` does today, would leave `clan` underneath |
| Visita or Clan, «Casa»                                | Casa                                           | Back to `home`                                                                                                                             |
| Clan, «Mochila» or «Carodex», and the other way round | One takes the place of the other               | As between Mochila and the Carodex (D-E05-59)                                                                                              |
| Clan, «Yo»                                            | «Yo», and back to Clan, at its top             | A step on top                                                                                                                              |

- `toTab('clan')` from Mochila or from the Carodex takes its place. From Clan itself it does nothing.
- `clan` and `visit` are among the screens to which a person returns when their session ended, the visit on top of the Clan. Forward from Clan opens the visit again.
- **«As it was left»** (D-E06-27): what was unfolded, the scroll of the page, and the focus on the card that opened the visit. The list of before is painted at once, and the scroll is put back before anything is seen. If that card is not there any more, the focus goes to the title and the scroll stays (PINNED). A read that comes in afterwards moves neither.
- This is the only exception to «each step opens at its top» of `use-steps.ts`. Mochila, the Carodex and Casa do not change.
- What is unfolded is kept in memory, by Member, while the page is open: also on changing tab. A Family is remembered by its id, and so is a Member.

### What is read, and when

- **Clan** reads `GET /api/clan` as it opens. **Visita** reads its Carogotchi and sends the visit at the same time, each time that it opens; the visit is not sent again by a refresh (PINNED).
- Both read again with `X-Refresh: auto` when the person comes back and every 60 s with the page visible (E06-REQ-25). It is the rule of Casa: take it out of `home-screen.tsx` to a hook for the three, without changing Casa.
- The Clan is kept in memory by Member with `useNewest`: one with a lower `serverNow` is dropped. The visit is kept only while it is open, and follows the rule of Casa: a lower `version` or, with the same one, a lower `serverNow` is dropped.
- With another `memberId`, or `forbidden`, the web starts again; `unauthenticated` asks for the PIN. As in Mochila.
- **If the visit cannot be written down, nothing happens**: no message, no retry (UXQ-100). Not even with `unauthenticated` or `not_found`: the read says the same and is the one that acts (PINNED).
- **The first time**: boxes with the shape of what comes and «Un momento…» for the screen reader only. After 10 s, `retry`. If it fails, `actionFailed` and `retry`, without lists or `allWell`; the visit keeps its «Atrás». With something to show, a failure says nothing.
- Without a connection the band is shown and what was read stays. The cards work: a visit that cannot be read shows its failure.
- **`not_found`** on reading or refreshing a visit: back to Clan, which is read again, with `gone` in a `toast` and the focus on the title (E06-REQ-26). It opens at its top.

### Clan

A screen with the bar: «Yo», the title with the saved name of the Clan (`h1`, and the name of `main`), the strip and the Families. No red frame.

1. The heading `needHelp`, and a list named by it: a card for each one, in the order of the answer. With none, `allWell` in the place of the list. There is no button.
2. The heading `families`, and a list named by it. Each Family is a button with its name and `aria-expanded`; open, a list of its Members under it, each a button with avatar and name and `aria-expanded`; open, the list of their Carogotchis.

- The own Family starts unfolded and the others folded. Every Member starts folded.
- **A Family without any Carogotchi**, open: the avatars of its Members in a row and `noPetYet`, once. The avatars open nothing. Without active Members, `noPetYet` alone (D-E06-22).
- **A Member without any**, in a Family that has some, open: `noPetYet`.
- **A card of the strip**: the thumbnail ×2 with `badge-sick` or `badge-sad` **by `wellbeing`, also if it is asleep** (D-E06-31), its name and `ofOwner`. Its name for a screen reader is `needHelpCard`.
- **A Carogotchi of a Member**: the thumbnail ×2 with its usual badge, where sleep wins, and its name or `egg`. Its name for a screen reader is that of its drawing in Casa: `petAlt`, and for an egg `egg`, «Huevo», because a list does not know its warmth (PINNED).
- **Touching one** (E06-REQ-21): of another, the visit. One's own, Casa with that one chosen, as from the strip of 5.1.
- `PetThumb` and `sceneOf` ask today for a whole `CarogotchiView`: a `Mini` has seven of its fields. One at home never says `resting`.

### Visita

A screen with the bar, «Clan» being the active tab.

1. `device-frame` with, on its head, «Atrás», the avatar of the owner, the name or `egg` (`h1`, and the name of `main`) and `ofOwnerAndFamily`. Then `pet-screen` with the scene of its state, as in Casa, its badge included.
2. In a baby or an adult, on `paper`: the heading `helpSection` and the row `helpsToday` with its squares.
3. The rows `giftRow` and `emoteRow` with theirs. **In an egg, only `emoteRow`**, and no heading (E06-REQ-23).

- **There is no meter, figure, key of care, button to grow or to hatch, nor a way to change its name** (E06-REQ-22, INV-7), also with one that is ready for it.
- Touching the pet does what it does in Casa: a jump if it is well, no request.
- **The drawing** is an image named `visitedPet` or `visitedEgg` (E06-REQ-24). `PetScene` takes an optional owner; without it nothing changes in Casa (D-E06-30). The state is that of the scene: one asleep says «está dormido» also if it is sick.
- **The squares**: as many as `max`, `max - used` of them full, those on the left. Never fewer than none, if `used` is over `max` (PINNED). They are hidden from a screen reader, and the row is heard as `usesLeft`: «Ayudas de hoy: quedan 2 de 3», «Regalo: queda 1 de 1». `EXPERIENCE.md` says it of the first; the other two are heard so until 6.3 makes them buttons (PINNED).
- The three rows are text and not controls: nothing on them takes the focus. No word says that they will be buttons.
- **For the tests** (PINNED): a row is an element with `data-limit` (`help`, `gift` or `emote`), and each square one with `data-full` (`true` or `false`). A thumbnail has its badge as `.badge-sick`, `.badge-sad`, `.badge-sleep` or `.badge-egg`, as today.

### Focus

| Screen | It opens with the focus on                                          | Order                      |
| ------ | ------------------------------------------------------------------- | -------------------------- |
| Clan   | `main`, as Mochila; from «Atrás», the card; after `gone`, the title | «Yo», strip, Families, bar |
| Visita | «Atrás»                                                             | «Atrás», pet, bar          |

A refresh moves neither the focus nor the scroll, also if the card with the focus goes: the focus then goes to the title (PINNED). Everything works with Tab, Enter and Space.

### Layout

- **At 360×740, 320×480 and 1280×800** there is no scroll sideways, and the last row can be scrolled to whole over the bar. At 1280×800 it has the width of the other screens, centred, in one column (D-E06-41).
- No name is cut: that of a Family of 24 letters takes two lines, and «de {dueño} – {Familia}» as many as it needs.
- Everything that is touched is 48 px at least, and a card of the strip is 80 px high at least and the whole width. The cards of the Carogotchis of a Member go to another line if they do not fit.
- A square is 12×12 px with its border.
- **Forced colours**: a full square and an empty one, a Family open and one closed, and the active tab can be told apart.
- With less motion nothing moves, and the lists open without a transition.

### Texts

All of them are in `LABELS`, «Story 6.1», each with its section of `EXPERIENCE.md`.

| Label                       | Text                                                                                    |
| --------------------------- | --------------------------------------------------------------------------------------- |
| `clanTab`                   | Clan                                                                                    |
| `needHelp`, `allWell`       | Necesitan ayuda, ¡Todos están bien!                                                     |
| `needHelpCard`              | «Musgo, de Leo, está malito», «Brote, de Iris, está triste»                             |
| `ofOwner`                   | de Leo                                                                                  |
| `families`                  | Familias                                                                                |
| `ofOwnerAndFamily`          | de Leo – Olivo Dos                                                                      |
| `visitedPet`, `visitedEgg`  | «Musgo, cría de Leo, está malito», «Brote, adulto de Leo, está dormido», «Huevo de Leo» |
| `helpSection`, `helpsToday` | Ayudar, Ayudas de hoy                                                                   |
| `giftRow`, `emoteRow`       | Regalo, Emote                                                                           |
| `usesLeft`                  | «Ayudas de hoy: quedan 3 de 3», «Regalo: queda 1 de 1», «Emote: quedan 0 de 5»          |
| `gone`                      | Ya no está                                                                              |

`noPetYet` («Aún sin Carogotchi»), `egg`, `back`, `retry` and `actionFailed` are those of before.

## Tests to write

### Rules, `packages/rules/test/helps.test.ts`

The table of «Rules», each meter on both sides of 4 and 5 segments, and that it agrees with `availableActions` for `feed` and `clean` in one that is not sick.

### API, `apps/api/test/social/` unless it says otherwise

| File                          | What it has                                                                                                                                                                                                                                                                                               | E06-REQ        |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `access.test.ts`              | «Who may do what», with every role; no session, only a pass, temporary PIN; own, of the same Family, of another, resting, retired, retired and back, unknown, not a UUID; a body with a key                                                                                                               | 11 to 13, 16   |
| `clan-view.test.ts`           | The own Family first and the others by name; without anybody; order of Members and Carogotchis; the exact keys, so that nothing else goes out; `needHelp`: order, ties, 21 of them, one's own, an egg, one asleep, one whose sickness nobody has saved; two queries and the index; that it writes nothing | 01 to 06       |
| `page.test.ts`                | The view without `actions`; the owner and their Family; uses without a row, with some, of another day, of another Member; the `kinds` of a sick one, a full one, one asleep and an egg; one's own, at home and resting; that it writes nothing                                                            | 07, 08, 10     |
| `unknown-species.test.ts`     | A Carogotchi whose Species the content does not know (ruling 1)                                                                                                                                                                                                                                           | 01, 07, 13     |
| `visit.test.ts`               | Row, use and fact, with every column; no receipt; twice on a day, the next day, both sides of midnight in Madrid; an egg and one asleep; 20 and 21; with the 400 commands spent; the logs without the id                                                                                                  | 14, 15, 17, 89 |
| `visit-races.test.ts`         | The table of races, with the store that interleaves                                                                                                                                                                                                                                                       | 15, 89         |
| `schema.test.ts`              | The columns, the key and the `CHECK` of `sick_help_count`; that the rows of before have 0; the clean-up with rows of 6, 7 and 8 days                                                                                                                                                                      | 17, 90         |
| `node/visit-clean-up.test.ts` | That the sentence is written down                                                                                                                                                                                                                                                                         | 90             |
| `packages/content`            | The limits and what their schema refuses. Done, in `data.unit.test.ts`                                                                                                                                                                                                                                    | 09             |

**Mutations worth trying** once it is built: without `memberActive` of the owner, or of the visitor; `<=` in the place of `<` in the cap; without the filter of who rests in each of the three, asked by an administrator; `needHelp` cut before it is ordered; the uses of the owner and not of who asks.

### Browser, `e2e/specs/clan.spec.ts`

| Test                                                                                                                                                                   | Tag        | E06-REQ    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------- |
| At 360×740, 320×480 and 1280×800: four tabs, the strip, a Family of 24 letters, a visit                                                                                | `@desktop` | 18, 20, 22 |
| With the keyboard: the order in Clan and in a visit, unfolding, opening, and where the focus goes back                                                                 | `@desktop` | 20, 21     |
| Forced colours: full and empty squares, what is open, the active tab                                                                                                   | `@desktop` | 18, 23     |
| The strip: the sick ones first, their badge also asleep, names; with nobody, `allWell`                                                                                 | –          | 18, 19     |
| The Families: the own one unfolded, the others not; without pets, without anybody, a Member without any                                                                | –          | 20         |
| Touching one of another opens the visit and sends it once; one's own opens Casa with that one                                                                          | –          | 21         |
| The visit of a sick baby, of an adult asleep and of an egg: head, drawing, squares, no key and no figure                                                               | –          | 22 to 24   |
| Squares with some spent and with all of them                                                                                                                           | –          | 23         |
| «Atrás» after unfolding and scrolling: the same place, the same card, both with the button and with the browser; the tab «Clan»; Mochila from a visit and back to Casa | –          | 20         |
| A refresh on coming back and after 60 s, with `X-Refresh: auto`, that moves nothing                                                                                    | –          | 25         |
| The owner is retired with the visit open, and on opening it: Clan, read again, and `gone`                                                                              | –          | 26         |
| First read slow, failed and `retry`, in both; with something to show; offline; the visit refused by the server, in silence                                             | –          | 25         |
| Another profile enters in another tab; the session that ends in a visit                                                                                                | –          | 25         |
| Nothing of the page sends a care, and the owner sees no change in Casa                                                                                                 | –          | 22         |

**None has `@ci`** (D-E06-33): `pnpm e2e:ci` stays at **66**. 6.2 and 6.3 add one each, up to 68.

## What changes of earlier stories

It was checked on 2026-12-30 with a whole implementation of the API, since thrown away. With what is marked «Done» in place, every earlier test of the API passed with it. The list of browser specs comes from reading them.

| Test                                                                                   | Who   | Why                                                                                                             |
| -------------------------------------------------------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------- |
| `adoption/list-and-adopt.test.ts`, `collection/claim.test.ts`, `seedCarogotchi`        | Done  | `sick_help_count` in whole rows                                                                                 |
| `entry/all-routes.test.ts`, `policy.unit.test.ts`                                      | Done  | Three routes and their rows                                                                                     |
| `node/art/gift.test.ts`                                                                | Done  | The word `gift` is now an interaction and an icon too: it only looks at the scene, which is what paints a layer |
| `node/art/contact-sheet.test.ts`                                                       | Done  | One line more, the last one                                                                                     |
| `families/unimplemented-routes.test.ts`                                                | Tests | `PENDING` is empty again                                                                                        |
| `expectBar` of `e2e/support/backpack.ts`                                               | Tests | Four tabs, and «Clan» is the third                                                                              |
| `backpack.spec.ts`, «three tabs, icon over word…» and «the focus goes…»                | Tests | Four tabs, each a quarter of the bar                                                                            |
| Whatever walks the bar with the keyboard, in `adoption`, `care`, `carodex` and `scene` | Tests | One stop more between Mochila and the Carodex                                                                   |

One that breaks and is not here is a fault of the track that broke it.

## Ruled when the tracks met

The orchestrator ruled on what the tracks had left open or had read in two ways. Code and tests agree with it.

1. A Carogotchi whose Species the content does not know is left out of `needHelp` and of `families`, and both routes about it answer `not_found`, also to its owner, as for an id that never existed. Before, one such row made `GET /api/clan` fail for everybody. A retired Species is known, and its Carogotchis are seen (D-E06-46). Decidido por el orquestador; pendiente de revisión del responsable de producto.
2. In a Family without pets each avatar has the visible name of its Member, for the screen reader only (D-E06-47). Decidido por el orquestador; pendiente de revisión del responsable de producto.
3. The screen of a visit is named «Visita», in its `h1` and in `main`, while it loads and after it fails (D-E06-48). Decidido por el orquestador; pendiente de revisión del responsable de producto.
4. If the touched card has gone on coming back from a visit, the focus goes to the title, also if the same Carogotchi has another card in the lists (D-E06-49). Decidido por el orquestador; pendiente de revisión del responsable de producto.
5. Forward never shows a visit without a fresh read: until it is answered there are only the boxes and «Visita», and it is sent as any other visit. If it has gone by then, «Ya no está». After «Clan» was touched in a visit, and after «Ya no está», there is nothing ahead: forward stays in Clan and asks for nothing (D-E06-50). Decidido por el orquestador; pendiente de revisión del responsable de producto.
6. «Ya no está» lasts 3 s and is said once, also if Clan is read again meanwhile (D-E06-51). Decidido por el orquestador; pendiente de revisión del responsable de producto.
7. «A refresh moves no scroll» is said of what is being looked at: with a card that comes or goes above, what is in the window stays where it is. The browser does it by itself (scroll anchoring), so `scrollY` changes by the height of that card, and nothing in the styles may turn it off with `overflow-anchor: none`. At the top of the page it stays at the top. The tests check it in Chromium; WebKit 27.2 does the same in a plain page. A browser without scroll anchoring keeps `scrollY`, and the list moves by the height of the card (D-E06-52). Decidido por el orquestador; pendiente de revisión del responsable de producto.
8. An answer is late from the moment at which its screen is left, and not from some milliseconds later: `useAlive` ends in a layout effect. With the clean-up of `useEffect`, which Preact runs after the next screen is painted, a `not_found` that came in between was said of the next Carogotchi visited (D-E06-39).

## Requirement → where it is tested

«Browser» is `e2e/specs/clan.spec.ts`, whose tests carry the number of their requirement.

| E06-REQ  | Where                                                                                                |
| -------- | ---------------------------------------------------------------------------------------------------- |
| 01 to 03 | `clan-view.test.ts`, `access.test.ts`, `clan-view.unit.test.ts` of the contracts                     |
| 04, 05   | `clan-view.test.ts`, `page.test.ts` (05, of a visit)                                                 |
| 06       | `access.test.ts`, `clan-view.test.ts` (the two queries and the index)                                |
| 07       | `page.test.ts`, `access.test.ts`                                                                     |
| 08       | `page.test.ts`, `rules/test/helps.test.ts`                                                           |
| 09       | `data.unit.test.ts` of the content, `page.test.ts`                                                   |
| 10       | `page.test.ts`, `access.test.ts`                                                                     |
| 11 to 13 | `access.test.ts`, `visit-races.test.ts`, `entry/all-routes.test.ts`, `policy.unit.test.ts` of `http` |
| 14, 15   | `visit.test.ts`, `visit-races.test.ts`                                                               |
| 16       | `access.test.ts`                                                                                     |
| 17       | `schema.test.ts`, `node/sql-and-migrations.test.ts`                                                  |
| 18 to 26 | Browser                                                                                              |
| 89       | `visit.test.ts`, `visit-races.test.ts`                                                               |
| 90       | `schema.test.ts`, `node/visit-clean-up.test.ts`                                                      |

## Not testable here

- The first deploy to `preview` applies `0012`, with the `CHECK` of a column that is added.
- Two visits at the same instant on a deployed D1: local D1 is one process.
- The CPU of `GET /api/clan` with 120 Carogotchis (AD-97): only the panel of Cloudflare says it.
- The back of a real phone from a visit, and that the list is where it was.
- What a real screen reader says of the strip, of an unfolded Family and of the squares.
- That a child understands that the squares are uses that are left.
