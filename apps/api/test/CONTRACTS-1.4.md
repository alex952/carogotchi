# Contracts for the test track – story 1.4

What the acceptance tests of story 1.4 can use without reading `src`. It adds to [CONTRACTS-1.5.md](./CONTRACTS-1.5.md), which still holds. The rules are in `arch-epic-entrar-en-el-clan.md` and the shapes in `contract.yaml`. Items marked **PINNED** are not written in the design: this file fixes them so that both tracks agree. Items marked **RULED** were open at the contracts commit and were answered on 2026-12-26, before both tracks met; none is open now.

## Where things are

| Need                                          | Import                                                                         |
| --------------------------------------------- | ------------------------------------------------------------------------------ |
| Durations, `Role`, the ladder as data         | `SECOND`, `MINUTE`, `HOUR`, `consequenceOf` from `../support/pin-session`      |
| Fail a PIN n times, moving the clock          | `failPin(browser, member, pin, times)` from `../support/pin-session`           |
| Clock of a browser                            | `clockOf(browser).advance(ms)` from `../support/pin-session`                   |
| Member with failures or in a wait             | `seedMember(familyId, { role, failedCount, lockedUntil })` from `support/seed` |
| Session of any age                            | `seedSession(memberId, passId, { createdAt, lastUsedAt, pinVerifiedAt })`      |
| Another Member who entered with a pass        | `seedEntry(passId, memberId, lastEnteredAt)` from `../support/pin-session`     |
| Read `security_events`, `device_pass_members` | `securityEvents()`, `devicePassMembers()` from `../support/pin-session`        |
| Refuse one client, or all                     | `limiter.refused.add(key)`, `limiter.allow = false`                            |
| Shapes of `details`                           | `pinLockedDetailsSchema`, `rateLimitedDetailsSchema` (`contracts/auth`)        |
| Texts of the screens                          | `LABELS` from `e2e/support/labels.ts`                                          |

New tests go in `apps/api/test/pin-session/` (Vitest already includes it) and `e2e/specs/pin-session.spec.ts`. `resetDatabase` and `snapshot` cover the two new tables.

`failPin` starts from a profile without failures. It returns every answer and leaves the clock at the instant of the last failure. A blocked state is seeded with `failedCount: 10` and no `lockedUntil`.

## Routes

The story adds none. `POST /api/me/pin/verify` belongs to story 1.2. A session opened by login has a recent PIN for 10 minutes, so E01-REQ-62 needs no other route.

For E01-REQ-62, register a test route with the action `families.create` (`Route` from `../support/seams`, `buildApp({ routes })`). **PINNED**: it is the first action with a recent PIN in the permissions matrix.

| Caller                                       | Answer                                |
| -------------------------------------------- | ------------------------------------- |
| No session                                   | `unauthenticated` 401                 |
| `member` or `family_admin`, whatever the PIN | `forbidden` 403                       |
| `clan_admin`, PIN 10 minutes old or less     | The handler runs                      |
| `clan_admin`, PIN older than 10 minutes      | `pin_required` 403, without `details` |

## The ladder

| Failures in a row | `member`, `family_admin`       | `clan_admin`                    |
| ----------------- | ------------------------------ | ------------------------------- |
| 1 to 4            | Nothing                        | Nothing                         |
| 5                 | Wait of 15 minutes (900 s)     | Wait of 15 minutes (900 s)      |
| 6, 7, 8, 9        | Wait of 60 minutes (3600 s)    | Wait of 60 minutes (3600 s)     |
| 10                | Blocked until the PIN is reset | Wait of 24 hours (86400 s)      |
| 11 and more       | Cannot happen                  | Wait of 24 hours after each one |

- The count is `members.pin_failed_count` and the end of the wait `members.pin_locked_until`. Blocked is a count of 10 with `pin_locked_until` `NULL` and a role other than `clan_admin`.
- The wait is over at the very instant `pin_locked_until`: an attempt at that instant is evaluated.
- The count does not go down with time. Only a right PIN, or a reset, sets it to 0, and always with `pin_locked_until` to `NULL`.
- `retryAfterSeconds` is the time left in seconds, rounded up.
- The attempt is counted, and its wait set, before the PIN is checked. Of several at once, the ones that find the wait answer `pin_locked`, even with the right PIN.

## Answers of login

| Situation                                           | Status and code       | `details`                                      |
| --------------------------------------------------- | --------------------- | ---------------------------------------------- |
| Wrong PIN, failures 1 and 2                         | 401 `pin_incorrect`   | None                                           |
| Wrong PIN, failures 3 and 4 (since story 1.7)       | 401 `pin_incorrect`   | `{ "attemptsLeft": 2 }`, then 1                |
| Wrong PIN that starts a wait, or any PIN during one | 423 `pin_locked`      | `{ "reason": "wait", "retryAfterSeconds": n }` |
| Failure 10, or any PIN while blocked, of a `member` | 423 `pin_locked`      | `{ "reason": "reset", "resetBy": "family" }`   |
| The same, of a `family_admin`                       | 423 `pin_locked`      | `{ "reason": "reset", "resetBy": "clan" }`     |
| Unknown, retired or of another Family               | 404 `not_found`       | None; nothing is counted                       |
| No valid pass                                       | 401 `unauthenticated` | None                                           |
| Over the limit per IP address                       | 429 `rate_limited`    | `{ "retryAfterSeconds": 60 }`                  |

During a wait or a block nothing is counted and no row of `members` changes. The pass is renewed all the same (step 7 of «Orden de una petición»): compare with `snapshotExceptPassRenewal`, which also leaves its `last_used_at` in place while the clock does not move.

## Weak PIN

`POST /api/me/pin/choose` with a weak PIN answers 422 `pin_too_weak` without `details`, counts no failure and changes nothing. A temporary PIN is drawn again when it is weak.

**RULED** by the product owner: these are weak and no other PIN is.

| Kind       | Exactly                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------ |
| Repetition | The same digit four times                                                                        |
| Sequence   | Up or down one by one, where 9 to 0 and 0 to 9 are steps: `1234`, `4321`, `7890`, `0987`, `8901` |
| Year       | `1900` to `2099`                                                                                 |
| Common     | `1212`, `1122`, `2580`, `0852`, `1313`, `6969` and `1004`                                        |

- **PINNED**: `state_changed` (the PIN is not temporary) comes before `pin_too_weak`, because the policy comes before the command.
- The PIN that was refused is not counted nor stored. The request renews the session and the pass like any other (step 7 of «Orden de una petición»): compare with `snapshotExceptRenewal`.
- Strong PINs that are safe in tests: `4071`, `6284`, `8305` and `7392`.

## Sessions and cookies

| Limit                   | Value                              | Valid                 | Expired             |
| ----------------------- | ---------------------------------- | --------------------- | ------------------- |
| Unused, personal device | 90 days since `last_used_at`       | 90 days minus 1 ms    | 90 days exactly     |
| Unused, shared device   | 30 minutes since `last_used_at`    | 30 minutes minus 1 ms | 30 minutes exactly  |
| Age, any device         | 365 days since `created_at`        | 365 days minus 1 ms   | 365 days exactly    |
| Recent PIN              | 10 minutes since `pin_verified_at` | 10 minutes exactly    | 10 minutes and 1 ms |

- A device is shared when its pass has 2 or more rows in `device_pass_members` with `last_entered_at >= sessions.last_used_at - 30 days`. It counts back from the last use of the session, not from now, and exactly 30 days counts.
- Login writes the row of its Member and pass, or updates `last_entered_at`, in the batch that opens the session.
- An expired session answers 401 `unauthenticated` with `details` `{ "reason": "expired" }` (since story 1.7, CONTRACTS-1.7.md). One that does not exist has no `details`. The cookies and their `Max-Age` do not change.
- A request with `X-Refresh: auto` renews neither the session nor the pass. Any other authorised request renews both. **PINNED**: only the exact value `auto` counts.
- Inheriting the history of an annulled or released pass (E01-REQ-132) is of story 1.2. In 1.4 a new pass starts without rows.

## Security record

| `type`                 | When                                             | `member_id`    | `family_id`      | `device_pass_id` |
| ---------------------- | ------------------------------------------------ | -------------- | ---------------- | ---------------- |
| `pin_wait_started`     | Each failure that starts a wait, of 24 hours too | The profile    | Its Family       | The pass         |
| `pin_blocked`          | Failure 10 of whoever is not the clan admin      | The profile    | Its Family       | The pass         |
| `clan_bootstrapped`    | `operator.bootstrap`                             | The clan admin | The first Family | `NULL`           |
| `clan_admin_pin_reset` | `operator.resetClanAdmin`                        | The clan admin | Its Family       | `NULL`           |

`occurred_at` is the instant of the request, like every other time of this file: the one at which its body has arrived whole, not the one at which it was opened (AD-30). An attempt during a wait or a block records nothing, nor does one that the operator route refuses. **PINNED**: `member_id` of `clan_bootstrapped` is the clan admin just created. **RULED**: a rescue with `issueFamilyCode` records only `clan_admin_pin_reset`; `family_code_issued` arrives with story 1.2.

## Limit per IP address

- 60 requests a minute for each client, `redeem` and `login` together (**PINNED**: one counter for both), whether they succeed or not. Request 61 answers 429.
- It comes after `Origin` and before the schema, the pass and the profile. A request refused by `Origin` does not count.
- **RULED**: the key comes from the address that Cloudflare gives in `CF-Connecting-IP`. It is the whole address for IPv4 and the /64 prefix for IPv6, however it is written. **PINNED**: an IPv4 address written as IPv6 (`::ffff:203.0.113.7`) counts as IPv4. Without the header it is `unknown`. In tests it is the header `CLIENT_HEADER`, or `test-client`. No table and no log holds it.
- `FakeLimiter` does not count to 60: it refuses what the test tells it to. The real binding is `ENTRY_LIMITER`. Locally it is a simulation, which counts in fixed minutes of the clock of the machine, not in those of `TestClock`.
- The browser tests go through the real binding, and together they pass the limit. Call `useOwnAddress` (`e2e/support/client.ts`) in a `beforeEach`, as `entry.spec.ts` does, so that each test counts apart: it invents an address with a /64 prefix of its own. Locally the Worker accepts the `CF-Connecting-IP` that a client sends.

## Screens

Found by role and text. The messages about a PIN or a code go in the live region of the screen (`role="status"`), between the title and the pad.

| State              | Screen                                | Text                                                         | The rest                                                                   |
| ------------------ | ------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Wrong PIN          | «Escribe tu PIN»                      | «Prueba otra vez»                                            | Icon «✕», empty pad                                                        |
| Wait of 15 minutes | «Escribe tu PIN»                      | «Prueba en 15 minutos»                                       | Pad disabled, no countdown                                                 |
| Wait of 60 minutes | «Escribe tu PIN»                      | «Prueba en 60 minutos»                                       | Same                                                                       |
| Wait of 24 hours   | «Escribe tu PIN»                      | «Prueba en 24 horas»                                         | Same                                                                       |
| Blocked, `family`  | «Escribe tu PIN»                      | «PIN bloqueado. Pide uno nuevo.»                             | Then «Pide ayuda a quien lleva tu familia»; pad disabled                   |
| Blocked, `clan`    | «Escribe tu PIN»                      | «PIN bloqueado. Pide uno nuevo.»                             | Then «Pide ayuda a quien lleva el clan»; pad disabled                      |
| `rate_limited`     | «Código de Familia», «Escribe tu PIN» | «Vas muy deprisa. Espera un minuto.»                         | Not a wrong PIN; pad or «Entrar» disabled for `retryAfterSeconds`          |
| `pin_too_weak`     | «Elige un PIN nuevo»                  | «Muy fácil. Elige otro.»                                     | Icon «!», empty pad, back to the first writing                             |
| Expired session    | Any                                   | The line of CONTRACTS-1.7.md above the pad (since story 1.7) | «Escribe tu PIN» of the same profile, and after it the screen it came from |

- Opening the PIN screen always shows the normal pad and asks nothing about the lock: the message comes with the answer to an attempt.
- A 403 or 429 of `/api` without the error envelope is `rate_limited` for the web. A 403 with the envelope keeps its code.
- An expired session: `GET /api/me` answers `unauthenticated`, then `GET /api/profiles`. If the last profile is in the list, its PIN; if not, «Elegir perfil»; without a pass, «Código de Familia».
- A pad is disabled when its keys carry `aria-disabled="true"`.
- **RULED** after the browser QA: a login is never sent again, neither by itself nor with «Reintentar». When it fails, or has no answer in 10 seconds, the screen says «No ha podido ser», empties the pad and enables it: the person writes the PIN again, and that is another attempt. `EXPERIENCE.md` still offers «Reintentar» here («Entrada en curso o sin respuesta»): noted for UX. Every other action keeps it.
- Choosing a PIN keeps «Reintentar», after a failure or 10 seconds without an answer, and then «Atrás» works. If the first request had arrived, the second answers `state_changed` and the web goes on to where the session is.
- A digit that would do nothing, because the pad already holds four, is disabled like the rest of a stopped pad.
- **RULED**: the time left is `retryAfterSeconds` rounded up, in the sentence «Prueba en …», without a countdown:

  | Seconds left   | Text                                      |
  | -------------- | ----------------------------------------- |
  | Under 60       | «menos de un minuto»                      |
  | 60 to 3600     | Whole minutes: «1 minuto», … «60 minutos» |
  | More than 3600 | Whole hours: «2 horas», … «24 horas»      |

- **RULED**: the pad works again by itself, and the message goes away, when the wait or the limit has passed. A block does not end.
- **RULED**: a blocked profile shows both lines, first the block and then who can help. «Pide ayuda a quien lleva tu familia» is not in `EXPERIENCE.md`: accepted wording, noted for UX.
- **RULED**: a session that expired in an open screen is noticed when the page becomes visible again or the connection returns, with a `GET /api/me` that carries `X-Refresh: auto`. The profile is remembered in memory only: after a reload, «Elegir perfil».
- «Reintentar» on the loading screen and on Casa stays enabled after `rate_limited`: accepted for now, noted for UX.
- Casa is the only screen with a session in this story, so it is the only one to come back to.
