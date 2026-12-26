---
title: "El PIN y la sesión resisten a quien no es su dueño"
ticket: "4"
status: blocked
blocked_reason: "pnpm e2e and pnpm e2e:preview fail until the test track changes one line of e2e/support/client.ts (see Open items, 1)"
interactive: false
review: "none"
baseline_revision: "2d6b912"
---

# Story 1.4 – build result

The implementation is complete. Lint, types and API tests pass. The two browser gates fail as committed, because of a test helper that this track may not edit. With that one line corrected in a copy outside the repository, both pass 72/72. The status changes to `built` when the correction lands and both gates are repeated.

Contracts commit: `3db3cc4`.

## Open items

1. **Test helper, blocks the browser gates.** `useOwnAddress` in `e2e/support/client.ts` gives each test an address `2001:db8::xxxx`. The limiter now counts IPv6 by its /64 prefix, so all those addresses are one client and the suite passes 60 requests a minute. Fix: `2001:db8:${suffix}::1`.
2. **`apps/api/test/CONTRACTS-1.4.md` is behind the rulings:** the limiter key, the list of weak PINs, the partial waits, the help line of a blocked profile and its OPEN items.
3. The acceptance tests of the test track have not run against this code.
4. Everything that needs `preview` or a real phone is NOT VERIFIED (see below).
5. A security review of the diff is still due before merging (story, Notes).

## Verification & AC Proof

Gates on the committed code, 2026-12-26:

| Gate | Result |
|---|---|
| `pnpm lint` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | exit 0, 555/555 |
| `pnpm e2e` | **exit 1**, 70/72. The two that fail change from run to run |
| `pnpm e2e:preview` | **exit 1**, 70/72. The same; both pages showed «Vas muy deprisa. Espera un minuto.» |
| Both suites with the line of open item 1 corrected, in a copy | exit 0, 72/72 each |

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

Fourteen rules were broken one at a time in the API code. Each made a test fail; the one of the rescue event did so only after its test was added.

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
| «Vas muy deprisa. Espera un minuto.» on the loading screen, Casa and the new PIN | A limit of the edge there | `EXPERIENCE.md` lists only the code and PIN screens |

## Human steps

1. Before the push: land open item 1 and repeat the gates. A push empties the `preview` database.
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
