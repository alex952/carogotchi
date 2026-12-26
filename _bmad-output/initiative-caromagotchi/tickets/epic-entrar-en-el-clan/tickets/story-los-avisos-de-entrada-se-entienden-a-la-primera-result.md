---
title: "Los avisos de entrada se entienden a la primera"
ticket: "7"
status: built
interactive: false
review: "security review and browser QA, 2026-12-26: fixed"
baseline_revision: "e981021d8dc7b36c6f8a831c1f3acae1cd08633c"
---

# Story 1.7 – build result

The two tracks have converged, the findings of the security review and of the exploratory browser QA are fixed or recorded, and every gate passes. One decision awaits the product owner's acknowledgement (F1). The check on a phone is not done (see «NOT VERIFIED»).

Contracts commit: `9a8335b`. Implementation: `d10576c`. Acceptance tests: `6451f7d`. Merge: `397dd22`. Convergence: `706bc5b`. Review fixes: the commit that says so in its message.

## Convergence

The merge had no conflicts.

| Gate | First run, before any change | Last run of the convergence, 2026-12-26 |
|---|---|---|
| `pnpm install --frozen-lockfile` | exit 0 | exit 0 |
| `pnpm lint` | exit 0 | exit 0 |
| `pnpm typecheck` | exit 0 | exit 0 |
| `pnpm test` | `packages/contracts` 13/13; `apps/api` 791/791 | 13/13; 796/796 |
| `pnpm e2e` | 190/194 | 200/200 |
| `pnpm e2e:preview` | 190/194 | 200/200 |

One test failed, at two widths and in two projects, in both browser gates:

| Test | Clause | Verdict | Fix |
|---|---|---|---|
| `entry-notices.spec`, «at 320 px / 360 px with text at 200 % the hint is in view when the screen opens», mobile and desktop | E01-REQ-156: «WHILE la web pide elegir un PIN nuevo […] la web deberá mostrar» the hint. Ruling: a newly opened screen starts at its top | Implementation wrong, low severity, not of security. A step kept the scroll position of the one before; it was so before this story | `apps/web/src/app/use-steps.ts`: each step starts at its top, and the browser no longer restores its own position. The title and the hint are in view together at both widths, so nothing had to give |

No test was found wrong and no assertion was changed. No defect of security was found: the code of `apps/api/src` and `packages/contracts/src` did not change.

**Mutations.** 37 changes to the API and the shared rule, one at a time, against the acceptance tests: 35 were caught at first. Then 11 to the web, against `entry-notices.spec` with the browser tests below already in it: 10 were caught at first. The other three were gaps in the tests, not in the code, and are caught now.

| Property without an acceptance test | Test added in |
|---|---|
| `not_found` is bare for a Member retired during the login, after the third or fourth failure was counted | `entry-notices/attempts-left.test` |
| The answers that warn write only the count and the `version` of the profile, once | Same |
| Each step opens at its top, also with the back and forward of the browser, which restores its own position | `entry-notices.spec` |
| The line of the expired session is seen while an answer is awaited, and «No ha podido ser» takes its place | Same. No test covered this ruling |
| The line does not come back with the forward of the browser | Same |

## Review fixes

The specs are `e2e/specs/entry-notices.spec.ts` unless another file is named. «Old web» means the new browser tests run against `apps/web/src` of `706bc5b`: 22 of 61 failed there (project mobile). The icon check stops the tests of the band before the rest, so those were also proven with one mutation at a time.

| Finding | State | Covering test | Fails against |
|---|---|---|---|
| F1 – `attemptsLeft` tells the count of everyone together | No code change. See «Residual risks» | – | – |
| F2 – the band can cover a message | Fixed: nothing is brought into view under the band, and a message comes into view again when the band appears | «the band moves no key…»; «no message of «Elige un PIN nuevo» moves the keys», with a failed save and then no connection | Without the margin of the band; without the second reveal |
| F3 – order of `state_changed` and `pin_too_weak` inside the command | Test added. The code was right | `pin-session/weak-pin.test.ts`, «also when the PIN stops being temporary once the request is authorised» | The two checks swapped: 422 instead of 409 |
| F4 – `details` could be logged | Test added. The code was right | `platform/request-logs.test.ts`, «the details of a refusal reach the answer and not the log» | A `console.log(details)` in `fail` |
| F5 – focus after the server refuses a weak PIN | Assertion added. The code was right | «if the server is the one that refuses it, the same is seen» | A pad that is mounted again and does not take the focus back |
| Q1 – the keys move after a warning | Fixed: see «The pad stays still» | «no message of «Escribe tu PIN» moves the keys», «the line of the expired session does not move the keys», at 320×640 and 360×740, with normal text and at 200 % | Old web, at 200 % |
| Q2 – three messages out of view | Fixed: they come into view as the others do, and the pad does not move | The same, from the top and from the bottom of the page | Old web; without the reveal of the weak PIN |
| Q3 – the line shown for a session that was closed | Fixed: the tabs of a browser tell each other when they may have changed the session. If another tab did, no line | «absent when the session that expired is of another profile» | Old web |
| Q4 – the line may not be announced | Fixed: the text comes 100 ms after its live region | «it is written into a live region that was already on the page» | Old web |
| Q5 – the band pushes the pad down | Fixed with Q1 | «the band moves no key…» | The pad back in the flow of the page |
| Q6 – the line has no card or sign | Fixed: `WarningCard`, with «!» and the same text | «shown above the pad, stays while the PIN is typed…» | Old web |
| Q7 – the offline icon is weak | Fixed: 16×16 at twice its size, four rising bars in `cream` and a cross in `coral` beside them | `expectOfflineBand` checks the grid and the size. The drawing was judged by eye | Old web |

**The pad stays still.** The digits and the pad are `position: sticky` at the bottom of the window, and the rest of the screen scrolls behind them. No space has to be reserved for a message, so it holds for any length and size of text. To leave room for the words, a key is 64 px high also with large text (at 200 % it was 128 px), and grows only if its figure needs it. In a window less than 480 px high the pad scrolls with the page, because it would hide the rest.

Also changed because of it:

- The line height of a heading shrinks with its letters on narrow screens, so that the hint is still in view when «Elige un PIN nuevo» opens at 320 px with text at 200 %.
- A step goes to its top before it is drawn and not after, so that its message can come into view. The focus of a new screen no longer scrolls.
- «Reintentar» comes into view with its message.
- `expectInView` now also fails if something lies over the message. Before, it only looked at the window.

**Gates after the fixes**, 2026-12-27: `pnpm lint` and `pnpm typecheck` exit 0; `pnpm test` 13/13 and 798/798; `pnpm e2e` 248/248; `pnpm e2e:preview` 248/248. In the run before, one `pnpm e2e` test failed: «the screen moves to the warning of 2, without a transition», on desktop. It read the scroll positions after a check that changes the size of the window. It reads them before now, with the same assertion, and passed 64 times out of 64.

**Simplification.** Applied: two API tests use the helpers `update` and `rowById`; the margin of the band belongs to the page and not to each message; the second notice between tabs is also sent if the request fails. Deferred, with the reason:

- `checkSession` could confirm the session again when the profile is the same, and switch Casa to the profile that entered in another tab. It changes behaviour.
- `reachHome` is in two browser specs, and the disabled style is checked in three places. One of the files is of story 1.4.
- `expectExpired` of `session-lifetime.test.ts` could use `expectExpiredReason`, and two tests have the same mapper of answers. Files of story 1.4.
- `Notice` could hold «Reintentar» instead of a selector that adds its height.
- `WrongPinCard` could be one card with a condition. The three texts are easier to compare with `EXPERIENCE.md` as they are.
- The server test of the 10,000 PINs could take a sample. It would no longer be exhaustive.
- The browser tests could start Wrangler once per group of invented profiles.

## Residual risks

- **F1, `attemptsLeft`.** Anyone with a valid device pass for the Family who submits a wrong PIN for an active profile learns whether it has exactly three or four consecutive failures from everyone together (no `details` means one or two, or that the PIN changed during the attempt). By comparing answers over time they learn whether someone entered correctly in between. It reveals no role, nor who failed or when. Its practical value is small: it removes the risk of tripping a wait by accident, and four silent guesses per login of the owner were already possible.
- **`reason: "expired"`.** Only the holder of the cookie of that session learns that the session still exists, that its Member is active and that some limit has passed. By repeating the request they learn when it is deleted or the Member retired. The weekly clean-up arrives with story 1.6.
- **Another tab.** After another tab signs in, signs out or tries a PIN, the first one shows no line until it signs in or loads again, also if the session that expired was its own. It is the safe side: without certainty, no line.
- **At 320×640 with text at 200 % and without connection**, «PIN bloqueado» with its help line, and the line of the expired session, are taller than the room between the band and the pad. The person scrolls to read them whole.
- **In a window less than 480 px high** the pad is in the flow of the page. Two lines of message are reserved, so a longer one, or the band, can still move it.

## Decisions awaiting the product owner's acknowledgement

- **F1.** What `attemptsLeft` discloses, exactly as under «Residual risks». Recommendation of the orchestrator: accept.

## Verification & AC Proof

"Journey" is a Chromium script of 15 checks, run outside the repository at 360×740 against the dev server, and at 320 and 360 px with text at 200 % where it says so. It is evidence, not a gate. "Pipeline" and "Session" are `apps/api/src/http/pipeline.unit.test.ts` and `apps/api/src/features/clan/pin-session.unit.test.ts`. The acceptance tests of each requirement, which carry its identifier, are in `apps/api/test/entry-notices/`, `apps/api/test/node/weak-pin-single-rule.test.ts` and `e2e/specs/entry-notices.spec.ts`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E01-REQ-152 | `login` in `apps/api/src/features/clan/entry.ts:169`, `pinWarningOf` in `pin-lockout.ts` | Session: failures 1 to 4 for two roles; nine at once give one 2 and one 1. `pin-lockout.unit` | Pass |
| E01-REQ-153 | `isSamePin` in `entry.ts:161` | Session: a PIN changed during the login, on failures 3, 4 and 5; `pin_locked` from the fifth. Without the guard, two tests fail | Pass. Unknown, retired and other-Family profiles: existing `ladder.test`, which compares whole answers |
| E01-REQ-154 | `WrongPinCard` and `reveal` in `apps/web/src/features/entry/pin-screen.tsx` | Journey: four real failures with both texts; at 200 % the card is whole in view | Pass |
| E01-REQ-155 | `isSessionExpired` in `api-client.ts`; `findStart`, `findProfiles`, `resume` and `useReturn` in `entry.tsx`; `pin-screen.tsx` | Journey: expired on Casa and on an action, with the line; closed, without it; the three rulings below | Pass |
| E01-REQ-156 | `choose-pin-screen.tsx` | Journey: both writings and beside «Muy fácil. Elige otro.»; last row of the pad in view at 360×740; not on «Escribe tu PIN» | Pass. «Cambiar PIN» of «Yo» arrives with story 1.2 and reuses this screen |
| E01-REQ-157 | `complete` in `choose-pin-screen.tsx` | Journey: `1234`, `1111` and `1999` refused at once, no request, empty and enabled pad; an injected `pin_too_weak` still goes back to the first writing | Pass |
| E01-REQ-158 | `packages/contracts/src/pin.ts` | `pin.unit`: exactly the ruled list among the 10,000 PINs; `weak-pin.test`; `seed-invented.test` in plain Node; one copy of the list in the code | Pass |
| E01-REQ-159 | `app.tsx`, `NoSignalIcon` in `icon.tsx` | Journey: the icon is visible in the band and the keys do not move | Pass. Whether it is understood without reading needs a person |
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

- A phone on `preview`, Safari and Firefox: the browser tests run only in Chromium.
- A real screen reader. The tests check that the live region is there before its text, not what is heard.
- The security review has not been repeated on the fixes. The code of `apps/api/src` and `packages/contracts/src` did not change with them.
- That a person understands the icon without reading.

## For the UX owner

Not fixed on purpose:

- A child may read the hint «No vale 1234, 1111 ni un año» as the whole list, and may not take «un año» for four figures.
- The warning does not say what happens at zero.
- A warning that is no longer true can stay in a second tab.
- «✕» is a glyph of the system font and may differ from one device to another.
- The labels of the buttons use the body font, while the prose of `DESIGN.md` says that the display font is for short labels. The specification contradicts itself.
- With text at 200 % the second writing opens at its top. The keys are in view now, but at 320 px «Otra vez» is behind the pad until the person scrolls.

To correct in the UX system, which this story does not edit:

- `EXPERIENCE.md`, «Mensaje que detiene el teclado, o fallo» and UXQ-19 still say that «Prueba otra vez», «Muy fácil. Elige otro.» and «No son iguales» do not come into view. The ruling on Q2 says that they do.
- `DESIGN.md` gives sizes in `rem`. The height of the keys and the space inside the cards of a message are in px now, so that the words have room with large text.

Notes of the build:


- Each step now opens at its top. `EXPERIENCE.md` does not say so.
- The icon does not grow with the text of the system, like the other icons.

No text outside `EXPERIENCE.md` was added.

## Human steps

1. Acknowledge F1, or ask for another answer.
2. Push and wait for the `preview` job. The push empties the D1 of `preview`: start the Clan again with steps 1 to 3 of story 1.5 in `docs/process/pasos-humanos.md`.
3. On a phone, with Safari and with Chrome, on `preview`: write `1234` as the new PIN and see «Muy fácil. Elige otro.» at once, with the hint. Choose another one and leave. Fail the PIN four times and read «Te quedan 2 intentos» and «Te queda 1 intento». Turn on flight mode and see the band with its icon, with nothing dimmed. Repeat it with the largest text of the system: the keys stay where they are.
4. Delete the operator secret: `pnpm --filter @caromagotchi/api exec wrangler secret delete OPERATOR_TOKEN --env preview`.
