---
title: "El PIN y la sesión resisten a quien no es su dueño"
ticket: "4"
status: built
interactive: false
review: "independent"
baseline_revision: "2d6b912"
---

# Story 1.4 – build result

The two tracks have converged, and the findings of an independent security review and of an exploratory browser QA are applied (see «Review fixes»). Every gate passes. No finding of high or medium severity is open in the code. The effect of F1, the binding of the limiter and the operator flow were checked on `preview` on 2026-12-26 (see «Verification & AC Proof»).

Contracts commit: `3db3cc4`. Implementation: `e25014e`. Acceptance tests: `167da9d`. Convergence: `c6fc8c3`. The review fixes are the commit after it.

## Open items

1. The phone test, the cost check in the dashboard and the seeding of invented families on `preview` are not done (see «NOT VERIFIED»).
2. F1 is verified closed on Cloudflare (human step 3). The limiter of Cloudflare counts approximately (see «Residual risks»).
3. The security review of the diff that the story asks for is done. Its fixes have not been reviewed by anybody else.

## Convergence

The merge had no conflicts. The first run already had the corrected `useOwnAddress` for the browser gates.

| Gate | First run | Final run, 2026-12-26 |
|---|---|---|
| `pnpm lint` | exit 0 | exit 0 |
| `pnpm typecheck` | exit 0 | exit 0 |
| `pnpm test` | 668/672 | 676/676 |
| `pnpm e2e` | 102/104 | 104/104 |
| `pnpm e2e:preview` | 102/104 | 104/104 |

No defect of the implementation was found, and its code did not change. The tests that were wrong:

| Test | What it misread | Fix |
|---|---|---|
| `weak-pin.test`, 4 cases: «counts nothing and stores nothing» | It required the same `version` in `sessions`. Every request with a session renews it (design, step 7 of «Orden de una petición») and changes that `version` (AD-25) | `snapshotExceptRenewal` leaves out that column and no other |
| `pin-session.spec`, the time left, mobile and desktop | It expected «1 hora» for 3600 s. The ruling is «60 minutos» | The row of the table |
| `useOwnAddress`, helper | All its addresses shared one /64, which is one client | A /64 for each test |

**Mutations.** 96 changes to the rules of the API, one at a time, against the acceptance tests alone. 87 were caught at first. Of the 9 that were not, 2 change nothing that can be observed. The other 7 showed gaps; the tests below catch all 7. Three more, on the configured limit, are caught by a new test as well.

| Property without an acceptance test | Test added in |
|---|---|
| The limiter is 60 a minute in every environment, each with its own counter | `node/worker-config.test` |
| Two /64 of one /48 are two clients; other spellings of one /64 are the same; IPv4 written as IPv6 | `rate-limit.test` |
| No PIN outside the ruled list is weak, over the 10,000 | `weak-pin.test` |
| The rescue and the bootstrap save nothing if their event cannot be saved | `security-log.test` |
| The wait of a login whose PIN changed is recorded | `login-commit.test` |

## Review fixes

Each covering test was run against the old behaviour, by reverting or mutating the code, and failed. `stalled-body`, `rate-limit`, `ladder` and `weak-pin` are in `apps/api/test/pin-session/`; the browser tests are in `e2e/specs/`.

### Security review

| Finding | Result | What changed | Covering test |
|---|---|---|---|
| F1, high: old versions of the Worker answer on URLs of their own | Fixed; verified closed on `preview` | `preview_urls: false` and `workers_dev: true` in `wrangler.jsonc`, at the top level and in `preview`. Both keys are inherited. The configuration that the build generates for the deploy carries them | `node/worker-config.test`: no environment serves its old versions |
| F2, medium: a stalled body backdates the clock | Fixed | `runRoute` reads the clock once, after the body | `stalled-body.test`: the wait, nine stalled logins, the shared session and the recent PIN |
| F3, low: a wait without an event | Not changed: residual risk | – | – |
| F4, low: four mutants survive | Tests added; the code was right | – | `rate-limit.test`: a limiter that fails, a forwarded address. `ladder.test`: choosing a PIN «sin desbloquear el perfil». `weak-pin.test`: a rejected PIN is not a recent one |
| F5, low: every authorised read writes | Not changed: deferred | – | – |
| Note: threshold 10 written twice | Fixed | The SQL takes `BLOCKING_FAILURES` | `ladder.test`, with 9 and with 11 |
| Note: `pinStopOf` used for the limit alone | Fixed | `rateLimitOf` | The limit on the code screen, already covered |

### Browser QA

| Finding | Result | What changed | Covering test |
|---|---|---|---|
| Q1, medium: «Reintentar» spends PIN attempts | Fixed | A login that fails, or has no answer in 10 seconds, says «No ha podido ser» and empties and enables the pad. It has no «Reintentar» | `pin-session.spec`: only a PIN that a person writes counts. `entry.spec`: the two of E01-REQ-99 about a login |
| Q1, consequence: after a lost answer the next PIN can be another one | Fixed | A refusal no longer settles an earlier login without an answer, so «Atrás» still closes the session that it may have opened | `pin-session.spec`: a later refusal does not hide the session |
| Q2, medium: choosing a PIN can hang | Fixed | «Un momento…», and after 10 seconds «Reintentar» and «Atrás» | `pin-session.spec`: «choosing a PIN without an answer» |
| Q3, medium: the reason of a dead pad is out of view | Fixed | The message comes into view at once, without a transition. Also «No ha podido ser» | `pin-session.spec`: 320 and 360 px, text at 200 % |
| Q4, low: keys that look usable and are not | Fixed | With four digits written, the digits are disabled and «Borrar» is not | `pin-session.spec`: after a failed save |
| Q5, low: the offline band pushes the pad down | Fixed | The screen takes the height that the band leaves | `pin-session.spec`: 360×740 without connection |
| Q6, low: «Borrar» and «Caromagotchi» at 320 px and 200 % | Fixed | Both grow only as far as they fit: there, «Borrar» reaches 22 px and the headings 51 px | `pin-session.spec`: 320 px, text at 200 % |

The Family code keeps «Reintentar». Redeeming counts only against the limit per IP address, whose refusal the person sees («Vas muy deprisa. Espera un minuto.»), and against no profile.

### Residual risks

- **A wait or a block without an event (F3).** A right PIN on the attempt of a threshold is counted first (AD-23). If the batch that opens the session then fails, the wait or the block stands and `security_events` says nothing. Writing the event when a batch fails would be another write on a store that has just failed, and it would be false or repeated when the batch did commit and only its answer was lost. The cost is an owner locked without a trace.
- **Anybody with a device pass can lock a Family out.** Ten wrong PINs, spread over the waits, block an ordinary profile in 4 h 15 min. One failure a day keeps the clan admin out. It lasts until codes and passes can be annulled, in story 1.2.
- **The limiter is several times more permissive than configured.** On `preview`, from one client, 90 sequential requests were all let through and it began to refuse only in parallel bursts, against a configured 60 per 60 s. It refuses bursts but is not an exact ceiling, so E01-REQ-33 is met in kind only. The PIN lockout ladder remains the control that bounds PIN guessing; the guessing of Family codes rests on their 50 bits.
- **A PIN chosen without an answer.** If the server saved the first PIN, its answer was lost and the person goes back and writes another one, the first one stays: the web receives `state_changed` and opens Casa without saying so. The design is silent about it.

### Simplification

`/simplify` ran on the diff of the story with these fixes. Applied: the window of a shared device is beside the other limits of a session, the limit of requests is read in `api-client.ts`, a counter of the PIN choice is gone, and the browser tests share their steps, locators and D1 query.

Deferred, because they are outside the story, change behaviour or gain little:

- One module for the durations that four API files spell out, and one constant for the 60 seconds of the limit.
- The threshold of 5 failures beside the one of 10, with names for the waits that do not count failures.
- `isWeakPin` out of `crypto.ts`, which needs a change in the TypeScript configuration because of the seed script.
- One console watch for the browser tests of both stories; fewer round trips in their checks of the pad.
- `usePause` on top of `useReturn`; one `GET /api/me` instead of two when a phone wakes and reconnects at once.

### Gates after the fixes, 2026-12-26

| Gate | Result |
|---|---|
| `pnpm lint` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | 687/687 |
| `pnpm e2e` | 126/126 |
| `pnpm e2e:preview` | 126/126 |

## Verification & AC Proof

"Unit" is `apps/api/src/features/clan/pin-session.unit.test.ts` unless another file is named. "Journey" is a Chromium script run outside the repository at 360×740, against the dev server and the built output. It is evidence, not a gate. Its answers marked "injected" were given to the page in place of those of the server.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E01-REQ-25 | `isWeakPin` and `newTemporaryPin` in `crypto.ts`, `choosePin` | `crypto.unit`: exactly the ruled list among the 10,000 PINs; unit; Journey | Pass |
| E01-REQ-28, E01-REQ-84 | Reservation in `entry.ts` | Unit: failures 1 to 10; Journey: five real failures | Pass |
| E01-REQ-29 | same | Unit, `member` and `family_admin`; still blocked after 100 days | Pass |
| E01-REQ-30 | same | Unit: failures 10, 11 and 12, and the instant in which the wait ends | Pass |
| E01-REQ-31 | same | Unit: the right PIN is refused, nothing is counted | Pass |
| E01-REQ-32 | same | Unit: 9 at once give 4 `pin_incorrect`, 5 `pin_locked` and one event | Pass |
| E01-REQ-33 | `rate-limiter.ts`, `client-key.ts`, `wrangler.jsonc` | `rate-limiter.unit` against the local simulation; `client-key.unit`; `session-login.test` | Pass locally. On `preview` it limits, but only approximately: met in kind, not as an exact ceiling |
| E01-REQ-34, E01-REQ-85 | `session-lifetime.ts` | `session-lifetime.unit`, to the millisecond | Pass |
| E01-REQ-36 | `entry.tsx` (`resume`), `use-return.ts` | Journey: from Casa and from the choice of PIN | Pass |
| E01-REQ-54 | `login`, `access.ts`, `session-lifetime.ts` | Unit: two Members, the edge of 30 days, no revival after 31 days | Pass |
| E01-REQ-55 | `pipeline.ts` | Unit: neither session nor pass is renewed | Pass |
| E01-REQ-62 | `families.create` in `policy.ts` | Unit with a test route: 10 minutes, 1 ms more, and each role | Pass |
| E01-REQ-75 | `security-log.ts`, `login`, `operator.ts` | Unit: one event for each wait, block, start and rescue, ids only | Pass |
| E01-REQ-86, E01-REQ-87 | `login`, `pin-lockout.ts` | Unit; `pin-lockout.unit` | Pass |
| E01-REQ-92 | `credentialIs` in the batch of `login` | Unit: retired between the check and the batch | Pass |
| E01-REQ-97 | `pin-stop.tsx`, `choose-pin-screen.tsx`, `code-screen.tsx` | Journey: every text, mostly with injected answers | Pass |
| E01-REQ-100 | `reservePinAttempt` | `session-login.test` | Pass |
| E01-REQ-129 | `pin-screen.tsx` | Journey: the pad opens normal and the wait comes from the answer | Pass |
| E01-REQ-130 | `api-client.ts` | Journey, injected: 403 and 429 without envelope; a 403 with it is not a limit | Pass |
| INV-1 | `session-lifetime.ts`, `pipeline.ts` | `pin-session/session-lifetime.test`: an expired session is refused by every route that needs a session (E01-REQ-36) | Pass |
| INV-6 | `security-log.ts`, `client-key.ts` | `pin-session/security-log.test`: the stored rows hold no PIN, code, name or address; `pin-session/rate-limit.test`: the address is stored and logged nowhere | Pass |
| INV-10 | Reservation in `entry.ts`, `credentialIs` in the batch of `login` | `pin-session/concurrency.test`: simultaneous attempts are counted on the server; `pin-session/login-commit.test`: a Member retired or a PIN changed before the commit opens nothing | Pass |

Checks on `preview`, 2026-12-26:

After CI deployed commit `895d847`; the `gates` and `preview` jobs passed.

| Check | Observed |
|---|---|
| Version URLs (F1) | Before the deploy, version `bec9ba63` answered 200 on `/api/health` at its own version URL. After it, with `preview_urls: false`, `bec9ba63`, `7e0f284b` and the newest version answer 404 on their version URLs, and the main `workers.dev` address answers 200. Verified closed |
| Limiter binding on Workers Free (E01-REQ-33) | Cloudflare accepted it at deploy and it limits, approximately. From one client, to `POST /api/device-pass/redeem`: 90 sequential requests, all 401; then 240 with 12 in parallel, 194 answers 401 and 46 answers 429; then 120 over IPv4 only with 8 in parallel, 42 answers 401 and 78 answers 429, under a key apart from the IPv6 /64 one |
| Operator flow and security log (E01-REQ-75) | A temporary operator token was set, the Clan bootstrapped (201), the token deleted and the same call then answered 404. `security_events` held exactly one row, of type `clan_bootstrapped` |

Before the convergence, fourteen rules were broken one at a time in the API code. Each made a unit test fail; the one of the rescue event did so only after its test was added.

The acceptance tests in `apps/api/test/pin-session/` and `e2e/specs/pin-session.spec.ts` cite the requirement that each one proves.

## NOT VERIFIED

- The phone test on `preview` with Safari and with Chrome: a weak PIN refused, and five wrong PINs and then «Prueba en 15 minutos».
- That the limiter shows no cost in the Cloudflare dashboard (a person has to look).
- The seeding of invented families on `preview`, which needs the pepper that the product owner holds.
- The waits, the block and the short session on `preview`.
- Safari, real phones and the timers of a phone that sleeps.
- A screen reader on the new messages. Text at 200 % is tested only in Chromium, for the messages of a stopped pad and of a failure.

## Deferred

| What | Until | Behaviour meanwhile |
|---|---|---|
| A new pass inherits the shared-device history (E01-REQ-132) | 1.2 | A shared tablet that redeems a code again counts as personal, with sessions of 90 days, until a second Member enters |
| `family_code_issued` when the rescue issues a code | 1.2 | Only `clan_admin_pin_reset` is recorded |
| Asking for the PIN after `pin_required` (E01-REQ-102) and `me.verifyPin` | 1.2 | No screen administers yet |
| Renewing the session and the pass only when `last_used_at` is some minutes old (F5) | A design decision | Every authorised read writes one row or two, without limit |
| Unlocking a blocked profile from a screen (E01-REQ-65) | 1.3 | Nobody can unlock a Member who is not the clan admin without touching D1 |

## Rulings and deviations

- **When an expired session is noticed.** Casa makes no request by itself, so nothing would tell it. The web now asks `GET /api/me` with `X-Refresh: auto` when the page becomes visible again or the connection returns. A page left in view does not notice until then. No document fixes this.
- `login` answers `pin_incorrect` when the PIN has changed since the attempt was counted, by comparing the stored HMAC. The wait stands and is recorded.
- After a wait or a limit, its message goes away when the pad works again.
- `Entrar` and the pad stop after `rate_limited`. «Reintentar» on the loading screen and on Casa does not.
- `waitAfterFailure`, a function of the contracts commit, is gone: the SQL is the only ladder, and it takes its durations from `PIN_WAIT_MS`.
- A unit test of story 1.5 kept a session unused for 179 days. It now uses it every 89.

## For UX

| Text or sign | Where | Why |
|---|---|---|
| «Pide ayuda a quien lleva tu familia» | Blocked profile, `resetBy` «family» | The ruling asks for a help line, and `EXPERIENCE.md` only has the one for administrators |
| «Prueba en menos de un minuto», «Prueba en 1 minuto» and other partial amounts | Waits | Ruled by the product owner; not in `EXPERIENCE.md` |
| Icon «!» | Waits, block and limit | `EXPERIENCE.md` gives it only for the weak PIN |
| «Reintentar» stays enabled after a limit | Loading screen, Casa | Accepted for now. On the other screens the control stops for a minute |
| «Vas muy deprisa. Espera un minuto.» on the loading screen, Casa and the new PIN | A limit of the edge there | `EXPERIENCE.md` lists only the code and PIN screens |

For the UX owner, from the browser QA and not changed:

- Nothing warns before the fifth failure, which starts a wait.
- The wait message never says that the PIN was wrong too many times.
- The end of a wait is silent.
- «Escribe tu PIN» after an expired session gives no reason.
- The weak PIN message does not say what makes a PIN easy, and only appears after the second writing.
- «✕» and «!» are characters of the text and not pixel icons.
- The help line of a block nearly touches the card above it.
- The loading screen has no heading, and the focus stays on `body`.

From the fixes:

- `EXPERIENCE.md` («Entrada en curso o sin respuesta») still offers «Reintentar» for a login. The ruling on Q1 removes it.
- At 200 %, «Prueba otra vez», «Muy fácil. Elige otro.» and «No son iguales» can still appear above the visible part: the pad works, so they do not move the page.
- «Entrar» on the Family code screen, and «Salir», have the same gap as Q2: without an answer they stay disabled, with no «Un momento…» and no way out but to reload.

## Human steps

1. Remember that a push empties the `preview` database. Before it, find the URL of an old version and see that it answers, so that step 3 proves something:

   ```sh
   pnpm --filter @caromagotchi/api exec wrangler versions list --env preview
   VERSION_ID="<version id>"
   curl -i "https://$(printf %.8s "$VERSION_ID")-caromagotchi-preview.<subdomain>.workers.dev/api/health"
   ```

   The list has the 10 newest versions. The `Deploy` step of an older CI run also prints its «Current Version ID». The URL starts with the first 8 characters of the id. If it does not answer `{"status":"ok"}` already, the version URLs were off: write it down and go on.
2. Push, and read the `Deploy` step of the `preview` job. If Cloudflare refuses the `ENTRY_LIMITER` binding, stop: it is a decision of the product owner about E01-REQ-33.
3. **F1.** Repeat the `curl` of step 1 with the same old version, some minutes after the deploy. It must no longer answer `{"status":"ok"}`, while `https://caromagotchi-preview.<subdomain>.workers.dev/api/health` still does. If the old version still answers, disable it by hand: Cloudflare dashboard, Workers & Pages, `caromagotchi-preview`, Settings, Domains & Routes, Version URLs, Disable. Repeat the `curl`. If it answers even then, nobody may use `preview`: the old version has neither waits nor limiter and writes to the same database. Stop and tell the product owner.
4. Start the Clan again on `preview` (steps 1 to 3 of story 1.5 in `docs/process/pasos-humanos.md`).
5. Check the limiter, with the final part of the address of the account:

   ```sh
   PREVIEW_ORIGIN="https://caromagotchi-preview.<subdomain>.workers.dev"
   for i in $(seq 1 90); do
     curl -s -o /dev/null -w '%{http_code}\n' -X POST "$PREVIEW_ORIGIN/api/device-pass/redeem" \
       -H "Origin: $PREVIEW_ORIGIN" -H 'Content-Type: application/json' -d '{"code":"zzzzzzzzzz"}'
   done | sort | uniq -c
   ```

   Expected: about 60 answers 401 and the rest 429. The count is approximate.
6. On a phone, with Safari and with Chrome: choose `1234` as the new PIN and see it refused; fail the PIN five times and see «Prueba en 15 minutos».
7. Read the record: `pnpm --filter @caromagotchi/api exec wrangler d1 execute DB --env preview --remote --command "SELECT * FROM security_events ORDER BY occurred_at"`. Only ids, type and instant.
8. Delete `OPERATOR_TOKEN` (step 5 of story 1.5).
9. Check on the bill or the dashboard that the limiter costs nothing (OKR-5).
