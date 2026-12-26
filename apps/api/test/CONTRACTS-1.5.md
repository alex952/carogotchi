# Contracts for the test track – story 1.5

What the acceptance tests of story 1.5 can use without reading `src`. Shapes and codes are in `contract.yaml` and the rules in `arch-epic-entrar-en-el-clan.md`; this file adds only names, values and what those two leave implicit.

At the contracts commit every route below is registered and passes through the whole request pipeline, but nobody has a session or a pass yet and every handler answers `internal`.

## Where things are

| Need                           | Import                                                                             |
| ------------------------------ | ---------------------------------------------------------------------------------- |
| App under test                 | `buildApp` from `../support/app`                                                   |
| Real Worker entry point        | `callWorker` from `../support/env`                                                 |
| Implementation names           | `../support/seams` only                                                            |
| Registered routes (E01-REQ-93) | `registeredRoutes()` from `../support/seams`: `{ method, path, action, caller }[]` |
| Error envelope                 | `expectEnvelope` from `../support/envelope`                                        |
| Empty the domain tables        | `resetDatabase` from `../support/database`, in `beforeEach`                        |
| Rows that no route can create  | `../support/seed`                                                                  |
| Browser: local operator secret | `localOperatorToken` from `e2e/support/operator-token`                             |
| Request and response schemas   | `@caromagotchi/contracts/auth`, `/clan` and `/errors`                              |

New tests go in `apps/api/test/entry/` and `e2e/specs/entry.spec.ts`; Vitest already includes the first.

`buildApp({ routes, store, clock, limiter, env })` returns:

- `post(path, body, headers)`: JSON with the right `Origin`. `headers` can replace `origin`.
- `request(path, init)`: sends exactly what it is given, so use it for a missing `Origin` or a body that is not JSON.
- `clock`: a `TestClock`. It starts at `TEST_NOW` and moves only with `clock.advance(milliseconds)`. Seeded rows use `TEST_NOW` too.
- `limiter`: a `FakeLimiter`. Set `limiter.allow = false` to refuse; `limiter.keys` lists the calls. The header `CLIENT_HEADER` chooses the key.

`operatorHeaders(token?)` gives the `Authorization` header. `buildApp({ env: { OPERATOR_TOKEN: undefined } })` is an app without an operator secret.

To place another command between a read and its batch, pass a `store` that wraps `createD1Store(testEnv.DB)` and runs a function before the first `commitBatch`.

## Schemas

| Route            | Request                                | Response                                |
| ---------------- | -------------------------------------- | --------------------------------------- |
| bootstrap        | `bootstrapRequestSchema` (`clan`)      | 201 `bootstrapResponseSchema` (`clan`)  |
| reset-clan-admin | `resetClanAdminRequestSchema` (`clan`) | `resetClanAdminResponseSchema` (`clan`) |
| redeem           | `redeemRequestSchema` (`auth`)         | `emptySchema` (`clan`)                  |
| profiles         | –                                      | `profilesResponseSchema` (`auth`)       |
| login            | `loginRequestSchema` (`auth`)          | `meSchema` (`auth`)                     |
| logout           | `emptySchema` (`clan`)                 | `emptySchema` (`clan`)                  |
| me               | –                                      | `meSchema` (`auth`)                     |
| choose           | `choosePinRequestSchema` (`auth`)      | `emptySchema` (`clan`)                  |

`details`: `pinLockedDetailsSchema` and `rateLimitedDetailsSchema` (`auth`), `validationFailedDetailsSchema` (`errors`).

## Routes

| Method and path                       | Action                    | Caller                          |
| ------------------------------------- | ------------------------- | ------------------------------- |
| `POST /api/operator/bootstrap`        | `operator.bootstrap`      | `operator`                      |
| `POST /api/operator/reset-clan-admin` | `operator.resetClanAdmin` | `operator`                      |
| `POST /api/device-pass/redeem`        | `devicePass.redeem`       | `anyone`, limited by IP         |
| `GET /api/profiles`                   | `profiles.list`           | `pass`                          |
| `POST /api/session/login`             | `session.login`           | `pass`, limited by IP           |
| `POST /api/session/logout`            | `session.logout`          | `anyone`                        |
| `GET /api/me`                         | `me.read`                 | `session`                       |
| `POST /api/me/pin/choose`             | `me.choosePin`            | `session`, with a temporary PIN |

## Cookies and secrets

| Cookie           | `Max-Age` | Removed with                |
| ---------------- | --------- | --------------------------- |
| `__Host-session` | 31536000  | Empty value and `Max-Age=0` |
| `__Host-device`  | 34560000  | Never                       |

Both carry `Path=/; HttpOnly; Secure; SameSite=Strict`. The order of the attributes is not part of the contract. Read them with `response.headers.getSetCookie()`.

| Secret           | Value in tests and in `apps/api/.dev.vars.example`                                                |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| `AUTH_PEPPER`    | `000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f` (the one of the AD-27 vectors) |
| `OPERATOR_TOKEN` | `c0c1c2c3c4c5c6c7c8c9cacbcccdcecfd0d1d2d3d4d5d6d7d8d9dadbdcdddedf`                                |

Tests take them from `TEST_SECRETS` in `../support/secrets`. `pnpm dev` and `pnpm preview` copy the example to `apps/api/.dev.vars` when that file does not exist.

## Pinned here

- `details.fields` of `validation_failed` holds top-level field names, unknown ones included. It is empty when the body is not a JSON object.
- Names: only U+0020 counts as a repeated space. A tab or a line break inside a name is not valid; at the ends it is trimmed.
- `Authorization` accepts `Bearer` in any case. Any other scheme is a missing secret: `not_found`.
- `me.choosePin` without a temporary PIN gives `state_changed` from the policy, before the command.
- A `POST` without a valid body is `validation_failed` even without a session, because the schema comes before the actor.
- Every `/api` response, errors included, carries `Cache-Control: no-store`, `Referrer-Policy: same-origin`, `X-Content-Type-Options: nosniff` and the CSP.
- A Worker does not start with an `AUTH_PEPPER` or an `OPERATOR_TOKEN` that is not 64 hexadecimal characters. An absent `OPERATOR_TOKEN` is valid.
- `preview` holds no standing operator secret and CI does not start the clan: a person does both.
- `__Host-` cookies work over `http://localhost` in Chromium and Firefox, not in WebKit. Do not add a WebKit project to Playwright for local runs.
