---
title: "La plataforma portable despliega en preview"
ticket: "1"
status: built
interactive: false
review: "independent"
baseline_revision: "dfee4d379c858815d570fdd432c887e0afd9e922"
---

# Story 1.1 – build result

Built, and every local gate passes. Not verified by a person: `done` belongs to the user or the orchestrator, after the human steps below. Story 1.1 was committed as `0f7aa42` on `epic/e01-entrar-en-el-clan`. No Cloudflare or GitHub resource exists yet.

Local URL: `http://localhost:5173` (`pnpm dev`). Built output: `http://localhost:4173` (`pnpm preview`).

## Open items

1. Everything that needs Cloudflare or GitHub is NOT VERIFIED: the first `preview` deploy, the CI run, the remote migration, the remote reset of D1, the Free plan and Workers Logs (see Human steps).
2. `apps/api/wrangler.jsonc` still holds `REPLACE_WITH_PREVIEW_D1_DATABASE_ID`. Until it is replaced, `empty-d1.sh` refuses `preview` and the deploy job stops there.

Closed since the first build:

- The type error in `worker-config.test.ts` is fixed.
- `@cloudflare/vite-plugin` 1.72.4 instead of 2.x is signed off. 2.x reads only `cloudflare.config.ts` and Wrangler cannot deploy its output (https://developers.cloudflare.com/workers/vite-plugin/v2-beta/).
- Seeding `preview` with invented data moved from E01-REQ-04 to story 1.5 as E01-REQ-151, because no domain table exists yet.

## Verification & AC Proof

Gate results (2026-12-26, after the review fixes): `pnpm lint` exit 0; `pnpm typecheck` exit 0; `pnpm test` 169/169; `pnpm e2e` 10/10 against the dev server; `pnpm e2e:preview` 10/10 against the built output.

| ID | Implementation | Executed test / command | Observed result |
|---|---|---|---|
| E01-REQ-01 | `apps/api/wrangler.jsonc`, `apps/web/vite.config.ts` | curl `/`, `/api/health`; e2e; `wrangler deploy --dry-run` | One Worker serves page and API locally. `preview` NOT VERIFIED |
| E01-REQ-02 / OKR-5 | `apps/api/wrangler.jsonc` (D1 only) | `worker-config.test.ts` | No paid binding. Free plan NOT VERIFIED |
| E01-REQ-03 | `.github/workflows/ci.yml` (`gates`) | `ci-workflow.test.ts`; gate commands run locally | Workflow text passes; smoke suite runs on dev server and built output. Run on GitHub NOT VERIFIED |
| E01-REQ-04 | `ci.yml` (`preview`), `.github/scripts/empty-d1.sh` | `ci-workflow.test.ts`, `empty-d1.test.ts` (fake `pnpm`); `empty-d1.sh --local` then `pnpm db:migrate` | Reset works locally; any target but local or `caromagotchi-preview` is refused. Remote reset and deploy NOT VERIFIED |
| E01-REQ-05 | `ci.yml` `needs: gates` and fork condition | `ci-workflow.test.ts` | Workflow text passes. NOT VERIFIED on GitHub |
| E01-REQ-06 | `apps/api/migrations/0001_batch_guard.sql`, `ci.yml` | `pnpm db:migrate`; `sql-and-migrations.test.ts` | Applies locally. Remote apply NOT VERIFIED |
| E01-REQ-12 | `apps/api/src/http/policy.ts:29` | `authorise.test.ts` | Pass. Actor is always anonymous until sessions exist |
| E01-REQ-13 | `apps/api/src/http/routes.ts` (`registerRoutes`, `assertRouteTable`) | `authorise.test.ts`, `routes.unit.test.ts`, `app-boot.unit.test.ts` | Pass. A route from outside the route table also stops the start-up |
| E01-REQ-17 | `apps/api/src/platform/cloudflare/d1-store.ts:5` | `commit-batch.test.ts`, `d1-store.unit.test.ts` | Pass against local D1 |
| E01-REQ-18 | `apps/api/src/http/routes.ts` (`runAttempt`), `store/commit-batch.ts` | `commit-batch.test.ts`, `routes.unit.test.ts` | Pass: every `POST` is retried by the route wrapper, 3 attempts, then `conflict`; each attempt authorises again |
| E01-REQ-38 | `apps/api/src/http/app.ts` (`observe`) | `request-logs.test.ts` | Pass |
| E01-REQ-40 | `apps/web/public/_headers`, `http/app.ts`, `vite.config.ts` | `health.test.ts` (API), `worker-config.test.ts` (the three policies match), e2e on 5173 and 4173 | CSP present, no third party. `preview` NOT VERIFIED |
| E01-REQ-116 | `apps/api/src/platform/cloudflare/`, `biome.json` | `portability.test.ts`, `biome-rule.test.ts` | Pass. Portable modules cannot import the adapters either |
| E01-REQ-117 | `biome.json` `noRestrictedImports` | `biome-rule.test.ts`, `portability.test.ts` | Pass. Biome does not see an inline `import()` type; the scan in `portability.test.ts` is the gate for that form |
| E01-REQ-118 | `apps/api/tsconfig.core.json` (`http`, `features`, `store`) | `pnpm typecheck`; `portability.test.ts` with probes | Pass. Global `Env` and reference directives are rejected |
| E01-REQ-119 | `apps/api/src/store/store.ts` | `portability.test.ts` | Pass. No feature module yet |
| E01-REQ-120 | `store/store.ts` (`versionIs`), `d1-store.ts` (`guardStatement`) | `commit-batch.test.ts` | Pass. An unknown name or a table outside `^[a-z_]+$` is rejected and nothing is saved |
| E01-REQ-121 | `d1-store.ts` | `commit-batch.test.ts` | Pass for guard and unique key. Serialisation cannot occur on D1: NOT VERIFIED |
| E01-REQ-122 | `platform/cloudflare/app-config.ts`, `index.ts` | unit and contract tests; `wrangler dev --env preview` without the variable (first build) | Worker does not start; the error names `PUBLIC_ORIGIN`; only http(s) origins pass. No secret is consumed yet |
| E01-REQ-123 | `platform/cloudflare/index.ts`, `biome.json` `noProcessEnv` | `portability.test.ts` | Pass |
| E01-REQ-124 | `apps/api/src/http/platform-ports.ts` | `portability.test.ts` | Interface only; no route is rate limited yet |
| E01-REQ-125 | `apps/web/src/app/api-client.ts` | `portability.test.ts`; `biome.json` denies `fetch` elsewhere | Pass. No `POST` exists yet |
| E01-REQ-126 | migration, `store/`, `d1-store.ts` | `sql-and-migrations.test.ts` | Pass |
| E01-REQ-127 | `migrations/0001_batch_guard.sql` | same | Structure only |
| E01-REQ-128 | `wrangler.jsonc` `observability` | `worker-config.test.ts`; built `wrangler.json` | `invocation_logs: false`. Workers Logs NOT VERIFIED |
| E01-REQ-143 | `packages/contracts/src/errors.ts`, `http/errors.ts`, `http/app.ts` | `errors.test.ts` | Pass for all codes |
| E01-REQ-148 | `http/app.ts`, `ping()` in `d1-store.ts` | `health.test.ts`; e2e | 200 `{"status":"ok"}` after reading D1; `internal` when the read fails. `preview` NOT VERIFIED |
| INV-6 | request log fields, no personal columns | `request-logs.test.ts` | Pass |
| INV-10 | `commitBatch` with version guards | `commit-batch.test.ts` | Pass |

## Review

Independent code review of the first build: 7 medium and 7 low findings plus two simplifications, all applied. Each medium fix has a test that fails without it.

| Finding | Fix |
|---|---|
| M1 retry was optional and authorisation ran once | The route wrapper retries every `POST` and authorises on each attempt |
| M2 a route could skip the policy | `createApp` exposes only `fetch`; start-up fails on a handler from outside the route table |
| M3 guards ignored their name and took free SQL | `switch` on the name with a throwing default; table name validated |
| M4 the reset script accepted any database | Only `--local` or `--env preview --remote`, and only if the database is `caromagotchi-preview` |
| M5 Cloudflare secrets reached the whole job | Only the three Wrangler steps receive them |
| M6 no gate noticed a missing CSP | `pnpm e2e:preview` in CI and a CSP check on API responses |
| M7 `features` was outside the type boundary | Included; global `Env` and reference directives rejected |
| L1–L7 | Biome gaps, `ping()` behind the store port, `AppConfig` validation, real types in test seams, stricter CI tests, one CI run per pull request, stale documents |
| Simplification | A test keeps the three CSP declarations identical; duplicated cases removed from `d1-store.unit.test.ts` |

Coverage gap: the review and its fixes ran locally only; nothing was checked on Cloudflare or GitHub.

## Rulings

- Stack versions otherwise as in the table. `preact-iso` is not installed: there is one page and no routes.
- pnpm added `minimumReleaseAgeExclude: hono@5.0.6` (published on the build day) to honour the pinned version.
- `AppConfig` holds only `PUBLIC_ORIGIN`; secrets arrive with the story that uses them.
- The dev server sends the same CSP as production. CSS is linked from `index.html`: a CSS import from TypeScript is blocked in dev.
- The limiter binding is left to story 1.4, per the file table of the wave plan, so the Free-plan check of the limiter is still open.

## Human steps

1. Create a Cloudflare account on Workers Free with a second factor. Give the product owner access. Register a `workers.dev` subdomain.
2. `pnpm --filter @caromagotchi/api exec wrangler login`
3. `pnpm --filter @caromagotchi/api exec wrangler d1 create caromagotchi-preview`. Put the printed id in `apps/api/wrangler.jsonc` in place of `REPLACE_WITH_PREVIEW_D1_DATABASE_ID`.
4. In the dashboard, create an API token limited to this account with `Workers Scripts: Edit` and `D1: Edit`.
5. `gh secret set CLOUDFLARE_API_TOKEN`
6. `gh secret set CLOUDFLARE_ACCOUNT_ID` (id shown by `wrangler whoami`)
7. `gh variable set PREVIEW_ORIGIN --body "https://caromagotchi-preview.<subdomain>.workers.dev"` (no trailing slash)
8. Authorise the commit, push and pull request.
9. After the run: `curl -i "$PREVIEW_ORIGIN/"` and `curl -i "$PREVIEW_ORIGIN/api/health"`. Check the CSP header, and that Workers Logs shows no invocation logs.
10. Open a pull request with a broken test and confirm that `preview` is not deployed.

## Follow-ups

- An `internal` error logs only its code (REQ-38), so a fault in `preview` cannot be diagnosed from logs.
- For story 1.5, in `apps/api/src/http/routes.ts`: operator secret, `Origin`, rate limit and schema go once per request in `handle`, before the attempt; session, pass and `{id}` lookup go in `resolveAccess`, which every attempt repeats; session renewal and the PIN attempt reservation must happen once, outside the repetition.
- No table with `version` exists yet, so guard tables are checked by pattern. A closed list of tables becomes possible with the story 1.5 migrations.
- One `CI=true pnpm install --frozen-lockfile` exited 1 during verification; output was not captured, and three later clean installs passed.
