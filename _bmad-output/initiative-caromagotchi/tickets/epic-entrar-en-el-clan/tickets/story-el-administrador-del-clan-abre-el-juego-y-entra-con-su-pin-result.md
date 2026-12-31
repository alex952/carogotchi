---
title: "El Administrador del Clan abre el juego y entra con su PIN"
ticket: "5"
status: done
interactive: false
review: "independent"
baseline_revision: "e5c8a1b"
---

# Story 1.5 – build result

The story is implemented, its two tracks have converged, and the findings of an independent security review and of an exploratory browser QA are fixed. Every gate passes.

Local URL: `http://localhost:5173` (`pnpm dev`). Built output: `http://localhost:4173` (`pnpm preview`).

## Open items

1. **Do not give `preview` to real people before story 1.4.** Until then nothing limits PIN or code attempts, by design.
2. Everything that needs `preview` or a real phone is NOT VERIFIED (see Human steps).
3. **For UX:** «Otra vez», «Salir» in the header of the provisional Casa and «Estamos preparando el juego. Vuelve pronto.» are not in `EXPERIENCE.md`. They are marked in `e2e/support/labels.ts`.
4. **For UX:** State Patterns asks for the last screen dimmed («atenuado») without connection. The web shows the band and the disabled actions of E01-REQ-41, but does not dim the rest. `DESIGN.md` forbids partial transparency, so how to dim it is open.

5. **For the architecture:** AD-14 allows one session per browser, but the batch of `session.login` in the epic design only deletes the session of the cookie, so two simultaneous logins left two. The login now also deletes the other sessions of the pass. The row of that table does not say it yet.
6. **For UX:** `EXPERIENCE.md` does not say how to leave a login that never answers. See S4 below.
7. `ux-system-caromagotchi.md` still names Pixelify Sans in its summary, and `contract.yaml` describes `DisplayName` without the amendment of AD-28.

## Review and QA

Security review and browser QA of 2026-12-26. Each fix has a test that fails against the old behaviour, seen by mutating or reverting the code. API tests are under `apps/api`; the browser ones are in `e2e/specs/entry.spec.ts`.

| Finding | Severity | Outcome | Covered by |
|---|---|---|---|
| S1 – no test for the retired Member in `resolveAccess` | Medium | Fixed, test only | `me.test`: «has no session on any route» |
| S2 – three surviving mutants | Low | Fixed, tests only | `session-login.test` (wait cleared), `crypto.unit` (whole alphabet), `clan.unit` (renewal) |
| S3 – session actions allowed a temporary PIN by default | Low, needed by 1.2 | Fixed. Exceptions: `me.read` and `me.choosePin`, plus the actions open to anyone and those of the pass. `me.updateProfile` is in the policy already, without a route, as the first action with the default rule | `me.test`: «a temporary PIN allows only…» |
| S4 – an abandoned login opened the profile | High | Fixed. «Atrás» and the browser back wait for the login. After 10 s without an answer, or after a failure, they work again: the web cancels the login and logs out before it shows the profiles. The server keeps one session per pass | «nobody can leave a login…», «a login given up with…» (2), `session-login.test`: «two logins at once…» |
| S5 – no limit on the body | Low | Fixed: 4 KiB, `validation_failed` with no fields; 10 names at most in `details.fields` | `pipeline.unit` |
| S6 – the list order revealed the clan admin | Low | Fixed: by `display_name_key`. The browser tests read the name of the admin from the local D1 | `profiles.test`: «the order is by name…» |
| S7 – `watchConsole` hid any 401 | Low | Fixed: each step names its paths | «the console watch reports…» |
| S8 – invisible names | Low | Fixed in the shared schema; AD-28 amended | `operator-bootstrap.test`: «the invisible letters…» |
| Q1 – «Elegir perAl» | High | Fixed | «headings and names use the display font…» |
| Q2 – back left the page | Medium | Fixed with the History API (`use-steps.ts`). An entry holds only its depth. Choosing a PIN undoes the back; from Casa, back leaves the page | «back and forward…», «neither back nor forward…», «from Casa…», «after a reload…» |
| Q3 – focus lost on the pad | Medium | Fixed: the pad stays on the page | «the focus and the live region…», «a login that fails…» |
| Q4 – code cut at 200 % | Medium | Fixed: 24 px at 100 %; at 200 % it grows only to 29 px at 360 px and 26 px at 320 px | «at … px with text at … % nothing is cut» (4) |
| Q5 – keys overlapped at 320 px and 200 % | Low | Fixed. A single word wider than the line still breaks («Caromagotchi» at 320 px and 200 %) | Same 4 tests |
| Q6 – a login that never answers | Low | Fixed: «Un momento…», «Reintentar» at 10 s, «No ha podido ser» if it fails | «a login that does not answer…» |
| Q7 – no «Atrás» on «Otra vez» | Low | Fixed | "«Atrás» on the second writing…" |

The display font is now Jersey 20, chosen by the product owner on 2026-12-26, with `display` at 34 px and `title` at 26 px.

**Noted, not fixed:** the open outline of the cloud avatar and the rest of the provisional 8×8 art; the two-panel desktop layout, the device frame, the place of the toasts and the tab bar (later stories); the dimmed state without connection (open item 4); the slow state of the other actions of these screens (code, new PIN, «Salir»), which show only the failed one.

**NOT VERIFIED:** Safari and real phones, the back gesture of iOS and Android, a screen reader, `preview`.

## Convergence

The first run of the acceptance tests against the implementation found no defect in the implementation. No file under `src` changed.

| Failing on the first run | Clause | Verdict and fix |
|---|---|---|
| Login: unknown, retired and other-Family profiles; repeated logout (2 API tests) | «Orden de una petición», step 7, and AD-25: every authorised request renews the pass and changes its `version` | Test wrong: it took the renewal for a change. It now ignores only the `version` of the pass |
| The nine journeys of the clan admin (18 browser cases in each gate) | None: they stopped before the product | Test helper wrong: it refused a local Clan with the Members of `pnpm seed:invented`. It now finds the clan admin by the role that the login answers |
| First journey, once it could run (2 browser cases) | Story 1.5, Notes: provisional Casa with a header; «Yo» comes with story 1.2 | Test wrong: it opened «Yo» first. «Salir» is in the header |
| Smoke test of story 1.1 (3 cases in `e2e`, 4 in `e2e:preview`) | `contract.yaml`: 401 for `/api/me` and `/api/profiles` without session or pass | Test out of date: it ignores exactly those two |

The security properties were checked by breaking the implementation in 54 ways, one at a time, and restoring it. Every one makes an acceptance test fail. Four needed new tests: the attempt counted before the PIN is checked, the constant-time comparison of the operator secret, the guard of the Family in the rescue and the limit before the body. `apps/api/test/node/seed-invented.test.ts` is new too.

## Verification

Gate results after the review fixes (2026-12-26): `pnpm lint` exit 0; `pnpm typecheck` exit 0; `pnpm test` 507/507; `pnpm e2e` 72/72; `pnpm e2e:preview` 72/72, on a used local D1.

"Journey" is a Chromium script run outside the repository, at 360×740 and against both the dev server and the built output. It is evidence, not a gate: the gates run the acceptance tests in `apps/api/test/entry` and `e2e/specs/entry.spec.ts`, which cite each requirement. `clan.unit` is `apps/api/src/features/clan/clan.unit.test.ts`; `pipeline.unit` is `apps/api/src/http/pipeline.unit.test.ts`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E01-REQ-07 | `features/clan/operator.ts` `bootstrapClan` | `clan.unit`; `curl` on the dev server and the build | Pass |
| E01-REQ-08 | same; `clans.singleton` | `clan.unit`, two at once | Pass: `state_changed`, one Family |
| E01-REQ-09, E01-REQ-10 | `http/pipeline.ts` `requireOperator` | `pipeline.unit`; `entry/operator-secret.test` | Pass: `not_found` in every case |
| E01-REQ-11 | `resetClanAdmin` | `clan.unit` (sessions closed, unlocked, with and without code) | Pass |
| E01-REQ-14 | `http/policy.ts` | `app.unit`, `pipeline.unit`, `clan.unit` | Pass |
| E01-REQ-16 | `requireOwnOrigin` | `pipeline.unit` | Pass |
| E01-REQ-19 | `redeemFamilyCode`, `family-code.ts`, `access.ts` | `clan.unit`, `family-code.unit`; Journey with a code in lower case without hyphen | Pass: valid at 180 days minus 1 ms, not at 180 days |
| E01-REQ-20 | `listProfiles` | `clan.unit`; Journey | Pass. `profiles.test` covers a retired Member |
| E01-REQ-21 | `redeemFamilyCode` | `clan.unit` (replaced, annulled during the redeem); Journey (unknown) | Pass |
| E01-REQ-22 | `crypto.ts` | AD-27 vector; lengths in local D1 | Pass |
| E01-REQ-23, E01-REQ-83 | `login` | `clan.unit`; Journey; `entry/session-login.test` | Pass |
| E01-REQ-24 | `me.choosePin`, `choose-pin-screen.tsx` | `clan.unit`; Journey, also after a reload | Pass: other session actions are `forbidden` |
| E01-REQ-26 | `choose-pin-screen.tsx` | Journey | Pass |
| E01-REQ-27 | `crypto.ts` | AD-27 vector; lengths in local D1 | Pass |
| E01-REQ-35 | `logout`, `home-screen.tsx` | Journey | Pass: back to «Elegir perfil» |
| E01-REQ-39 | `apps/web/src/features/entry` | Journey, screenshots | Pass |
| E01-REQ-41 | `use-online.ts`, `button.tsx` | Journey | Pass: band, disabled actions, keyboard ignored |
| E01-REQ-88 | `http/cookies.ts` | `pipeline.unit`; Journey | Pass in Chromium. Safari on `preview` NOT VERIFIED |
| E01-REQ-89 | `hashToken` | `crypto.unit`; lengths in local D1 | Pass |
| E01-REQ-90 | `apps/web` | Journey: both storages empty, `document.cookie` empty | Pass |
| E01-REQ-91 | `resolveAccess` | Read on every attempt (`pipeline.unit`) | Pass: `me.test` changes role and status with a session open |
| E01-REQ-93 | `registeredRoutes()` | `all-routes.test` | Pass for the 9 routes that exist. Routes with `{id}`: deferred |
| E01-REQ-94 | `pin-pad.tsx` | Journey: touch, physical keyboard, Tab and Space | Pass |
| E01-REQ-95 | `styles.css`, self-hosted fonts | Journey (four faces loaded), screenshots | Pass; see Rulings |
| E01-REQ-96 | same | Journey: targets, names, focus, 200 % text, reduced motion | Partly: no screen reader and no automated WCAG audit. NOT VERIFIED |
| E01-REQ-98 | `loading-screen.tsx` | Journey with a controlled clock | Pass |
| E01-REQ-99 | `use-action.ts`, `notice.tsx` | Journey with a forced 500 | Pass |
| E01-REQ-139 | `code-screen.tsx` | Journey | Pass |
| E01-REQ-142 | policy, `pin-screen.tsx` | `clan.unit`; Journey without cookies | Pass |
| E01-REQ-144 | `app-config.ts`, `.gitignore` | Only invented values are tracked | Pass in the repository. `preview` NOT VERIFIED |
| E01-REQ-145 | `verifyPin` with `subtle.verify` | `crypto.unit`; reading the code | Pass. Timing is not measured |
| E01-REQ-151 | `apps/api/scripts/seed-invented.ts` | `seed-invented.test`, which enters through the real Worker with the seeded codes and PINs | Pass locally. `preview` NOT VERIFIED |
| INV-1 | `http/policy.ts`, `resolveAccess` | `entry/all-routes.test`: every registered route without a session changes nothing, and another Family sees nothing; `entry/profiles.test`: the pass shows only the names and avatars of its Family | Pass |
| INV-6 | `0002_clan_access.sql`: the personal data of `members` are `display_name` (with its key) and `avatar_id` | `entry/stored-secrets.test`: no code, PIN or token in clear; `platform/request-logs.test`: no personal data in the request log. No test asserts the list of columns: that is from reading the migration | Pass |
| INV-10 | `resolveAccess` reads D1 on each request; the web stores nothing (E01-REQ-90) | `entry/me.test`: a role changed or a Member retired in D1 shows on the next request | Pass |

## Deferred

| What | Until | Why |
|---|---|---|
| "Another Family" on `{id}` routes (E01-REQ-93) | 1.2 | No `{id}` route exists |
| Session expiry, waits, `pin_locked`, `pin_too_weak`, IP limit and their texts | 1.4 | Boundary between 1.5 and 1.4 in the epic design |
| Going back to the PIN of the last profile | 1.4 | E01-REQ-36 |
| «Soy nuevo» and «Otra familia» | 1.2 | Their routes do not exist; a dead button would mislead |

## Rulings

- The web never says «Escribe el PIN temporal», because nothing tells it that a PIN is temporary before the login. It says «Escribe tu PIN». Showing it would need a contract change that also reveals the state of a profile.
- «Otra vez» titles the second writing of a new PIN. `EXPERIENCE.md` gives no text for it.
- «Salir» is in the header of the provisional Casa, because «Yo» does not exist yet.
- The profile screen is titled «Elegir perfil» (specification), not «¿Quién eres?» (mockup).
- The Family Code field uses Atkinson Hyperlegible: the display font confuses similar letters (in Jersey 20, I and l).
- Zod runs with `jitless` in the web. Its probe for `eval` broke the CSP.
- The seed command asks for `AUTH_PEPPER`, so that the invented codes and PINs work.
- `login` reads the profile again after the reservation, instead of using the row it returns, so the first attempt and the repeated ones follow one path.
- Avatars and icons are provisional art of 8×8 pixels with the palette of `DESIGN.md`, not 16×16.

## Human steps

From the root of the repository, in one terminal, after the steps of story 1.1. Steps 1 and 2 go **before** the pull request: the Worker does not start without `AUTH_PEPPER`, so the deploy would fail.

1. `AUTH_PEPPER=$(openssl rand -hex 32)` and save it in the password manager (`printf %s "$AUTH_PEPPER" | pbcopy`).
2. `printf %s "$AUTH_PEPPER" | pnpm --filter @caromagotchi/api exec wrangler secret put AUTH_PEPPER --env preview`
3. Open or update the pull request and wait for the `preview` job. It empties D1, so steps 4 to 9 are needed after each run.
4. `OPERATOR_TOKEN=$(openssl rand -hex 32)`
5. `printf %s "$OPERATOR_TOKEN" | pnpm --filter @caromagotchi/api exec wrangler secret put OPERATOR_TOKEN --env preview`
6. `PREVIEW_ORIGIN="https://caromagotchi-preview.<subdomain>.workers.dev"`, without a final slash, and then:

   ```sh
   curl --fail-with-body -X POST "$PREVIEW_ORIGIN/api/operator/bootstrap" \
     -H "Authorization: Bearer $OPERATOR_TOKEN" -H "Origin: $PREVIEW_ORIGIN" \
     -H 'Content-Type: application/json' \
     -d '{"familyName":"Caro Uno","adminDisplayName":"Inventado","adminAvatarId":"avatar-1"}'
   ```

   Keep `familyCode` and `temporaryPin`: they are shown once.
7. `AUTH_PEPPER="$AUTH_PEPPER" pnpm seed:invented --env preview --remote`. It prints the invented codes and PINs once.
8. `pnpm --filter @caromagotchi/api exec wrangler secret delete OPERATOR_TOKEN --env preview`
9. Repeat step 6: it must answer 404.
10. On a phone, with Safari and with Chrome: write the code, pick the profile, write the temporary PIN, choose another, «Salir», enter again.
11. Security review of the authentication and session diff before merging.
