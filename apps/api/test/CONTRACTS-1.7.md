# Contracts for the test track – story 1.7

What the acceptance tests of story 1.7 can use without reading `src`. It adds to [CONTRACTS-1.4.md](./CONTRACTS-1.4.md) and [CONTRACTS-1.5.md](./CONTRACTS-1.5.md), which still hold except where the last section says so. The rules are in `arch-epic-entrar-en-el-clan.md` and the shapes in `contract.yaml`. Items marked **PINNED** are not written in the design in so many words: this file fixes them so that both tracks agree. Items marked **OPEN** have no answer yet: do not assert them either way.

At the contracts commit no answer has changed: `attemptsLeft` and `reason: "expired"` are not sent and no screen is different. Only the weak PIN rule has already moved.

## Where things are

| Need                                     | Import                                                                                 |
| ---------------------------------------- | -------------------------------------------------------------------------------------- |
| Shapes of `details`                      | `pinIncorrectDetailsSchema`, `unauthenticatedDetailsSchema` (`contracts/auth`)         |
| The weak PIN rule                        | `isWeakPin` from `../support/seams`, which takes it from `@caromagotchi/contracts/pin` |
| Third and fourth failure in a row        | `failPin(browser, member, pin, times)` from `../support/pin-session`: every answer     |
| A profile with failures already counted  | `seedMember(familyId, { failedCount })`: the next failure is number `failedCount + 1`  |
| A session past one limit, clock unmoved  | `sessionPast('unused' \| 'age' \| 'shared')` from `../support/entry-notices`           |
| The three limits, for `it.each`          | `SESSION_LIMITS` from `../support/entry-notices`                                       |
| A session that somebody closed           | `closeSession(session.id)` from `../support/entry-notices`: the browser keeps a cookie |
| Something between the PIN and its batch  | `hookedStore` from `../support/store-hooks`                                            |
| Every route that needs a session         | `registeredRoutes()` with `caller === 'session'`, from `../support/seams`              |
| Browser: expire or close the admin's own | `expireClanAdminSessions`, `closeClanAdminSessions` from `e2e/support/database.ts`     |

New tests go in `apps/api/test/entry-notices/` (Vitest already includes it) and `e2e/specs/entry-notices.spec.ts`. The unit test of the rule is `packages/contracts/src/pin.unit.test.ts`, of the implementation track; `pnpm test` runs it too.

## `pin_incorrect` with `attemptsLeft` (E01-REQ-152, 153)

`401 { "error": { "code": "pin_incorrect", "requestId": "…", "details": { "attemptsLeft": 2 } } }`

`details` is there or not as a whole: `attemptsLeft` is always inside it, is 1 or 2 and is alone. Never `{}`, `0` or `null`.

| Answer to `POST /api/session/login`                                                   | `code`               | `attemptsLeft` |
| ------------------------------------------------------------------------------------- | -------------------- | -------------- |
| Failures 1 and 2 in a row                                                             | `pin_incorrect`      | No `details`   |
| Failure 3                                                                             | `pin_incorrect`      | 2              |
| Failure 4                                                                             | `pin_incorrect`      | 1              |
| Failure 5 and later: each one starts a wait or a block, also after the wait before it | `pin_locked`         | No             |
| Any PIN during a wait or a block                                                      | `pin_locked`         | No             |
| Unknown, retired or other-Family profile, whatever its count                          | `not_found`          | No `details`   |
| The PIN changed while the session was being opened, whatever the count                | `pin_incorrect`      | No `details`   |
| No valid pass                                                                         | `unauthenticated`    | No `details`   |
| Over the limit per IP address, wrong `Origin`, malformed body, right PIN              | Their own, as in 1.4 | No             |

- The rule is the same for the three roles.
- The number comes from the count that the atomic reservation returned for that very attempt. Of nine wrong ones at once from zero, exactly one answer says 2, exactly one says 1, two are `pin_incorrect` without `details` and five are `pin_locked`.
- **PINNED**: a right PIN on another device can set the count to 0 between the reservation of a wrong one and its answer. The wrong one still says the number of its own reservation.
- After a right PIN, or a reset, the count starts again: failures 1 and 2 say nothing and 3 and 4 warn.
- «The PIN changed» is the case of `raceLogin(changePin, failed)` in `pin-session/login-commit.test.ts`. With `failed` 2 or 3 the reservation counts failure 3 or 4 and the answer still has no `details`.
- The PIN written inside a session never warns. Its routes (`me.verifyPin`, `me.changePin`) arrive with story 1.2, so there is nothing to test yet.
- No other route, code or status carries `attemptsLeft`.

## `unauthenticated` with `reason: "expired"` (E01-REQ-161)

`401 { "error": { "code": "unauthenticated", "requestId": "…", "details": { "reason": "expired" } } }`

Only in a route whose `caller` is `session` (today `GET /api/me` and `POST /api/me/pin/choose`), and only if the session of the cookie exists, its Member is active and one of its limits has passed. The limits are those of CONTRACTS-1.4.md, «Sessions and cookies», boundaries included.

| Session presented to a route of `session`                                                   | `details`                 |
| ------------------------------------------------------------------------------------------- | ------------------------- |
| Personal device, 90 days or more without use                                                | `{ "reason": "expired" }` |
| 365 days or more since it was opened, on any device                                         | `{ "reason": "expired" }` |
| Shared device, 30 minutes or more without use                                               | `{ "reason": "expired" }` |
| No cookie, or a token that never existed                                                    | None                      |
| Closed: sign-out, a later login in that browser, PIN reset, operator rescue                 | None                      |
| Closed by a change of role or with all those of the Family (routes of 1.2 and 1.3: seed it) | None                      |
| Closed by the fifth failure inside the session (1.2: seed it)                               | None                      |
| Expired and then deleted                                                                    | None                      |
| Its Member is retired, whether or not it had expired                                        | None                      |

- **Routes of `pass`** (`GET /api/profiles`, `POST /api/session/login`): an `unauthenticated` there is about the pass. It never has `details`, not even if the browser also presents an expired session.
- `POST /api/session/logout` and `POST /api/device-pass/redeem` are for anyone: with an expired session they answer as always.
- `X-Refresh: auto` changes nothing: the check of an open screen gets the reason too.
- Sign-out and a later login also change the cookie of the browser. To present the closed session, put its old token back in `browser.jar`.
- The answer writes nothing: no `Set-Cookie`, no row changed or deleted. Asking again gives the same answer.
- The order of a request does not change: `forbidden` by `Origin` and `validation_failed` come before.
- `forbidden`, `not_found`, `pin_required` and `state_changed` never carry `reason`.

**Two limits that are documented and accepted.** Neither is a defect:

1. The browser drops the cookie 365 days after it received it, so a person hardly ever sees the line because of the age of the session. In the API tests the cookie is still sent, and the answer is `expired`.
2. The weekly clean-up (story 1.6) deletes expired sessions. Once deleted, a session is like one that was closed: no `details` and no line.

## Weak PIN (E01-REQ-158)

`isWeakPin(pin: string): boolean`, pure, in `packages/contracts/src/pin.ts`: the only copy of the list. The web, `me.choosePin`, the draw of temporary PINs and `pnpm seed:invented` use it. The list is that of story 1.4 and did not change. The server still decides: `POST /api/me/pin/choose` with `1234` answers 422 `pin_too_weak` without `details`, as before.

## Screens

Exact texts of `EXPERIENCE.md`:

| Text                                              | Screen               | When                                                       |
| ------------------------------------------------- | -------------------- | ---------------------------------------------------------- |
| «Prueba otra vez. Te quedan 2 intentos»           | «Escribe tu PIN»     | `pin_incorrect` with `attemptsLeft` 2. Icon «✕»            |
| «Prueba otra vez. Te queda 1 intento»             | «Escribe tu PIN»     | `pin_incorrect` with `attemptsLeft` 1. Icon «✕»            |
| «Prueba otra vez»                                 | «Escribe tu PIN»     | `pin_incorrect` without `details`. Icon «✕»                |
| «Ha pasado mucho tiempo. Escribe tu PIN otra vez» | «Escribe tu PIN»     | Back there after `unauthenticated` with `reason` `expired` |
| «No vale 1234, 1111 ni un año»                    | «Elige un PIN nuevo» | While it asks for a new PIN                                |
| «Muy fácil. Elige otro.»                          | «Elige un PIN nuevo» | A weak PIN written for the first time. Icon «!»            |
| «No hay conexión»                                 | Every screen         | Offline, in the band at the top, with its icon             |

- **Warning of attempts.** The web does not count: it says what the answer says. The pad is empty and enabled.
- **Expired session.** The line goes above the pad, in the card of the other notices and with the sign «!». The web keeps the reason while it asks for `GET /api/profiles`. Without `details`, the same screen without the line. Also without it if another tab may have replaced the session that this one shows: the one that expired can be of another profile, and the web cannot tell. After a reload the profile is forgotten: «Elegir perfil», without the line there.
- **Hint.** Only on «Elige un PIN nuevo», which today is reached with a temporary PIN. «Soy nuevo» and «Cambiar PIN» arrive with story 1.2 and reuse that screen. Never on «Escribe tu PIN».
- **PINNED**: E01-REQ-156 says WHILE, so the hint is there on both writings and beside «Muy fácil. Elige otro.».
- **Weak at the first writing.** No request to `/api/me/pin/choose` and no «Otra vez»; the pad empties, stays enabled and is still at the first writing. If the server is the one that answers `pin_too_weak`, the same is seen and it goes back to the first writing. The web never lets a weak PIN reach the server now, so that case needs a strong PIN and an answer invented with `page.route`.
- **PINNED**: the messages about a PIN (warning, plain and weak) are in the live region of 1.4 (`role="status"`, between the title and the pad), and go away with the first key of the next PIN, as in 1.4.
- **PINNED**: each text is whole inside one element, so `getByText` finds it, but its figures are in elements of their own: `DESIGN.md` wants every figure in bold (`expectLegibleFigures`).
- **Offline band.** The icon is an `svg` inside the `role="status"` region that holds «No hay conexión», with `aria-hidden="true"` because the text already says it. It is provisional art on a grid of 16×16, shown at 32×32: check that and not its drawing.
- **Offline actions.** `aria-disabled="true"`, no shadow, `mist` background and dashed border. «Atrás» keeps working, because it changes nothing outside the screen. Nothing is dimmed: no `opacity` under 1 and no `filter` on the screen or above it. The keys of the PIN pad do not move when the band appears.

**RULED** after the contracts commit, before both tracks met:

- The expired-session line stays while the PIN is typed and goes away with the first answer to an attempt. A wrong-PIN, wait, blocked or limit message takes its place: they are never seen together.
- The line is not seen when the person picks a profile by hand afterwards, after a reload or after going back.
- Ruled after the security review and the browser QA:
  - **The keys of the PIN pad do not move**, at any text size, when a message or the band appears, changes or goes away. The digits and the pad stay at the bottom of the window and the rest of the screen scrolls behind them. In a window less than 480 px high (a phone on its side) the pad scrolls with the page.
  - **Every message about a PIN comes into view** when it appears, without a transition: wait, block, limit, «No ha podido ser», both warnings, the plain «Prueba otra vez», «Muy fácil. Elige otro.», «No son iguales» and the expired-session line. «Un momento…» and «Otra vez» do not. It is seen whole between the band and the digits of the PIN (`expectInView`).
  - The expired-session line comes a moment after its screen, into a live region that was already there.
- Ruled when both tracks met: each step of the entry opens at its top, also with the back and forward of the browser. With text at 200 % at 320 px the title and the hint of «Elige un PIN nuevo» are in view when it opens.

## Tests of earlier stories that step 3b breaks

They pass at the contracts commit and are left as they were. The test track changes them:

| Where                                                                                      | Why                                                                                       |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `expectIncorrect` in `support/pin-session.ts`                                              | Failures 3 and 4 have `details`. `login-commit.test.ts` still needs it without `details`  |
| `pin-session/ladder.test.ts`: the ladder failure by failure, and the one that starts again | They call it for failures 1 to 4                                                          |
| Row «Wrong PIN, failures 1 to 4» of `CONTRACTS-1.4.md`                                     | Same                                                                                      |
| `expectExpired` in `pin-session/session-lifetime.test.ts` and every use                    | An expired session has `details`                                                          |
| The same file, «answers as one that does not exist…»                                       | It compares the whole answer with that of an unknown token. Cookies and rows still hold   |
| Line «An expired session answers 401…» and row «Expired session» of `CONTRACTS-1.4.md`     | Same                                                                                      |
| `e2e/specs/pin-session.spec.ts`, «says so and starts the choice again…»                    | `chooseTwice(page, '1234')` waits for «Otra vez», and it expects a 422 that is never sent |
| Comment of `weakPin` in `e2e/support/labels.ts`                                            | The PIN is refused at the first writing                                                   |

These do not break, but have something new to look at: E01-REQ-36 in `e2e/specs/pin-session.spec.ts` (the line), and E01-REQ-41 in `e2e/specs/entry.spec.ts` and `e2e/specs/pin-session.spec.ts` (the icon, nothing dimmed).
