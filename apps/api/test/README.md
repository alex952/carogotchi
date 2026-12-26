# Acceptance tests

Written from the requirements, without reading the implementation.

- `platform/` runs inside workerd against a local D1.
- `node/` scans sources, configuration, migrations and the CI workflow.
- `entry/` holds the tests of story 1.5. Its contracts are in [CONTRACTS-1.5.md](./CONTRACTS-1.5.md).
- `support/seams.ts` is the only file that names implementation modules.
- `support/app.ts` builds the app with test secrets, a clock that only the test moves (`support/clock.ts`) and a fake limiter (`support/limiter.ts`).
- `support/database.ts` empties the domain tables and `support/seed.ts` inserts invented rows.
- `support/secrets.ts` holds the invented secrets, also used by `vitest.config.ts`.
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
