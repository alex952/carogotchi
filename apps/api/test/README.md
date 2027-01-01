# Acceptance tests

Written from the requirements, without reading the implementation.

- `platform/` runs inside workerd against a local D1.
- `node/` scans sources, configuration, migrations and the CI workflow.
- `entry/` holds the tests of story 1.5. Its contracts are in [CONTRACTS-1.5.md](./CONTRACTS-1.5.md).
- `pin-session/` holds the tests of story 1.4. Its contracts are in [CONTRACTS-1.4.md](./CONTRACTS-1.4.md) and its helpers in `support/pin-session.ts`.
- `entry-notices/` holds the tests of story 1.7. Its contracts are in [CONTRACTS-1.7.md](./CONTRACTS-1.7.md) and its helpers in `support/entry-notices.ts`.
- The browser tests of story 1.7 are in `e2e/specs/entry-notices.spec.ts`, with their checks in
  `e2e/support/entry-notices.ts`. `node/weak-pin-single-rule.test.ts` looks for a second list.
- `clan-name/` holds the tests of story 1.8. Its contracts are in [CONTRACTS-1.8.md](./CONTRACTS-1.8.md).
  `support/invented-names.ts` gives the API tests their one set of invented names, and
  `node/no-built-in-names.test.ts` scans the tracked files for the names that used to be built in.
- `families/` is for the tests of story 1.2. Its contracts are in [CONTRACTS-1.2.md](./CONTRACTS-1.2.md) and
  its helpers in `support/families.ts`. `support/examples.ts` has a valid body for every route.
  Its slice A (entry and «Yo») has its steps in `support/entry-and-me.ts`, and its browser tests are
  in `e2e/specs/families.spec.ts`, with their steps in `e2e/support/families.ts`. They create the
  Family «Olivo Tres» in the local database and remove it afterwards.
  Its slice B (administration) is in `families/admin-*.test.ts`, with their steps in
  `support/admin.ts`, and in `e2e/specs/clan-admin.spec.ts`, with `e2e/support/clan-admin.ts`. Those
  browser tests create «Olivo Cuatro», «Olivo Cinco» and one Family of 24 letters, rename the Clan
  and undo it all afterwards. `families/unimplemented-routes.test.ts` checks which routes are left
  without logic.
- `members/` is for the tests of story 1.3. Its contracts are in [CONTRACTS-1.3.md](./CONTRACTS-1.3.md).
  Its slice A (add, rename and reset the PIN) has its steps in `support/members.ts`, and its browser
  tests are in `e2e/specs/members.spec.ts`, with `e2e/support/members.ts`. They create the Family
  «Olivo Siete» and one family admin in the Family of the clan admin, and remove them afterwards.
  Its slice B (retire, the list of retired Members and reactivate) has its steps in
  `support/retirement.ts`, and its browser tests are in `e2e/specs/retirement.spec.ts`, with
  `e2e/support/retirement.ts`. They create the Family «Olivo Ocho» and remove it afterwards.
- `clan-day/` holds the tests of the Clan day of story 2.1. Its contracts, those of the rules of care
  and the map from requirement to test are in
  [CONTRACTS-2.1.md](../../../packages/rules/test/CONTRACTS-2.1.md). The tests of the rules are in
  `packages/rules/test/`, with a seeded generator and a minute-by-minute reference in its `support/`.
  `node/care-rules-boundaries.test.ts` looks for Species ids in code and for anything impure in
  `packages/rules`.
- The content of `packages/content` is checked by `packages/content/src/data.unit.test.ts` and
  `packages/rules/test/content.test.ts`. Unit tests of the rules sit in
  `packages/rules/src/care.unit.test.ts`. `pnpm test` runs all of them.
- `adoption/` is for the tests of story 2.2. Its contracts are in [CONTRACTS-2.2.md](./CONTRACTS-2.2.md)
  and its seeds and calls in `support/carogotchis.ts`. Its steps are in `support/adoption.ts`, and
  `CONTRACTS-2.2.md` maps each requirement to its test. Its browser tests are in
  `e2e/specs/adoption.spec.ts`, with their steps in `e2e/support/adoption.ts`. Each runs on the
  Members of «Olivo Ocho», which it creates and removes. `node/activity-triggers-file.test.ts` and
  `node/receipt-clean-up.test.ts` read files.
- `care/` is for the tests of story 2.3. Its contracts are in [CONTRACTS-2.3.md](./CONTRACTS-2.3.md),
  with the map from requirement to test, and its steps in `support/care.ts`. Its browser tests are in
  `e2e/specs/care.spec.ts`, with their steps in `e2e/support/care.ts`. Each runs on the Members of
  «Olivo Diez», which it creates and removes.
- `growth-names/` is for the tests of story 2.4. Its contracts are in
  [CONTRACTS-2.4.md](./CONTRACTS-2.4.md) and its seeds and calls in `support/carogotchis.ts`. Its
  browser tests are in `e2e/specs/growth-names.spec.ts`, with the Family «Olivo Once».
- `care-retirement/` is for the tests of story 2.5. Its contracts are in
  [CONTRACTS-2.5.md](./CONTRACTS-2.5.md) and its calls in `support/retirement.ts` and
  `support/carogotchis.ts`. Its browser tests are in `e2e/specs/care-retirement.spec.ts`, with the
  Family «Olivo Trece».
- `metrics/` is for the tests of story 2.6. Its contracts are in [CONTRACTS-2.6.md](./CONTRACTS-2.6.md)
  and its weeks, seeds and calls in `support/metrics.ts`. Its browser tests are in
  `e2e/specs/metrics.spec.ts`, with the Family «Olivo Catorce».
- `node/art/` is for the tests of the generator of sprite sheets of stories 3.1 to 3.4: the format,
  the rules, the build and its check, the PNG and their weight, the layers, the Species, the tab
  icons and the contact sheet. Their contracts are in [CONTRACTS-3.1.md](./CONTRACTS-3.1.md),
  [CONTRACTS-3.2.md](./CONTRACTS-3.2.md), [CONTRACTS-3.3.md](./CONTRACTS-3.3.md) and
  [CONTRACTS-3.4.md](./CONTRACTS-3.4.md). They import `apps/web/scripts/art/index.ts`, the text art
  of `apps/web/art` and, for the tab icons, `apps/web/src/app/tab-icon-maps.ts`. The browser tests
  of the scene are in `e2e/specs/scene.spec.ts`, with the Family «Olivo Diecisiete», and those of
  story 3.2 also in `e2e/specs/scene-states.spec.ts`, with the Family «Olivo Dieciocho».
- `items/` is for the tests of story 4.1. Its contracts are in [CONTRACTS-4.1.md](./CONTRACTS-4.1.md),
  with the map from requirement to test, its seeds and calls in `support/items.ts` and its steps in
  `items/setup.ts`. The seeded Carogotchis come with the items of the day already won: a test about
  winning calls `forgetItemGrants`. The draw and the content are in `packages/rules/test/`
  (`pick.test.ts` and `items-content.test.ts`), the scans, the queue of messages and the icons in
  `node/item-ids.test.ts`, `node/toast-queue.test.ts` and `node/art/item-icons.test.ts`. Its browser
  tests are in `e2e/specs/backpack.spec.ts`, with their steps in `e2e/support/backpack.ts` and the
  Family «Olivo Diecinueve»; they count the seconds of the messages on a stopped clock.
  Those of story 4.2 are beside them: `use.test.ts`, `use-refusals.test.ts`, `use-retired-item.test.ts`,
  `spend.test.ts` and `use-races.test.ts`, with [CONTRACTS-4.2.md](./CONTRACTS-4.2.md); the effect of
  each item is in `packages/rules/test/item-effects.test.ts`. Its browser tests are in
  `e2e/specs/use-items.spec.ts`, with their steps in `e2e/support/use-items.ts` and the Family «Olivo
  Veinte», and its two tests of CI in `e2e/specs/backpack.spec.ts`.
- `collection/` is for the tests of story 5.1. Its contracts are in [CONTRACTS-5.1.md](./CONTRACTS-5.1.md),
  with the map from requirement to test, its seeds and calls in `support/carogotchis.ts` (`seedAdult`,
  `seedResting`, `seedInOrder`, `seedMany`) and its steps in `collection/setup.ts`. What `rest` and
  `come-home` have in common (the body, the receipt and the limit of the day) is in
  `both-commands.test.ts`. Resting as a rule is in `packages/rules/test/rest.test.ts` and, with random
  states, in `properties.test.ts`. Its browser tests are in `e2e/specs/collection.spec.ts`, with their
  steps in `e2e/support/collection.ts` and the Family «Olivo Veintiuno».
  Those of story 5.2 are in the same folder, with [CONTRACTS-5.2.md](./CONTRACTS-5.2.md):
  `streak.test.ts`, `eggs.test.ts`, `claim.test.ts`, `claim-races.test.ts`,
  `streak-reactivation.test.ts` and `rare-eggs.test.ts`. The streak as a rule is in
  `packages/rules/test/streak.test.ts`, and the draw of an egg in `pick.test.ts` beside it. Every
  seeded Carogotchi comes with the egg of its growth already granted and with the care of that day
  already counted: a test about eggs or streaks calls `forgetEvolveEgg`, `forgetStreak` or
  `seedStreak`. The kid of `carer` in `collection/setup.ts` has no streak and can care every day. Its
  browser tests are in `e2e/specs/eggs.spec.ts`, with `e2e/support/eggs.ts` and the Family «Olivo
  Veintidós»; `giveStreak` and `giveEggs` of `e2e/support/database.ts` stand for the days that no
  test waits.
  Those of story 5.3 are in the same folder (`carodex.test.ts`, `family-carodex.test.ts`,
  `new-species.test.ts` and the end of `retired-species.test.ts`) and in `metrics/`
  (`friendship-eggs.test.ts` and `rest-and-sickness.test.ts`), with
  [CONTRACTS-5.3.md](./CONTRACTS-5.3.md) and their steps in `support/carodex.ts`. Its browser tests are
  in `e2e/specs/carodex.spec.ts`, with `e2e/support/carodex.ts` and the Family «Olivo Veintitrés».
  `node/art/rarity-icons.test.ts` compares the signs of rarity with DESIGN.md. A browser test that
  hatches a first Carogotchi closes «¡Nueva especie!» with `closeNewSpecies` of
  `e2e/support/adoption.ts`; one that times the birth in Casa asks for `answerNotNew` before it.
- `social/` is for the tests of E06. The contracts of story 6.1 are in
  [CONTRACTS-6.1.md](./CONTRACTS-6.1.md), with the map from requirement to test, and its steps and
  checks in `support/social.ts`. `access.test.ts` has who may see and visit whom, with every role in
  two Families; the answers are compared as they are sent, because a schema would hide a key too many.
  Which help would be accepted, as a rule, is in `packages/rules/test/helps.test.ts`. The clean-up of
  visits is written once, in `support/visit-clean-up.ts`: `node/visit-clean-up.test.ts` looks for it in
  the documents and `social/schema.test.ts` runs it. `seedUsage` takes the type of use.
  `node/art/visit-icons.test.ts` compares the icons with DESIGN.md. Its browser tests are in
  `e2e/specs/clan.spec.ts`, with `e2e/support/social.ts` and the Families «Olivo Veinticinco» and
  «Olivo Veintiséis»; `giveUses` of `e2e/support/database.ts` stands for the uses already spent.
  Those of story 6.2 are in [CONTRACTS-6.2.md](./CONTRACTS-6.2.md), whose rules are numbered, and its
  browser tests in `e2e/specs/visit.spec.ts`, with the same Families. `sickHelps` of a `PetSeed` stands
  for the helps that one that is sick has had.
  `help-access.test.ts` has who may help whom, `help.test.ts` the answer and the batch, `help-limit.test.ts`
  the three of the day, `help-races.test.ts` what happens at once and `inv7.test.ts` every `POST` against
  the Carogotchi of another: a new route needs its row there. OKR-3 is in `metrics/cross-family.test.ts`,
  and the help as a rule in `packages/rules/test/relative.test.ts`.
  Those of story 6.3 are in [CONTRACTS-6.3.md](./CONTRACTS-6.3.md), whose rules go on from those of 6.2,
  and its browser tests in `e2e/specs/gifts-emotes.spec.ts`, with the same Families. `node/emotes.test.ts`
  checks that the six Emotes are the same in the contract, in the content and in the icons.
  `gift-access.test.ts` has who may give and send to whom, `gift.test.ts` which item fits, the answer and the
  batch, `emote.test.ts` those of an Emote, `gift-limit.test.ts` the limits of the day and the order of the
  refusals, `gift-races.test.ts` what happens at once and `retired-gift.test.ts` an item and an Emote that
  the content retires. A gift as a rule is in `packages/rules/test/gift.test.ts`. The id of a recovery has
  its instant: a test that heals the same one twice moves the clock.
  What the review and the QA of the epic changed is at the end of `CONTRACTS-6.3.md` (R127 to R132): that
  a relative never fills a meter is tested with the rules, `help.test.ts` and `gift.test.ts`, and the rest
  in `e2e/specs/visit-defects.spec.ts`.
- `friendship/` is for the tests of E07. The contracts of story 7.1 are in
  [CONTRACTS-7.1.md](./CONTRACTS-7.1.md), whose rules go on from those of E06, with the map from
  requirement to test. Its steps and seeds are in `support/friendship.ts`, and its browser tests in
  `e2e/specs/friendship.spec.ts`, with the Families of `e2e/support/social.ts`; `giveFriendship` of
  `e2e/support/database.ts` stands for the dates that a pair has had, and its steps in
  `e2e/support/friendship.ts`. The rules of a date are in `packages/rules/test/friendship.test.ts`.
  `date-access.test.ts` has who may have a date and with whom, `date.test.ts` the answer and the batch,
  `date-limit.test.ts` the one of the day and the order of the refusals, `date-races.test.ts` what happens
  at once and `page.test.ts` what a visit tells. `kept` does not read the pairs: a refusal of a date is
  checked with `expectRefusedAs`.
  The contracts of story 7.2, the eggs of friendship, are in [CONTRACTS-7.2.md](./CONTRACTS-7.2.md), whose
  rules go on from those of 7.1. A pair of `seedFriendship`, or of `giveFriendship` in the browser, has had
  the eggs of its points: a test about one that is behind says `milestones_granted`, or `milestones`.
  `eggs.test.ts` has when there is one, the batch, the facts and the answer; `eggs-species.test.ts` which
  Species, `eggs-races.test.ts` what happens at once, `eggs-backlog.test.ts` other figures of the content,
  which it replaces before it loads the app, and `eggs-home.test.ts` what comes after. `milestoneOf` of the
  support gives both rows and both facts of a milestone, whole. The pairs of Families are in
  `metrics/family-pairs.test.ts`. The schema of `friendships` is in `friendship/schema.test.ts` and the
  number of dates that the card says, in `node/dates-to-egg.test.ts`. In the browser, `prizeNamed` of
  `e2e/support/eggs.ts` gives the steps of a prize by its title.
- `wall/` is for the tests of E08. The contracts of story 8.1 are in
  [CONTRACTS-8.1.md](./CONTRACTS-8.1.md), whose rules go on from those of E07, with the map from
  requirement to test. Its seeds and reads are in `support/wall.ts`: `seedWallFact` saves any fact with
  the payload that the game would save. Its browser tests are in `e2e/specs/wall.spec.ts`; `giveFacts` of
  `e2e/support/database.ts` stands for what has happened on other days. That one is sick is in the Muro
  only while it is, so a fact of it needs a Carogotchi that is sick.
  `access.test.ts` has who may read it, what its query says and the log, `entries.test.ts` each type whole
  and what is never told, `pages.test.ts` the 30 days, the order and the cursor, `cursor.test.ts` that
  nobody writes a cursor of their own (`cursorAt` signs one as the server does), `scopes.test.ts` the two
  segments, `sickness.test.ts` that one only while it is, `names.test.ts` the names of now and who can be
  visited, `races.test.ts` what happens between two queries and between two pages, and `cost.test.ts` how
  many queries there are and by which index. `node/art/wall-icons.test.ts` looks for the five icons in every
  `*-maps.ts` of the web, with `node/art/wall-maps.ts`. The steps in the browser are in
  `e2e/support/wall.ts`; `forgetFacts` and `turnIntoEgg` of `e2e/support/database.ts` empty the Muro and
  take the name of an egg away once its facts are saved.
  The contracts of story 8.2, «Mientras no estabas», are in [CONTRACTS-8.2.md](./CONTRACTS-8.2.md), whose
  rules go on from those of 8.1. `seedMark` and `seedFriendshipEgg` of `support/wall.ts` seed what somebody
  has seen and an egg that waits for its date to tell of it. In the browser, a Member whose Carogotchi has
  been visited meets that screen before Casa: `markAsSeen` of `e2e/support/database.ts` keeps it out of a
  test that is about something else.
  `while-away-access.test.ts` has who may and in which order a body is refused, what nobody learns and the
  log, `while-away.test.ts` which facts are told, the 200, the people, how one's own are and the days,
  `while-away-dates-eggs.test.ts` to whom «Responder» goes, the dates and the eggs, `mark.test.ts` the mark
  and what happens at once, `while-away-cost.test.ts` how many queries there are and by which index, and
  `seen-schema.test.ts` its table. What they share is in `wall/while-away-setup.ts`: Iris returns, and Noa
  and Gil are of the other Family. `node/while-away.test.ts` has the pure functions of the web. The browser
  tests are in `e2e/specs/while-away.spec.ts`, with their steps in `e2e/support/while-away.ts`: `comeIn`
  goes as far as the PIN, and `enter` of `e2e/support/social.ts` calls `markAsSeen` by itself, as it waits
  for Casa. A test that reloads the page of an owner after something new calls it again.
  The contracts of story 8.3, the ranking, are in [CONTRACTS-8.3.md](./CONTRACTS-8.3.md), whose rules go on
  from those of 8.2. `seedPlayed` and `seedHistory` of `support/wall.ts` seed the days that somebody has
  played and a long history, `seedJoined` says when a Member arrived, and `rowsReadBy`, how many rows a
  query reads. Today never counts, and a Monday shows the week before. In the browser, `givePlayedDays` of
  `e2e/support/database.ts` counts the finished days of this week from the real one, and makes that Member
  arrive before it: one created today has no day that counts.
  `ranking-access.test.ts` has who may read it, the answer as it is sent, what nobody learns and the log,
  `ranking.test.ts` what is a played day, the score, who arrives, whoever is retired, which Families and
  their order, `ranking-week.test.ts` which week is shown and which of its days count, and
  `ranking-cost.test.ts` how many queries and rows there are, by which index, and what happens between its
  two reads. Those use `rankingStore` of `support/store-hooks.ts`: the ranking reads no Carogotchi, so
  `read` of `hookedStore` never runs in it. What they share is in `wall/ranking-setup.ts`.
  `node/ranking.test.ts` has the pure functions of the web. The browser tests are in
  `e2e/specs/ranking.spec.ts`, with their steps in `e2e/support/ranking.ts`: `serveRanking` changes the
  answer on its way to the page, so that they do not depend on the day.
- `node/install/` is for the tests of E09, which has no API. The contracts of story 9.1 are in
  [CONTRACTS-9.1.md](./CONTRACTS-9.1.md), whose rules go on from those of 8.3. The pure functions of the web
  are in `features/install/install-state.ts`. Chromium offers to install nothing in a test: in the browser,
  `e2e/support/install.ts` stands for the offer, for an iPhone and for the game opened from its icon, and
  the steps are in `e2e/specs/install.spec.ts`.
  The contracts of story 9.2, the service worker, are in [CONTRACTS-9.2.md](./CONTRACTS-9.2.md).
  `register-sw.test.ts` has when and how the page reloads, and `node/web-answers.test.ts`, that the web
  leaves out of every answer what it does not know.
  `worker-support.ts` runs the published code in Node with a browser that stands for the real one. What only
  a browser can tell is in `e2e/specs/service-worker.spec.ts`, with the deploys of
  `e2e/support/service-worker.ts`.
- `families/unimplemented-routes.test.ts` also fails for a route that turns every call away: a new one
  needs its body, or its query in a `GET`, in `support/examples.ts` and, for its `:id`, a target in the test. The routes that a story
  still has without logic are listed in `support/pending.ts`, which `social/inv7.test.ts` leaves out too.
- `support/seams.ts` is the only file that names implementation modules.
- `support/app.ts` builds the app with test secrets, a clock that only the test moves (`support/clock.ts`) and a fake limiter (`support/limiter.ts`).
- `support/sql.ts` splits a migration into its statements, triggers included.
- `support/database.ts` empties the domain tables and `support/seed.ts` inserts invented rows.
- `support/secrets.ts` holds the invented secrets, also used by `vitest.config.ts`.
- `support/browser.ts` keeps cookies between requests, `support/world.ts` seeds invented Families,
  `support/inspect.ts` reads D1 and recomputes the constructions of AD-27, and
  `support/store-hooks.ts` places a change between the read of a command and its batch.
- `node/seed-invented.test.ts` runs `pnpm seed:invented` in a temporary copy of `apps/api` with its
  own D1, and enters through the real Worker with what the command prints.
- The browser tests of story 1.5 are in `e2e/specs/entry.spec.ts`; their texts are all in
  `e2e/support/labels.ts`.
- The browser smoke test is in `e2e/specs/platform-smoke.spec.ts`.
- The browser tests of story 1.4 are in `e2e/specs/pin-session.spec.ts`, with their steps in
  `e2e/support/pin-session.ts`. `e2e/support/database.ts` changes the local D1 to start a wait,
  end it, expire sessions and add blocked profiles. They cannot run against a deployed environment.
- `pin-session/rate-limit.test.ts` drives the real Worker and the local simulation of the limiter
  binding, to check which address it counts by.

## Which browser tests run, and where

Pull-request CI runs `pnpm e2e:ci`: the tests tagged `@ci`, against the built output, on the
`mobile` project (the platform smoke spec on both), in three shards. Each shard starts from an empty
database, and locally each spec file does, so no spec file may rely on what another left behind.

`pnpm e2e` is the local gate of every pull request: every test on `mobile`, and on `desktop` the
platform smoke spec and the tests tagged `@desktop`. `pnpm e2e:all` runs every test on both, and so
does a run of the CI workflow by hand with `full`, against the built output. It is required before a
production release.

Tag a new test `{ tag: '@ci' }` when it is one of these:

- The one end-to-end happy path of a user journey (entry, «Soy nuevo», «Yo», «Salir», «Otra
  familia», each action of clan administration).
- A security or access regression: wrong PIN and lockout, expired session, a refused screen or
  command, history that reopens a step, a code that no longer works, a code or PIN left in the URL
  or in storage.
- A check of the platform, which only the built output can give.

Leave untagged: variants of validation and of wording, layout at 320 px or with text at 200 %,
reduced motion, focus details, cases with two tabs or windows and the offline band. Keep the subset
at about 40 to 60 tests.

One test of the offline band is tagged all the same, «la aplicación abre sin red y muestra la banda»
of story 9.2 (E09-REQ-39): that the game opens without a connection depends on the service worker, its
list and `_headers`, which only the built output has. `pnpm e2e` skips the rest of
`service-worker.spec.ts`. To run it, set `E2E_TARGET=preview` (`CONTRACTS-9.2.md`).

Tag a new test `@desktop` when its run on a wide window without touch can tell something that the one
on `mobile` cannot. In doubt, tag it:

- It measures the layout: sizes, places, what is in view, scroll or sideways scroll, text at 200 %.
  Also when it sets a window of its own, because only `mobile` has overlay scrollbars and a viewport
  of a phone.
- It uses forced colours.
- Its subject is the physical keyboard, the order of the focus or its ring, or the mouse.

## Not automatable locally – story 1.1

| Requirement     | What a person or a deployed environment must check            | Reason                                                                       |
| --------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| E01-REQ-02      | The account is on the Workers Free plan and the bill is 0 €   | Needs the Cloudflare account; only the bindings are tested                   |
| E01-REQ-01, 148 | `preview` serves the page and `/api/health`                   | Needs a real deploy                                                          |
| E01-REQ-03      | The gates really run when a pull request is opened or updated | Needs GitHub Actions; only the workflow text is tested                       |
| E01-REQ-04      | `preview` is deployed with a recreated D1                     | Needs a real CI run. Seeding invented data moved to story 1.5 as E01-REQ-151 |
| E01-REQ-05      | A pull request with a broken test is not deployed             | Needs a real CI run                                                          |
| E01-REQ-06      | CI applies the migrations to the remote D1 before the deploy  | Needs a real CI run                                                          |
| E01-REQ-40, 128 | Headers and Workers Logs in `preview`                         | Static asset headers and automatic logs are platform behaviour               |
| E01-REQ-121     | A serialisation conflict gives the same retryable error       | D1 runs batches one at a time and cannot produce one                         |
| E01-REQ-122     | `AppConfig` is built exactly once per Worker instance         | No observable seam; review the start-up code                                 |
| E01-REQ-124     | The real per-IP limiter exists on the Free plan and limits    | Needs the deployed binding; the limit itself is E01-REQ-33 (story 1.4)       |

## Deferred to a later story – story 1.5

| Requirement or behaviour                                                      | Story | Reason                                |
| ----------------------------------------------------------------------------- | ----- | ------------------------------------- |
| `pin_locked` of login, the waits and the block (E01-REQ-28 to 31, 84, 86, 87) | 1.4   | Design, «Límite entre 1.5 y 1.4»      |
| `pin_too_weak` of choose PIN (E01-REQ-25)                                     | 1.4   | Same                                  |
| Session expiry and `X-Refresh: auto` (E01-REQ-34, 54, 55, 85)                 | 1.4   | Same                                  |
| The real limit per IP address; only the answer to a refusal is tested here    | 1.4   | E01-REQ-33, 124                       |
| Security record of the operator rescue (E01-REQ-75)                           | 1.4   | Its table arrives with migration 0003 |

## Not automatable locally – story 1.5

| Requirement | What a person or a deployed environment must check                           | Reason                                                                          |
| ----------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| E01-REQ-144 | `AUTH_PEPPER` is only in the Worker secrets and in a password manager        | Only D1 and `wrangler.jsonc` are tested                                         |
| E01-REQ-145 | The comparison really takes constant time                                    | Only the use of `crypto.subtle.verify` is tested; timing is not measurable here |
| E01-REQ-151 | `preview` holds invented data after the operator seeds it, and no real data  | The command is tested locally; on `preview` bootstrap and seeding are manual    |
| E01-REQ-39  | The screens on a real phone, in portrait, including iOS                      | `__Host-` cookies do not work over plain http in WebKit                         |
| E01-REQ-96  | WCAG 2.2 AA as a whole: screen reader, contrast of every pair, text at 200 % | Only keyboard, size, names, focus ring and motion of the entry flow are tested  |
| E01-REQ-95  | The screens look like `DESIGN.md` and the avatars use its palette            | Only the PIN keys are measured                                                  |

## Deferred to a later story – story 1.4

| Requirement or behaviour                            | Story | Reason     |
| --------------------------------------------------- | ----- | ---------- |
| Cleanup of expired sessions and old security events | 1.6   | E01-REQ-80 |

## Not automatable locally – story 1.4

| Requirement        | What a person or a deployed environment must check                                       | Reason                                                                          |
| ------------------ | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| E01-REQ-33, 124    | The Cloudflare limiter exists on the Free plan and limits per IP address                 | Locally it is a simulation; the real one is approximate and counts per location |
| E01-REQ-02         | The limiter adds no cost                                                                 | Needs the Cloudflare account                                                    |
| E01-REQ-32         | Attempts from several places at once are each counted on a deployed D1                   | Local D1 is one process                                                         |
| E01-REQ-36         | An open screen notices an expired session when a person comes back to it on a real phone | The browser tests simulate visibility, focus and reconnection                   |
| E01-REQ-34, 54, 88 | Sessions on real phones and on Safari over `preview`                                     | `__Host-` cookies do not work over plain http in WebKit                         |
| E01-REQ-97         | A screen reader announces the wait, the block and the weak PIN                           | Only the live region and the disabled state are checked                         |

## Not automatable locally – story 1.7

| Requirement           | What a person or a deployed environment must check                                                | Reason                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| E01-REQ-154, 157      | On a phone on `preview`, the third wrong PIN says how many are left and `1234` is refused at once | `__Host-` cookies do not work over plain http in WebKit                         |
| E01-REQ-155           | The line on a real phone after a session expired on its own                                       | The browser tests change the local database and simulate the return to the app  |
| E01-REQ-159           | The crossed-out signal icon is understood without reading                                         | A person judges the drawing; only its presence and `aria-hidden` are tested     |
| E01-REQ-159           | The band on a real phone that loses its connection                                                | The browser tests simulate it                                                   |
| E01-REQ-154, 155, 156 | A screen reader announces the new messages                                                        | Only the live region of the warning is checked                                  |
| E01-REQ-158           | The rule of the web has no second list written another way                                        | The scan looks for quoted common PINs; a review of the code settles it          |
| E01-REQ-160           | Nothing looks dimmed                                                                              | Opacity, filters and covering elements are tested, not colours of every element |

## Deferred to a later story – story 1.7

| Requirement or behaviour                              | Story | Reason                                   |
| ----------------------------------------------------- | ----- | ---------------------------------------- |
| E01-REQ-161, a session deleted by the weekly clean-up | 1.6   | Only the deleted row it leaves is tested |

## Covered later – story 1.8

| Requirement or behaviour                              | Where | How                                                                       |
| ----------------------------------------------------- | ----- | ------------------------------------------------------------------------- |
| E01-REQ-166, the name of a Carogotchi through a route | E02   | `hatch` and `rename` use the shared schema of names (stories 2.2 and 2.4) |

## Not automatable locally – story 1.8

| Requirement | What a person must check                                                   | Reason                                                                                     |
| ----------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| E01-REQ-165 | No other built-in name of a Clan or a Family is in the sources or the diff | A test only knows the earlier names; two different names answered unchanged cover the rest |
| E01-REQ-165 | Seed data, tests and examples use invented names only                      | A test cannot tell an invented name from a real one                                        |

## Not automatable locally – story 1.2, slice A

| Requirement    | What a person or a deployed environment must check                                     | Reason                                                                          |
| -------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| E01-REQ-47, 57 | «Soy nuevo» and «Otra familia» with two real phones, one of them on Safari (`preview`) | `__Host-` cookies do not work over plain http in WebKit                         |
| E01-REQ-132    | A real shared device stays shared after «Otra familia» and the code again              | Time and cookies of a real browser over days                                    |
| E01-REQ-51     | Simultaneous creations for the last place on a deployed D1                             | Local D1 is one process                                                         |
| E01-REQ-61     | The preference is kept by a real phone browser and nowhere on the server               | Only `localStorage` and the absence of requests are tested                      |
| E01-REQ-104    | Nothing moves on a real phone with the system setting                                  | Only running animations and transitions of the document are tested              |
| E01-REQ-58, 59 | A screen reader announces the avatar chooser, the switch and the new messages          | Only roles, names, states and focus are tested                                  |
| E01-REQ-58     | The new screens look like `DESIGN.md`                                                  | Only fonts, wrapping, figures, the disabled style and messages in view are read |

## Not automatable locally – story 1.2, slice B

| Requirement    | What a person or a deployed environment must check                             | Reason                                              |
| -------------- | ------------------------------------------------------------------------------ | --------------------------------------------------- |
| E01-REQ-42     | «Copiar» puts the code on the clipboard of a real phone, Safari included       | Only Chromium with the permission granted is tested |
| E01-REQ-43, 44 | Two real phones: the old one stays after «Emitir otro» and goes after «Anular» | Browser contexts stand in for phones                |
| E01-REQ-44, 53 | Commands at the same instant on a deployed D1                                  | Local D1 is one process                             |
| E01-REQ-146    | Workers Logs of `preview` hold no code or name                                 | Only the console of the local Worker is read        |
| E01-REQ-101    | A screen reader announces the dialog and its sentence                          | Only the role, the text and the focus are tested    |

## Deferred – story 1.2

| Requirement or behaviour                 | Where | Reason         |
| ---------------------------------------- | ----- | -------------- |
| Cleanup of expired sessions (E01-REQ-80) | 1.6   | Same as before |

## Not automatable locally – story 1.3, slice A

| Requirement    | What a person or a deployed environment must check                                        | Reason                                            |
| -------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------- |
| E01-REQ-63, 65 | On two real phones on `preview`: add a child, reset their PIN, and the child enters       | `__Host-` cookies do not work over plain http     |
| E01-REQ-63     | Simultaneous additions for the last place on a deployed D1                                | Local D1 is one process                           |
| E01-REQ-63, 65 | The temporary PIN is not kept by the real phone (app switcher, back-forward cache of iOS) | Only the page, history and storage of Chromium    |
| E01-REQ-147    | Workers Logs of `preview` hold no name or PIN                                             | Only the console of the test Worker is read       |
| E01-REQ-96     | A screen reader announces the card, the dialog, the messages and the four digits          | Only roles, names, states and focus are tested    |
| E01-REQ-95     | The new screens look like `DESIGN.md`                                                     | Only the display font, the figures and the layout |

## Not automatable locally – story 1.3, slice B

| Requirement      | What a person or a deployed environment must check                                        | Reason                                           |
| ---------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------ |
| E01-REQ-137      | A real phone of a retired Member goes to «Elegir perfil» when it comes back to the game   | The browser tests simulate the return to the app |
| E01-REQ-71, 106  | On two real phones on `preview`: reactivate, and the Member enters with the temporary PIN | `__Host-` cookies do not work over plain http    |
| E01-REQ-135, 136 | Retiring against an entry, and two reactivations, at the same instant on a deployed D1    | Local D1 is one process                          |
| E01-REQ-147      | Workers Logs of `preview` hold no name or PIN                                             | Only the console of the test Worker is read      |
| E01-REQ-96       | A screen reader announces the question about the code, the list and the new messages      | Only roles, names, states and focus are tested   |
| E01-REQ-95, 113  | The list and the avatars of the retired Members look like `DESIGN.md`                     | The drawing of each avatar is not checked        |

## Not automatable locally – story 2.1

| Requirement | What a person or a deployed environment must check           | Reason                                                |
| ----------- | ------------------------------------------------------------ | ----------------------------------------------------- |
| E02-REQ-27  | A pull request that breaks a test of `rules` is not deployed | Needs a real CI run; only the workflow text is tested |
| E02-REQ-23  | No published content id is removed from the list or reused   | A test cannot stop somebody shortening its own list   |

## Not automatable locally – story 2.2

| Requirement    | What a person or a deployed environment must check                      | Reason                                                  |
| -------------- | ----------------------------------------------------------------------- | ------------------------------------------------------- |
| E02-REQ-28, 29 | The first deploy to `preview` applies the migrations, triggers included | A remote D1 needs a real deploy                         |
| E02-REQ-60     | UJ-1 on a real phone, Safari included                                   | `__Host-` cookies do not work over plain http in WebKit |
| E02-REQ-35     | The weekly job runs the clean-up                                        | It belongs to E01 story 1.6                             |
| E02-REQ-57     | A screen reader announces the meter, the reasons and the greeting       | Only roles, names and the live region are checked       |
| E02-REQ-58, 59 | The screens and the birth look like `DESIGN.md`                         | Only colours, stillness and sizes are checked           |
| Race table     | Two batches at once on a deployed D1                                    | Local D1 is one process                                 |

## Not automatable locally – story 2.3

| Requirement | What a person or a deployed environment must check                  | Reason                                               |
| ----------- | ------------------------------------------------------------------- | ---------------------------------------------------- |
| E02-REQ-79  | A day without a visit on `preview` lowers 4320, 2880, 4320 and 2880 | Needs 24 real hours                                  |
| E02-REQ-84  | The icon of the action beside the drawing                           | No document gives it a name                          |
| E02-REQ-87  | A child tells the four states apart                                 | A person judges the drawing                          |
| E02-REQ-89  | A screen reader announces the meters, reasons and results           | Only roles, names and the live region are checked    |
| E02-REQ-93  | No text blames anybody                                              | Only a list of expressions is searched on one screen |

## Not automatable locally – story 2.4

| Requirement        | What a person or a deployed environment must check            | Reason                                     |
| ------------------ | ------------------------------------------------------------- | ------------------------------------------ |
| E02-REQ-106        | The growth reads well and the adult looks grown               | A person judges the drawing                |
| E02-REQ-107 to 109 | The bottom sheet on a real phone with its on-screen keyboard  | No keyboard covers the window in the tests |
| E02-REQ-104 to 109 | A screen reader announces the sheet, the list and the results | Only roles, names and focus are tested     |

## Not automatable locally – story 2.5

| Requirement | What a person or a deployed environment must check | Reason                  |
| ----------- | -------------------------------------------------- | ----------------------- |
| E02-REQ-121 | A real batch at the same instant on a deployed D1  | Local D1 is one process |

## Not automatable locally – story 2.6

| Requirement      | What a person or a deployed environment must check                                 | Reason                                                                      |
| ---------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| E02-REQ-132      | The figures of a closed week of the real server in a browser                       | No week has closed yet and no browser test controls the clock of the server |
| E02-REQ-131      | A request takes at most 10 ms of CPU                                               | Only the panel of Cloudflare says it                                        |
| E02-REQ-134      | A person sets `openingDay` before the game opens                                   | A step of a person                                                          |
| E02-REQ-132, 133 | A screen reader says the new week, and the screen on a real phone, Safari included | Only the live region, the roles and the layout in Chromium are tested       |

## Not automatable locally – story 4.1

| Requirement    | What a person or a deployed environment must check                | Reason                                                                |
| -------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------- |
| E04-REQ-27     | The drawings are original and say what they are                   | A person judges them on the contact sheet (D-E04-19)                  |
| E04-REQ-24, 26 | A screen reader says two messages in a row, and the tab with news | Only roles, names and the live region are checked                     |
| E04-REQ-21     | The bar over the safe area of a real phone                        | The tests have no safe area                                           |
| E04-REQ-14     | Two batches at the same instant on a deployed D1                  | Local D1 is one process                                               |
| E04-REQ-27     | The page paints «?» for an item of the content without a drawing  | Every item of the content has one: only the map of the box is checked |

## Not automatable locally – story 4.2

| Requirement    | What a person or a deployed environment must check                     | Reason                                          |
| -------------- | ---------------------------------------------------------------------- | ----------------------------------------------- |
| E04-REQ-57     | On a real phone on `preview`: an item is won, used and its effect seen | `__Host-` cookies do not work over plain http   |
| E04-REQ-50, 52 | A screen reader says the reason in the sheet, and the message after it | Only the live regions and the focus are checked |
| E04-REQ-42     | Two batches at the same instant on a deployed D1                       | Local D1 is one process                         |

## Not automatable locally – story 5.1

| Requirement        | What a person or a deployed environment must check                        | Reason                                                      |
| ------------------ | ------------------------------------------------------------------------- | ----------------------------------------------------------- |
| E05-REQ-01         | The first deploy to `preview` applies the check between columns of `0010` | A remote D1 needs a real deploy                             |
| E05-REQ-13, 14, 77 | Two batches at the same instant on a deployed D1                          | Local D1 is one process; only `members.version` is asserted |
| E05-REQ-18 to 20   | A screen reader says what the sheet «Todos» and its question say          | Only roles, names, live regions and the focus are checked   |
| E05-REQ-02         | Three at home is the right number for a child                             | People tell, in the first weeks                             |

## Not automatable locally – story 5.2

| Requirement    | What a person or a deployed environment must check                           | Reason                                                                                  |
| -------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| E05-REQ-54     | The third day in a row on `preview` gives an egg, after two seeded past days | Needs a real deploy; the two days are written by hand (D-E05-43, revised on 2026-12-30) |
| E05-REQ-45     | Two batches at the same instant on a deployed D1                             | Local D1 is one process; only `members.version` is asserted                             |
| E05-REQ-47     | A screen reader says the prize as it opens with the focus on a button        | Only roles, names and the focus are checked                                             |
| E05-REQ-47     | The back of a real phone goes where the screens say                          | Playwright does not skip an entry that a page added alone                               |
| E05-REQ-20     | The badge of one that rests is understood                                    | Tests only tell it from the other badges (D-E05-48)                                     |
| E05-REQ-27, 29 | The chances of each Species feel right to a child                            | People tell, in the first weeks                                                         |

## Not automatable locally – story 5.3

| Requirement | What a person or a deployed environment must check                          | Reason                                                                                              |
| ----------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| E05-REQ-66  | The star and the hearts are original and are understood                     | Approved on the contact sheet on 2026-12-29 (D-E05-42); that a child understands them is for people |
| E05-REQ-72  | A screen reader says the segments, a card with its description and the news | Only roles, names, descriptions and the focus are checked                                           |
| E05-REQ-56  | Two hatchings at the same instant on a deployed D1                          | Local D1 is one process                                                                             |
| E05-REQ-71  | In a browser, a Species that the content has retired hatches                | None is retired: the page is served one that is, with the real answer of the API                    |

## Not automatable locally – story 6.1

| Requirement    | What a person or a deployed environment must check                       | Reason                                                       |
| -------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------ |
| E06-REQ-17     | The first deploy to `preview` applies the `CHECK` of the added column    | A remote D1 needs a real deploy                              |
| E06-REQ-15, 89 | Two visits at the same instant on a deployed D1                          | Local D1 is one process                                      |
| E06-REQ-06     | The CPU of `GET /api/clan` with 120 Carogotchis (AD-97)                  | Only the panel of Cloudflare says it                         |
| E06-REQ-20     | The back of a real phone from a visit, and that the list is where it was | Only the back of Chromium and «Atrás» are tested             |
| E06-REQ-24     | A screen reader says the strip, an unfolded Family and the squares       | Only roles, names, `aria-expanded` and the focus are checked |
| E06-REQ-23     | The squares and the arrow with the system colours of a real device       | The tests emulate forced colours and compare computed styles |
| E06-REQ-23     | A child understands that the squares are uses that are left              | People tell, in the first weeks                              |

## Not automatable locally – story 6.2

| Requirement    | What a person or a deployed environment must check                            | Reason                                                          |
| -------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------- |
| E06-REQ-61     | Two phones of different Families: one helps, and the owner sees it in Casa    | `__Host-` cookies do not work over plain http in WebKit         |
| E06-REQ-59     | Ten helps at the same instant on a deployed D1                                | Local D1 is one process                                         |
| E06-REQ-44     | The CPU of a help and the rows that it writes (AD-97)                         | Only the panel of Cloudflare says it                            |
| E06-REQ-53, 54 | A screen reader says a button that is spent, and what comes of a help         | Only roles, names, `aria-disabled` and the live region are read |
| E06-REQ-55     | Whether a family misses knowing how many helps are left to heal it (D-E06-36) | People tell, in the test with two phones                        |

## Not automatable locally – story 6.3

| Requirement    | What a person or a deployed environment must check                         | Reason                                                              |
| -------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| E06-REQ-87     | Gifts and Emotes at the same instant on a deployed D1                      | Local D1 is one process                                             |
| E06-REQ-71, 76 | The CPU of a gift and of an Emote, and the rows that they write (AD-97)    | Only the panel of Cloudflare says it                                |
| E06-REQ-80, 83 | Both sheets on a real phone, Safari included, and the back of the system   | `__Host-` cookies do not work over plain http in WebKit             |
| E06-REQ-80, 82 | A screen reader says both sheets, a row that cannot be given and why       | Only roles, names, `aria-disabled`, live regions and focus are read |
| E06-REQ-84     | Whether a family misses knowing who gave a toy or sent an Emote, until E08 | People tell, in the first weeks                                     |

## Not automatable locally – story 8.1

| Requirement    | What a person or a deployed environment must check                                         | Reason                                                |
| -------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| E08-REQ-15     | The CPU of the first page of the Clan with 120 Carogotchis, and the rows it reads (AD-116) | Only the panel of Cloudflare says it                  |
| E08-REQ-15     | `0014` is applied to a D1 that already has facts                                           | A remote D1 needs a real deploy                       |
| E08-REQ-21     | The five icons are understood (UXQ-131)                                                    | The product owner approved them (D-E08-27)            |
| E08-REQ-22, 27 | A screen reader says the list, and the back of a real phone from a visit                   | Only roles, names and the back of Chromium are tested |
| E08-REQ-10     | Whether a family misses a sickness that is gone once it is healed (D-E08-16)               | People tell, in the first weeks                       |

## Not automatable locally – story 8.2

| Requirement    | What a person or a deployed environment must check                                    | Reason                                         |
| -------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------- |
| E08-REQ-53     | With two phones, one helps and the other sees it on coming back the next day          | A person                                       |
| E08-REQ-30     | `0015` is applied to a deployed D1                                                    | A remote D1 needs a real deploy                |
| E08-REQ-39     | Two marks at the same instant on a deployed D1                                        | Local D1 is one process                        |
| E08-REQ-70     | An app left open for days, with the phone asleep, asks for the summary                | The tests move the clock of the page           |
| E08-REQ-43, 48 | What a real screen reader says of each step, and the back of a real phone, Safari too | Only roles, names, focus and Chromium are read |

## Not automatable locally – story 8.3

| Requirement | What a person or a deployed environment must check                                                                  | Reason                               |
| ----------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| E08-REQ-73  | The rows and the CPU of the ranking on a deployed D1                                                                | Only the panel of Cloudflare says it |
| E08-REQ-72  | `0016` is applied to a D1 that already has facts                                                                    | A remote D1 needs a real deploy      |
| E08-REQ-64  | What a real screen reader says of a list without its own numbers                                                    | Only roles, names and texts are read |
| E08-REQ-63  | A child understands the bars, that today is counted tomorrow and «La semana pasada», and no Family feels pointed at | People tell, in the first weeks      |
