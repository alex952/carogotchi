---
title: "El PIN y la sesión resisten a quien no es su dueño"
ticket: "4"
status: built
interactive: false
review: "none"
baseline_revision: "2d6b912"
---

# Story 1.4 – build result

The two tracks have converged: the acceptance tests, written without reading the code, run against the implementation and every gate passes. No question was left undecided. The code review of phase 5 and the security review of the diff are still due.

Contracts commit: `3db3cc4`. Implementation: `e25014e`. Acceptance tests: `167da9d`.

## Open items

1. Everything that needs `preview` or a real phone is NOT VERIFIED (see below).
2. A security review of the diff is due before merging (story, Notes).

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

## Verification & AC Proof

"Unit" is `apps/api/src/features/clan/pin-session.unit.test.ts` unless another file is named. "Journey" is a Chromium script run outside the repository at 360×740, against the dev server and the built output. It is evidence, not a gate. Its answers marked "injected" were given to the page in place of those of the server.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E01-REQ-25 | `isWeakPin` and `newTemporaryPin` in `crypto.ts`, `choosePin` | `crypto.unit`: exactly the ruled list among the 10,000 PINs; unit; Journey | Pass |
| E01-REQ-28, 84 | Reservation in `entry.ts` | Unit: failures 1 to 10; Journey: five real failures | Pass |
| E01-REQ-29 | same | Unit, `member` and `family_admin`; still blocked after 100 days | Pass |
| E01-REQ-30 | same | Unit: failures 10, 11 and 12, and the instant in which the wait ends | Pass |
| E01-REQ-31 | same | Unit: the right PIN is refused, nothing is counted | Pass |
| E01-REQ-32 | same | Unit: 9 at once give 4 `pin_incorrect`, 5 `pin_locked` and one event | Pass |
| E01-REQ-33 | `rate-limiter.ts`, `client-key.ts`, `wrangler.jsonc` | `rate-limiter.unit` against the local simulation; `client-key.unit`; `session-login.test` | Pass locally. Real limiter NOT VERIFIED |
| E01-REQ-34, 85 | `session-lifetime.ts` | `session-lifetime.unit`, to the millisecond | Pass |
| E01-REQ-36 | `entry.tsx` (`resume`), `use-return.ts` | Journey: from Casa and from the choice of PIN | Pass |
| E01-REQ-54 | `login`, `access.ts`, `session-lifetime.ts` | Unit: two Members, the edge of 30 days, no revival after 31 days | Pass |
| E01-REQ-55 | `pipeline.ts` | Unit: neither session nor pass is renewed | Pass |
| E01-REQ-62 | `families.create` in `policy.ts` | Unit with a test route: 10 minutes, 1 ms more, and each role | Pass |
| E01-REQ-75 | `security-log.ts`, `login`, `operator.ts` | Unit: one event for each wait, block, start and rescue, ids only | Pass |
| E01-REQ-86, 87 | `login`, `pin-lockout.ts` | Unit; `pin-lockout.unit` | Pass |
| E01-REQ-92 | `credentialIs` in the batch of `login` | Unit: retired between the check and the batch | Pass |
| E01-REQ-97 | `pin-stop.tsx`, `choose-pin-screen.tsx`, `code-screen.tsx` | Journey: every text, mostly with injected answers | Pass |
| E01-REQ-100 | `reservePinAttempt` | `session-login.test` | Pass |
| E01-REQ-129 | `pin-screen.tsx` | Journey: the pad opens normal and the wait comes from the answer | Pass |
| E01-REQ-130 | `api-client.ts` | Journey, injected: 403 and 429 without envelope; a 403 with it is not a limit | Pass |

Before the convergence, fourteen rules were broken one at a time in the API code. Each made a unit test fail; the one of the rescue event did so only after its test was added.

The acceptance tests in `apps/api/test/pin-session/` and `e2e/specs/pin-session.spec.ts` cite the requirement that each one proves.

## NOT VERIFIED

- The real limiter of Cloudflare, that the Free plan accepts its binding, and that `CF-Connecting-IP` arrives as expected. An offline `wrangler deploy --dry-run` for `preview` lists the binding.
- The waits, the block and the short session on `preview`.
- Safari, real phones and the timers of a phone that sleeps.
- A screen reader, text at 200 % and 320 px on the new messages.

## Deferred

| What | Until | Behaviour meanwhile |
|---|---|---|
| A new pass inherits the shared-device history (E01-REQ-132) | 1.2 | A shared tablet that redeems a code again counts as personal, with sessions of 90 days, until a second Member enters |
| `family_code_issued` when the rescue issues a code | 1.2 | Only `clan_admin_pin_reset` is recorded |
| Asking for the PIN after `pin_required` (E01-REQ-102) and `me.verifyPin` | 1.2 | No screen administers yet |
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

## Human steps

1. Remember that a push empties the `preview` database.
2. Push, and read the `Deploy` step of the `preview` job. If Cloudflare refuses the `ENTRY_LIMITER` binding, stop: it is a decision of the product owner about E01-REQ-33.
3. Start the Clan again on `preview` (steps 1 to 3 of story 1.5 in `docs/process/pasos-humanos.md`).
4. Check the limiter, with the final part of the address of the account:

   ```sh
   PREVIEW_ORIGIN="https://caromagotchi-preview.<subdomain>.workers.dev"
   for i in $(seq 1 90); do
     curl -s -o /dev/null -w '%{http_code}\n' -X POST "$PREVIEW_ORIGIN/api/device-pass/redeem" \
       -H "Origin: $PREVIEW_ORIGIN" -H 'Content-Type: application/json' -d '{"code":"zzzzzzzzzz"}'
   done | sort | uniq -c
   ```

   Expected: about 60 answers 401 and the rest 429. The count is approximate.
5. On a phone, with Safari and with Chrome: choose `1234` as the new PIN and see it refused; fail the PIN five times and see «Prueba en 15 minutos».
6. Read the record: `pnpm --filter @caromagotchi/api exec wrangler d1 execute DB --env preview --remote --command "SELECT * FROM security_events ORDER BY occurred_at"`. Only ids, type and instant.
7. Delete `OPERATOR_TOKEN` (step 5 of story 1.5).
8. Check on the bill or the dashboard that the limiter costs nothing (OKR-5).
9. Security review of the lockout and session diff before merging.
