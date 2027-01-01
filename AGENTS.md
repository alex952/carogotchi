<!-- Verified 2026-12-27 against fc6d382. -->

# Caromagotchi

Private web game for one extended family (a "clan"): collectable pixel-art pets (Carogotchis). pnpm workspace in TypeScript with a Preact web app, a Hono API on one Cloudflare Worker with D1 and shared contracts in `packages/`. Planning lives in `_bmad-output/initiative-caromagotchi/`.

## Policy

- Work in one worktree per task, never in the main checkout. Every worktree must show in the Orca UI (skill `orca-cli`). Either create it with Orca from the main checkout – `orca worktree create --name <task> --base-branch origin/main --branch <branch> --parent-worktree active --json`, which places it under `~/orca/workspaces/caromagotchi/<task>` – or create it anywhere with `git worktree add` (for example under `.claude/worktrees/`) and then name and attach it: `orca worktree set --worktree path:<absolute path> --display-name <task> --parent-worktree id:<repoId>::<main checkout path> --json`. This repository shows non-Orca worktrees in Orca (`orca repo set --external-worktree-visibility show`). Base new work on `origin/main`: the local `main` of the main checkout may be behind.
- Planning documents are the source of truth. Never edit them to fit an implementation: escalate the mismatch.
- Product documents and UI text are in Spanish. Code identifiers and comments are in English with UK spelling.
- In prose, use no em dashes and no Oxford commas.
- Never log or store personal data beyond what AD-16 allows: no bodies, cookies, names, PINs, family codes, IP addresses or `User-Agent`. Tests and `preview` use invented data only.
- Use only invented names in code, tests, seed data, examples and documents: no real family or personal names, surnames in fixtures included. The examples use the Clan «Los Olivos» and the Families «Olivo Uno» and «Olivo Dos», which the tests import from `apps/api/test/support/invented-names.ts` and `e2e/support/invented-names.ts`. `pnpm seed:invented` keeps its own invented Families. The game has no built-in Clan or Family name.
- Migrations in `apps/api/migrations/` only add (AD-19). Removing or renaming takes two deploys.
- Opening or updating a pull request from this repository empties the shared `preview` database and redeploys `preview` once the gates pass (`.github/workflows/ci.yml`).

## Where things are

- Any architecture, API, data or module boundary change: `_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/arch-spine-caromagotchi.md` (AD-n decisions, consistency conventions).
- E01 routes, tables, permissions or secrets: `_bmad-output/initiative-caromagotchi/tickets/epic-entrar-en-el-clan/arch-epic-entrar-en-el-clan/` (design is `final`; shapes in `contract.yaml`).
- Scope or behaviour: `_bmad-output/initiative-caromagotchi/prd-caromagotchi/prd-caromagotchi.md`.
- UI components, colours or type: `_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/DESIGN.md`.
- Screens, flows, states or Spanish copy: `_bmad-output/initiative-caromagotchi/ux-system-caromagotchi/EXPERIENCE.md` and `mockups/` beside it.
- Hosting or portability to AWS: `_bmad-output/initiative-caromagotchi/arch-spine-caromagotchi/decision-record-hosting-caromagotchi.md`.
- Starting or closing an epic or story: `docs/process/epic-loop.md`. Steps only a person can do are queued in `docs/process/pasos-humanos.md`.
  - A contracts-first commit comes before the two tracks split. The test track works in its own worktree and never reads implementation source. Each track formats only its own files. One commit per story.
  - From E08, `pnpm e2e` runs at the end of convergence, of the fix pass and of the simplify pass, and only the affected spec files while iterating; contracts commits run `e2e:ci` only. Never wait for a process with a shell loop on `pgrep` or `grep`. Details in «Cuándo se ejecutan las pruebas de navegador» of the loop.
  - No provisional answers to product questions: batch them for the product owner. Only one agent at a time edits the coupled planning documents (PRD, UX system, architecture spine, epic design).
- Pixel art, sprite sheets or the pet scene (E03): `_bmad-output/initiative-caromagotchi/tickets/epic-escena-pixel-art/arch-epic-escena-pixel-art/`; what was pinned during the build is in `apps/api/test/CONTRACTS-3.1.md` to `CONTRACTS-3.4.md`.
- Writing API tests: `apps/api/test/README.md`.
- Care rules or game content (E02): `_bmad-output/initiative-caromagotchi/tickets/epic-cuidar-un-carogotchi/arch-epic-cuidar-un-carogotchi/`.
- Several Carogotchis, resting, streaks, eggs, rarity or the Carodex (E05): `_bmad-output/initiative-caromagotchi/tickets/epic-coleccion-y-carodex/arch-epic-coleccion-y-carodex/`; what was pinned and ruled during the build is in `apps/api/test/CONTRACTS-5.1.md` to `CONTRACTS-5.3.md`.
- The Clan, visits, helps, gifts, Emotes or the limits of the day (E06): `_bmad-output/initiative-caromagotchi/tickets/epic-visitar-y-ayudar/arch-epic-visitar-y-ayudar/`; what was pinned for each story is in `apps/api/test/CONTRACTS-6.1.md` to `CONTRACTS-6.3.md`.
- Friendship, Citas (dates) or friendship eggs (E07): `_bmad-output/initiative-caromagotchi/tickets/epic-amistad-entre-carogotchis/arch-epic-amistad-entre-carogotchis/`; what was pinned and ruled during the build is in `apps/api/test/CONTRACTS-7.1.md` and `CONTRACTS-7.2.md`.
- The Muro, «Mientras no estabas» or the ranking (E08): `_bmad-output/initiative-caromagotchi/tickets/epic-vida-del-clan/arch-epic-vida-del-clan/`; what was pinned for each story is in `apps/api/test/CONTRACTS-8.1.md` to `CONTRACTS-8.3.md`. The ranking is of `apps/api/src/features/metrics/` (`ranking.ts`, `weeks.ts`) and, in the web, the third segment of `apps/web/src/features/wall/`.
- Installing the game, its icon or the service worker (E09): `_bmad-output/initiative-caromagotchi/tickets/epic-caromagotchi-instalable/arch-epic-caromagotchi-instalable/`; what was pinned for story 9.1 is in `apps/api/test/CONTRACTS-9.1.md`. Story 9.2 (the service worker, opening without connection, the silent reload) is not built.
- Acceptance tests of the rules and the content: `packages/rules/test/` (notes and pinned behaviour in `CONTRACTS-2.1.md`); those of the Clan day: `apps/api/test/clan-day/`. Unit tests sit beside the code (`*.unit.test.ts`).
- Tickets: the tree is `_bmad-output/initiative-caromagotchi/tickets/`. Query it from the repo root with `uv run _bmad/method/scripts/tickets.py --project-root . status` (also `next` and `trace`).

## Running and verifying

- Node 24 (`.node-version`) and the pnpm version pinned in `package.json`.
- Gates: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm art:check`, `pnpm e2e` (dev server: every browser test on `mobile`, and on `desktop` the platform smoke spec and the tests tagged `@desktop`). Before a production release (story 1.6), also `pnpm e2e:all`: every test on both projects. `pnpm e2e:preview` is `pnpm e2e` against the built output.
- `pnpm art:build` writes `apps/web/public/sprites/`, `apps/web/public/icons/` (the icon of the app) and `apps/web/src/scene/manifest.ts` from the text maps in `apps/web/art/`, removes from the two folders what it does not generate, and `pnpm art:sheet` writes `docs/art/hoja-de-contacto.png`. Generated files are never edited by hand: after a merge that touches them, run `pnpm art:build`.
- Pull-request CI runs `lint`, `typecheck`, `test` and `art:check` in one job and `pnpm e2e:ci` (the browser tests tagged `@ci`, against the built output) in three shards, each from its own empty database, so no spec file may rely on what another left behind. `pnpm e2e` is a local gate of every pull request; running the CI workflow by hand with `full` runs every test on both projects against the built output. When to tag a test `@ci` or `@desktop`: `apps/api/test/README.md`.
- `pnpm test` runs the Vitest suites of `apps/api`, `packages/contracts`, `packages/rules` and `packages/content`; it does not include Playwright. CI runs it before it deploys.
- `pnpm typecheck` first regenerates `apps/api/worker-configuration.d.ts` (ignored by git) from `apps/api/wrangler.jsonc`.
- `pnpm dev` applies local D1 migrations and serves page and API on `http://localhost:5173`.
- To serve or run browser tests in two worktrees at once, give one of them ports of its own: `CARO_DEV_PORT` (5173 by default) and `CARO_PREVIEW_PORT` (4173), exported in the shell or written in `.env.local` at the root of the worktree, which git ignores. The Vite and Playwright configurations read both through `apps/web/local-ports.ts`, and the local `PUBLIC_ORIGIN` follows them. Wherever this file says 5173 or 4173, read the port of the worktree. Each worktree already has its own local D1 (`apps/api/.wrangler`).
- `pnpm dev` and `pnpm preview` first copy `apps/api/.dev.vars.example` (invented secrets) to `apps/api/.dev.vars` if that file does not exist.
- Outside CI, `pnpm e2e` and `pnpm e2e:preview` run the spec files in parallel, 4 at a time (`E2E_WORKERS` changes it). `e2e/serve-workers.ts` gives each worker a server on a port of its own, from the one after `CARO_DEV_PORT` or `CARO_PREVIEW_PORT` (5174 to 5177, 4174 to 4177), and a new local D1 in `e2e/.wrangler/`, emptied before each spec file. They use neither the server nor the database of `pnpm dev`. The tests of one file run one at a time. Spec files import `test` from `e2e/support/test.ts`, not from `@playwright/test`: without it a worker talks to the server of another.
- `pnpm e2e:ci`, and any browser run in CI, has one worker, on the server of `pnpm preview` and the usual local D1.
- `pnpm seed:invented --local` adds invented Families and Members to the local D1 once a Clan exists (`POST /api/operator/bootstrap`, token in `apps/api/.dev.vars`). The only other accepted target is `--env preview --remote`.
- `pnpm e2e:preview` builds once, serves the output and tests that. Only the built output applies `apps/web/public/_headers`, so only `e2e:preview` and `e2e:ci` check the page's production CSP. No browser run against the built output reuses a running server: stop whatever listens on 4173 before `pnpm e2e:ci`.
- `pnpm format` rewrites every file in scope, tests included. Do not run it while another agent is editing.

## Conventions that differ from defaults

- `packages/rules` (the rules of care) is pure: no I/O, clock, randomness, locale, time zone or runtime dependencies. Instants and figures arrive as parameters. Biome refuses `Date` and `Intl` in its `src`; `apps/api/test/node/care-rules-boundaries.test.ts` scans for the rest. The Clan day, which needs `Intl`, is in `apps/api/src/features/activity/clan-day.ts`.
- Game figures and the Clan's time zone are JSON in `packages/content/src` (`care.json`, `clan.json`, `species/*.json`): change the JSON, not the code. Strict Zod schemas beside them reject unknown keys, and importing `@caromagotchi/content/data` parses them. No code names a Species id, apart from the JSON imports in `species.ts`. A published id is retired with `retired: true`, never removed or reused. The web takes the names and the rarity of the Species from `@caromagotchi/content/species` and what a date gives from `@caromagotchi/content/friendship`, never from `content/data`.
- Only `features/grants` writes `grants`, only `features/collection` writes `streaks` and only `features/friendship/date.ts` writes `friendships`. Of `care`, `collection` imports only `care/queries.ts`, and `features/friendship/queries.ts` imports nothing of `social`, `care` nor `collection`: anything else closes a circle. Only `features/activity/seen.ts` writes `activity_seen`; `features/activity` imports no other module of `features`, and nothing imports `features/wall`, which only composes reads.
- A guard that counts who is at home (`carogotchisAtHomeBelow`, `nonEggAtHomeAtLeast`) goes with `bumpMember` in the same batch (AD-75). Local D1 runs one batch at a time, so no race test shows that it is missing: assert that `members.version` goes up by 1.
- Cloudflare APIs and types are imported only in `apps/api/src/platform/cloudflare/`, build config and tests. Biome enforces the imports (AD-22).
- No platform types in `packages/*`, `apps/api/src/http`, `features` or `store`. Use standard web APIs there.
- Reach the database only through `query` and `commitBatch` with named guards. Never write to `batch_guard` outside the D1 adapter.
- Build one Zod-validated `AppConfig` in `platform`. Nothing else reads `env` or `process.env`.
- Every `POST` from the web goes through `apps/web/src/app/api-client.ts`; `fetch` is denied elsewhere in `apps/web/src`.
- Every API route declares a policy `action` and is authorised only by `apps/api/src/http/policy.ts`.
- Write SQL in the portable subset listed under AD-22 (for example `ON CONFLICT`, `STRICT` tables, no SQL date or JSON functions).

## Known pitfalls

- `POST /api/operator/bootstrap` requires `clanName` (1 to 24 characters, the rule of Family names). Without it, or with an invalid one, it answers `validation_failed` and creates nothing, even when a Clan already exists.
- Every spec file must pass from an empty local database, which is what CI and each local file start from. To empty the usual one, run `.github/scripts/empty-d1.sh --local` and then `pnpm db:migrate`.
- Run one browser suite at a time on a machine, whatever the worktree, and with 4 workers at most.
- Parsing a response with its contract schema normalises the names in it. To assert what the API sent, compare the raw JSON.
- The browser tests change the database that they run on: they reset the clan admin's PIN and family code, close sessions, create and remove Families and rename the Clan. `pnpm e2e:ci` does so in the usual local D1: do not run it on one that someone is using.
- The helpers of `e2e/support/database.ts` write in the D1 file at once, and a page may still be reading: a test that changes the database under an open screen first waits for the reads of that screen, as `atBackpack` in `e2e/specs/use-items.spec.ts` does.
- The Worker does not start without a valid `AUTH_PEPPER`. `pnpm dev` never overwrites an existing `apps/api/.dev.vars`, so add new variables from `.dev.vars.example` by hand.
- The dev server sends the production CSP (`default-src 'self'`). Link CSS from `apps/web/index.html`: a CSS import from TypeScript is blocked in dev.
- `pnpm preview` builds with `LOCAL_PREVIEW=1`, which makes `apps/web/vite.config.ts` set `PUBLIC_ORIGIN` to port 4173 (`CARO_PREVIEW_PORT`). A plain `pnpm build` keeps port 5173 of `wrangler.jsonc`, so an `Origin` check on `POST` (AD-14) would reject requests if you serve that build locally.
- `@cloudflare/vite-plugin` stays on 1.x on purpose: 2.x does not read `apps/api/wrangler.jsonc` and Wrangler cannot deploy its output.
- The BMad v7 skills are in `.claude/skills/` of the main checkout (untracked, so absent from worktrees). The Skill tool is fine unless the machine still has an old global copy in `~/.claude/skills`, which shadows them: then read `.claude/skills/<name>/SKILL.md` from the main checkout.
- Biome checks Markdown only under `apps/`, `packages/` and `e2e/`, so a hand-edited table there can fail `pnpm lint`. Format the touched file with `pnpm exec biome format --write <file>`.
- WebKit (Safari) drops `__Host-` cookies over plain `http://localhost`: test local sign-in in Chromium or Firefox and check Safari on `preview`.
- The web never re-sends a login, neither by itself nor with «Reintentar»: the API counts each one as a PIN attempt before checking it. Do not add a retry to it. A browser may still re-send a `POST` by itself when the server drops a reused connection. Choosing a PIN and redeeming a family code do keep «Reintentar».
- The PIN digits and pad are `position: sticky` at the bottom of the window (`.pin-dock` in `apps/web/src/app/styles.css`), except in windows less than 480 px high. A browser test that scrolls to something must allow for the pad covering it, and nothing that appears or goes away may move a key.
- Browser tests check that a PIN message is in view with `expectInView` (`e2e/support/pin-session.ts`), which also fails when something covers the message.
- The second touch of a double one is ignored for 400 ms (`DOUBLE_TOUCH_MS`) in two ways. `holdTabs` and `HELD_WITH_TABS` (`apps/web/src/app/tab-hold.ts`) drop touches and never the keyboard, without `aria-disabled`: the bar, the Carodex after «Ver en el Carodex» and the question before resting. `useSettled` with `settling` of `Button` holds the button itself, keyboard included, with `aria-disabled`: the prize, «¡Nueva especie!» and «Todos». The prize that follows a date, each date of «Mientras no estabas» and its summary after another step (there with `holdTabs`) hold their buttons for 1000 ms (`AFTER_SCENE_MS`). Neither way lets the dropped touch move the focus: give a new screen that waits the `settling` of `Screen` too. A browser test waits it out before it touches.
- The seeded Carogotchis of the API tests come with the egg of their growth granted and the care of the day counted: a test about eggs or streaks calls `forgetEvolveEgg`, `forgetStreak` or `seedStreak`.
- A pair seeded with `seedFriendship` (API) or `giveFriendship` (browser) has had the eggs of its points: from 19 the next date gives an egg and from 20 it gives none. For one that is behind, say `milestones_granted`, or `milestones`.
- A sprite layer loops for ever unless it is named in `PLAYED_ONCE` (`apps/web/scripts/art/layout.ts`): then it plays once and stays on its last frame, as `date-hearts`.
- With forced colours on a dark page `ink` is not seen: an icon that stands on the page or on a button takes `inTextColour` of `PixelArt` (`outline` for one with `ink` inside it, as a face).
- To test a retired Species, replace the content before the app is loaded (`vi.mock` of `content/species` and `content/data`, as in `apps/api/test/collection/retired-species.test.ts`), never in an app that is running.
- On a visit after any answer, on Clan and the Muro when they come back from a visit, and on the Muro after «Ver más», the buttons and the tab bar take no touch for 400 ms (`holdTabs`): a browser test waits (`helpsReady`, `clanReady`). The keyboard never waits.
- When the row for installing leaves «Yo», «¡Listo!» comes into view there, the card for installing leaves Casa or «Entendido» closes the steps of iOS, the whole screen and the tab bar take no touch for 400 ms, «Atrás» and the avatar included: a browser test calls `touchReady` (`e2e/support/install.ts`) first. The keyboard never waits.
- Chromium offers to install nothing in a test, so without `offerInstall` or `asIos` (`e2e/support/install.ts`) no test meets the row nor the card. How the manifest and the icons are served is tested only on the built output: `pnpm e2e` skips that test, and `E2E_TARGET=preview pnpm --filter @caromagotchi/e2e exec playwright test specs/install.spec.ts` runs it.
- After a touch that changes the segment of the Muro or of the Carodex, neither the screen nor the tab bar takes another for 400 ms (`holdTabs`, in `Segments`): a browser test uses `choose`, `chooseRanking`, `openFamily` or `touchSegment`, which wait, or calls `wallReady`.
- A Member whose Carogotchi others have acted on meets «Mientras no estabas» before Casa, also after a reload. `enter` of `e2e/support/social.ts` marks it as seen; a browser test that reloads calls `markAsSeen` (`e2e/support/database.ts`), and one about that screen uses `comeIn` and waits for `awayReady`.
- When an answer takes a control away, the words that explain it have to come in the same render: `useKeptFocus` gives the focus to the nearest notice that says something at that moment and, if there is none, to the title.
- The ranking counts only days that have ended, and never today. A Member that a test has just created has no day that counts until tomorrow, so their Family has an empty bar: seed them with `givePlayedDays` (browser) or `seedJoined` and `seedPlayed` (API). On a Monday it shows the whole week before, under «La semana pasada»: a test that reads the real answer takes its title from `finishedDays()`, and the others change the answer with `serveRanking`.
- `read` of `hookedStore` never runs in `GET /api/ranking`, which reads no Carogotchi: a test of what happens between its two reads uses `rankingStore` and checks `steps()`.
- The weak PIN rule lives only in `packages/contracts/src/pin.ts`, used by the web, the API and `pnpm seed:invented`. That file imports nothing, because the seeding script loads it in plain Node.
- Keep `preview_urls: false` and `workers_dev: true` in every environment of `apps/api/wrangler.jsonc`: otherwise each uploaded version stays reachable on its own public URL against the same database. The repository and its CI logs are public, and deploy logs print version ids.
- The local limiter allows 60 sign-in requests (`redeem` and `login` together) per minute per client address. The browser tests send a distinct invented address per test for that reason (`useOwnAddress` in `e2e/support/client.ts`). A new environment in `wrangler.jsonc` needs its own `ratelimits` entry.
