---
title: "Los avisos de entrada se entienden a la primera"
ticket: "7"
status: blocked
blocked_reason: "Implemented, awaiting convergence with the test track: 18 acceptance tests of story 1.4 still assert the behaviour that this story replaces."
interactive: false
review: "none"
baseline_revision: "e981021d8dc7b36c6f8a831c1f3acae1cd08633c"
---

# Story 1.7 – build result

The ten requirements are implemented. The method has no status for «implemented, awaiting convergence», so this file says `blocked`. Nothing else blocks the story.

Contracts commit: `9a8335b`. Implementation: the commit that adds this file.

## Gates before convergence, 2026-12-26

| Gate | Result |
|---|---|
| `pnpm lint` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | `packages/contracts` 13/13; `apps/api` 694/711, 17 expected failures |
| `pnpm e2e` | 124/126, 2 expected failures (one test, mobile and desktop) |
| `pnpm e2e:preview` | 124/126, the same 2 expected failures |

### Failing tests

Each one is on the list at the end of `apps/api/test/CONTRACTS-1.7.md`, and each fails on the assertion that the list names. No other test fails.

| File | Tests | Assertion that fails |
|---|---|---|
| `apps/api/test/pin-session/ladder.test.ts` | «from the first failure to the tenth and beyond», for `member`, `family_admin` and `clan_admin` | `expectIncorrect`: no `details` on failure 3 |
| Same | «after a wait, the right PIN … resets count and wait, and the ladder starts again», for the three roles | Same |
| `apps/api/test/pin-session/session-lifetime.test.ts` | «every use starts the 90 days again» | `expectExpired`: no `details` |
| Same | «daily use does not stretch a session past 365 days» | Same |
| Same | «after two Members entered, the session lasts 30 minutes unused» | Same |
| Same | «applies to a session that was already open» | Same |
| Same | «the 30 days count from the last use, so an expired session never comes back (AD-24)» | Same |
| Same | «renews on use, 30 minutes at a time» | Same |
| Same | «the 365 days apply to it as well» | Same |
| Same | «automatic refreshes do not keep a shared device open» | Same |
| Same | «nor a personal one past 90 days» | Same |
| Same | «answers as one that does not exist, without touching cookies or rows» | Same |
| Same | «the pass survives, and the PIN of the same profile opens a new session» | Same |
| `e2e/specs/pin-session.spec.ts` | «says so and starts the choice again, with the focus on the pad», mobile and desktop | `chooseTwice(page, '1234')` waits for «Otra vez» |

## Verification & AC Proof

"Journey" is a Chromium script of 15 checks, run outside the repository at 360×740 against the dev server, and at 320 and 360 px with text at 200 % where it says so. It is evidence, not a gate. "Pipeline" and "Session" are `apps/api/src/http/pipeline.unit.test.ts` and `apps/api/src/features/clan/pin-session.unit.test.ts`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E01-REQ-152 | `login` in `apps/api/src/features/clan/entry.ts:169`, `pinWarningOf` in `pin-lockout.ts` | Session: failures 1 to 4 for two roles; nine at once give one 2 and one 1. `pin-lockout.unit` | Pass |
| E01-REQ-153 | `isSamePin` in `entry.ts:161` | Session: a PIN changed during the login, on failures 3, 4 and 5; `pin_locked` from the fifth. Without the guard, two tests fail | Pass. Unknown, retired and other-Family profiles: existing `ladder.test`, which compares whole answers |
| E01-REQ-154 | `WrongPinCard` and `reveal` in `apps/web/src/features/entry/pin-screen.tsx` | Journey: four real failures with both texts; at 200 % the card is whole in view | Pass |
| E01-REQ-155 | `isSessionExpired` in `api-client.ts`; `findStart`, `findProfiles`, `resume` and `useReturn` in `entry.tsx`; `pin-screen.tsx:91` | Journey: expired on Casa and on an action, with the line; closed, without it; the three rulings below | Pass |
| E01-REQ-156 | `choose-pin-screen.tsx:103` | Journey: both writings and beside «Muy fácil. Elige otro.»; last row of the pad in view at 360×740; not on «Escribe tu PIN» | Pass. «Cambiar PIN» of «Yo» arrives with story 1.2 and reuses this screen |
| E01-REQ-157 | `complete` in `choose-pin-screen.tsx:80` | Journey: `1234`, `1111` and `1999` refused at once, no request, empty and enabled pad; an injected `pin_too_weak` still goes back to the first writing | Pass |
| E01-REQ-158 | `packages/contracts/src/pin.ts` | `pin.unit`: exactly the ruled list among the 10,000 PINs; `weak-pin.test`; `seed-invented.test` in plain Node; one copy of the list in the code | Pass |
| E01-REQ-159 | `app.tsx:12`, `offline` in `icon.tsx` | Journey: the icon is visible in the band and the keys do not move | Pass. Whether it is understood without reading needs a person |
| E01-REQ-160 | `Button` (unchanged) and `styles.css` | Journey: `mist`, dashed border, no shadow; no element with opacity under 1 or a filter | Pass |
| E01-REQ-161 | `expiryOf` in `apps/api/src/http/pipeline.ts:205`; `readSession` in `access.ts` | Pipeline: session routes and pass routes, and between two attempts. `access.unit`: the three limits; closed, unknown and retired. Without the route guard, two tests fail | Pass |
| INV-1 | `policy.ts` decides as before and does not read the mark | Pipeline; `authorise.test` | Pass |
| INV-6 | The answers add a number from 1 to 2 or a fixed word | `auth.unit`: strict schemas | Pass |
| INV-10 | The number comes from the row that the atomic reservation returns | Session: nine at once | Pass |

## Rulings applied

- A retired Member's expired session gets no `details`.
- The line of the expired session stays while the person types and goes away with the first answer to an attempt. No other PIN message is seen with it.
- It appears only when the web itself goes to the PIN screen. After a reload, or after going back and choosing any profile, it does not. The browser's forward button does not bring it back either.
- The hint stays on both writings.

Ruling: an attempt without an answer in 10 seconds, or that fails, also removes the line – «No ha podido ser» takes its place and two messages must not be seen together – cost if wrong: one condition in `pin-screen.tsx`.

Ruling: while the answer to an attempt is awaited, the line is seen above «Un momento…» – the ruling keeps it until the first answer – cost if wrong: one condition.

## NOT VERIFIED

- Convergence with the acceptance tests of the test track.
- The security review of the diff that the story asks for before merging.
- A phone on `preview`, Safari, and a screen reader on the new messages.
- That a person understands the icon without reading.

## For UX

- With text at 200 % at 320 px, a new screen keeps the scroll of the one before. Somebody who comes from the PIN pad arrives at «Elige un PIN nuevo» with the title and the hint above the visible part. It happened with the title before this story, and `EXPERIENCE.md` does not list the hint among what scrolls into view (UXQ-19).
- The icon does not grow with the text of the system, like the other icons.

No text outside `EXPERIENCE.md` was added.

## Human steps

1. Review the security of the diff of `apps/api/src` and `packages/contracts/src`: `git diff e981021 -- apps/api/src packages/contracts/src`.
2. After convergence, push and wait for the `preview` job. The push empties the D1 of `preview`: start the Clan again with steps 1 to 3 of story 1.5 in `docs/process/pasos-humanos.md`.
3. On a phone, with Safari and with Chrome, on `preview`: write `1234` as the new PIN and see «Muy fácil. Elige otro.» at once, with the hint. Choose another one and leave. Fail the PIN four times and read «Te quedan 2 intentos» and «Te queda 1 intento». Turn on flight mode and see the band with its icon, with nothing dimmed.
4. Delete the operator secret: `pnpm --filter @caromagotchi/api exec wrangler secret delete OPERATOR_TOKEN --env preview`.
