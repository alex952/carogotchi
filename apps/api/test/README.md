# Acceptance tests

Written from the requirements, without reading the implementation.

- `platform/` runs inside workerd against a local D1.
- `node/` scans sources, configuration, migrations and the CI workflow.
- `entry/` holds the tests of story 1.5. Its contracts are in [CONTRACTS-1.5.md](./CONTRACTS-1.5.md).
- `pin-session/` holds the tests of story 1.4. Its contracts are in [CONTRACTS-1.4.md](./CONTRACTS-1.4.md) and its helpers in `support/pin-session.ts`.
- `support/seams.ts` is the only file that names implementation modules.
- `support/app.ts` builds the app with test secrets, a clock that only the test moves (`support/clock.ts`) and a fake limiter (`support/limiter.ts`).
- `support/database.ts` empties the domain tables and `support/seed.ts` inserts invented rows.
- `support/secrets.ts` holds the invented secrets, also used by `vitest.config.ts`.
- `support/browser.ts` keeps cookies between requests, `support/world.ts` seeds invented Families,
  `support/inspect.ts` reads D1 and recomputes the constructions of AD-27, and
  `support/store-hooks.ts` places a change between the read of a command and its batch.
- `node/seed-invented.test.ts` runs `pnpm seed:invented` in a temporary copy of `apps/api` with its
  own D1, and enters through the real Worker with what the command prints.
- The browser tests of story 1.5 are in `e2e/specs/entry.spec.ts`; their texts are all in
  `e2e/support/labels.ts`. They run one at a time against the local database.
- The browser smoke test is in `e2e/specs/platform-smoke.spec.ts`.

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

| Requirement or behaviour                                                      | Story | Reason                                                                     |
| ----------------------------------------------------------------------------- | ----- | -------------------------------------------------------------------------- |
| E01-REQ-24, the rest of the API is `forbidden` while the PIN is temporary     | 1.2   | No other session route exists yet                                          |
| E01-REQ-93, another Member and another Family against routes with `{id}`      | 1.2   | Those routes do not exist yet; add them to `CALLS` in `all-routes.test.ts` |
| `pin_locked` of login, the waits and the block (E01-REQ-28 to 31, 84, 86, 87) | 1.4   | Design, «Límite entre 1.5 y 1.4»                                           |
| `pin_too_weak` of choose PIN (E01-REQ-25)                                     | 1.4   | Same                                                                       |
| Session expiry and `X-Refresh: auto` (E01-REQ-34, 54, 55, 85)                 | 1.4   | Same                                                                       |
| The real limit per IP address; only the answer to a refusal is tested here    | 1.4   | E01-REQ-33, 124                                                            |
| Security record of the operator rescue (E01-REQ-75)                           | 1.4   | Its table arrives with migration 0003                                      |
| E01-REQ-132, the new pass inherits the shared-device history                  | 1.2   | Its table arrives with migration 0003                                      |

## Not automatable locally – story 1.5

| Requirement | What a person or a deployed environment must check                           | Reason                                                                          |
| ----------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| E01-REQ-144 | `AUTH_PEPPER` is only in the Worker secrets and in a password manager        | Only D1 and `wrangler.jsonc` are tested                                         |
| E01-REQ-145 | The comparison really takes constant time                                    | Only the use of `crypto.subtle.verify` is tested; timing is not measurable here |
| E01-REQ-151 | `preview` holds invented data after the operator seeds it, and no real data  | The command is tested locally; on `preview` bootstrap and seeding are manual    |
| E01-REQ-39  | The screens on a real phone, in portrait, including iOS                      | `__Host-` cookies do not work over plain http in WebKit                         |
| E01-REQ-96  | WCAG 2.2 AA as a whole: screen reader, contrast of every pair, text at 200 % | Only keyboard, size, names, focus ring and motion of the entry flow are tested  |
| E01-REQ-95  | The screens look like `DESIGN.md` and the avatars use its palette            | Only the PIN keys are measured                                                  |
