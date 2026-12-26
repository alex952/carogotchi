---
title: "El Administrador del Clan abre el juego y entra con su PIN"
ticket: "5"
status: blocked
blocked_reason: "pnpm e2e and pnpm e2e:preview fail in 2 smoke tests of story 1.1 (4 cases each). The file belongs to the test track; the change it needs is in Open items."
interactive: false
review: "none"
baseline_revision: "1fea855"
---

# Story 1.5 – build result

The story is implemented. Lint, types and API tests pass. Both browser gates are red because of one expectation of the 1.1 smoke test, so the status is not `built`. The acceptance tests of the test track are not merged yet, and no independent review has run.

Local URL: `http://localhost:5173` (`pnpm dev`). Built output: `http://localhost:4173` (`pnpm preview`).

## Open items

1. **Smoke test against expected 401.** On a first visit the web asks `GET /api/me` and then `GET /api/profiles`, and `contract.yaml` answers 401 to both. Chromium writes every 401 as a console error, and `e2e/specs/platform-smoke.spec.ts` (E01-REQ-01 and the CSP case of E01-REQ-40) requires no console errors. The listener in `open()` must ignore exactly those two:

   ```ts
   const expected =
     /\/api\/(me|profiles)$/.test(message.location().url) && message.text().includes('401');
   if (message.type() === 'error' && !expected) consoleErrors.push(message.text());
   ```

   Proof: a copy of the suite outside the repository with only that change passes 10/10 on the dev server and 10/10 on the built output. Remembering in the browser that the device is known was rejected: Safari deletes `localStorage` after 7 days without a visit, and the person would have to write the code again with a pass that is still valid.
2. **Do not give `preview` to real people before story 1.4.** Until then nothing limits PIN or code attempts, by design.
3. Everything that needs `preview` or a real phone is NOT VERIFIED (see Human steps).

## Verification

Gate results (2026-12-26): `pnpm lint` exit 0; `pnpm typecheck` exit 0; `pnpm test` 253/253; `pnpm e2e` 6/10, exit 1; `pnpm e2e:preview` 6/10, exit 1.

"Journey" is a Chromium script run outside the repository, at 360×740 and against both the dev server and the built output. It is evidence, not a gate: the acceptance suite is the one of the test track. `clan.unit` is `apps/api/src/features/clan/clan.unit.test.ts`; `pipeline.unit` is `apps/api/src/http/pipeline.unit.test.ts`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E01-REQ-07 | `features/clan/operator.ts` `bootstrapClan` | `clan.unit`; `curl` on the dev server and the build | Pass |
| E01-REQ-08 | same; `clans.singleton` | `clan.unit`, two at once | Pass: `state_changed`, one Family |
| E01-REQ-09, 10 | `http/pipeline.ts` `requireOperator` | `pipeline.unit` | Pass: `not_found` in every case |
| E01-REQ-11 | `resetClanAdmin` | `clan.unit` (sessions closed, unlocked, with and without code) | Pass |
| E01-REQ-14 | `http/policy.ts` | `app.unit`, `pipeline.unit`, `clan.unit` | Pass |
| E01-REQ-16 | `requireOwnOrigin` | `pipeline.unit` | Pass |
| E01-REQ-19 | `redeemFamilyCode`, `family-code.ts`, `access.ts` | `clan.unit`, `family-code.unit`; Journey with a code in lower case without hyphen | Pass: valid at 180 days minus 1 ms, not at 180 days |
| E01-REQ-20 | `listProfiles` | `clan.unit`; Journey | Pass. A retired Member in the list: covered by the query, no unit test |
| E01-REQ-21 | `redeemFamilyCode` | `clan.unit` (replaced, annulled during the redeem); Journey (unknown) | Pass |
| E01-REQ-22 | `crypto.ts` | AD-27 vector; lengths in local D1 | Pass |
| E01-REQ-23, 83 | `login` | `clan.unit`; Journey | Pass |
| E01-REQ-24 | `me.choosePin`, `choose-pin-screen.tsx` | `clan.unit`; Journey, also after a reload | Pass for what exists. Refusing other session actions: deferred |
| E01-REQ-26 | `choose-pin-screen.tsx` | Journey | Pass |
| E01-REQ-27 | `crypto.ts` | AD-27 vector; lengths in local D1 | Pass |
| E01-REQ-35 | `logout`, `home-screen.tsx` | Journey | Pass: back to «Elegir perfil» |
| E01-REQ-39 | `apps/web/src/features/entry` | Journey, screenshots | Pass |
| E01-REQ-41 | `use-online.ts`, `button.tsx` | Journey | Pass: band, disabled actions, keyboard ignored |
| E01-REQ-88 | `http/cookies.ts` | `pipeline.unit`; Journey | Pass in Chromium. Safari on `preview` NOT VERIFIED |
| E01-REQ-89 | `hashToken` | `crypto.unit`; lengths in local D1 | Pass |
| E01-REQ-90 | `apps/web` | Journey: both storages empty, `document.cookie` empty | Pass |
| E01-REQ-91 | `resolveAccess` | Read on every attempt (`pipeline.unit`) | No unit test changes role or status with a session open: left to the acceptance tests |
| E01-REQ-93 | `registeredRoutes()` | None on this track: it is a requirement on the tests | NOT VERIFIED until convergence |
| E01-REQ-94 | `pin-pad.tsx` | Journey: touch, physical keyboard, Tab and Space | Pass |
| E01-REQ-95 | `styles.css`, self-hosted fonts | Journey (four faces loaded), screenshots | Pass; see Rulings |
| E01-REQ-96 | same | Journey: targets, names, focus, 200 % text, reduced motion | Partly: no screen reader and no automated WCAG audit. NOT VERIFIED |
| E01-REQ-98 | `loading-screen.tsx` | Journey with a controlled clock | Pass |
| E01-REQ-99 | `use-action.ts`, `notice.tsx` | Journey with a forced 500 | Pass |
| E01-REQ-139 | `code-screen.tsx` | Journey | Pass |
| E01-REQ-142 | policy, `pin-screen.tsx` | `clan.unit`; Journey without cookies | Pass |
| E01-REQ-144 | `app-config.ts`, `.gitignore` | Only invented values are tracked | Pass in the repository. `preview` NOT VERIFIED |
| E01-REQ-145 | `verifyPin` with `subtle.verify` | `crypto.unit`; reading the code | Pass. Timing is not measured |
| E01-REQ-151 | `apps/api/scripts/seed-invented.ts` | Run with `--local`; entered with a seeded code and PIN | Pass locally. `preview` NOT VERIFIED |

## Deferred

| What | Until | Why |
|---|---|---|
| `forbidden` for other session actions with a temporary PIN (E01-REQ-24) | 1.2 | No other session route exists |
| "Another Family" on `{id}` routes (E01-REQ-93) | 1.2 | No `{id}` route exists |
| Session expiry, waits, `pin_locked`, `pin_too_weak`, IP limit and their texts | 1.4 | Boundary between 1.5 and 1.4 in the epic design |
| Going back to the PIN of the last profile | 1.4 | E01-REQ-36 |
| «Soy nuevo» and «Otra familia» | 1.2 | Their routes do not exist; a dead button would mislead |

## Rulings

- The web never says «Escribe el PIN temporal», because nothing tells it that a PIN is temporary before the login. It says «Escribe tu PIN». Showing it would need a contract change that also reveals the state of a profile.
- «Otra vez» titles the second writing of a new PIN. `EXPERIENCE.md` gives no text for it.
- «Salir» is in the header of the provisional Casa, because «Yo» does not exist yet.
- The profile screen is titled «Elegir perfil» (specification), not «¿Quién eres?» (mockup).
- The Family Code field uses Atkinson Hyperlegible: in Pixelify Sans, B and 8, S and 5 or 2 and Z are easy to confuse.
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
