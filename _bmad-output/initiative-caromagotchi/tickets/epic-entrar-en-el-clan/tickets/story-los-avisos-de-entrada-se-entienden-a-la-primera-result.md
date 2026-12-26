---
title: "Los avisos de entrada se entienden a la primera"
ticket: "7"
status: built
interactive: false
review: "none"
baseline_revision: "e981021d8dc7b36c6f8a831c1f3acae1cd08633c"
---

# Story 1.7 – build result

The two tracks have converged and every gate passes. Nothing was left undecided. The security review of the diff and the check on a phone are not done (see «NOT VERIFIED»).

Contracts commit: `9a8335b`. Implementation: `d10576c`. Acceptance tests: `6451f7d`. Merge: `397dd22`. Convergence: the commit that says so in its message.

## Convergence

The merge had no conflicts.

| Gate | First run, before any change | Final run, 2026-12-26 |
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

## Verification & AC Proof

"Journey" is a Chromium script of 15 checks, run outside the repository at 360×740 against the dev server, and at 320 and 360 px with text at 200 % where it says so. It is evidence, not a gate. "Pipeline" and "Session" are `apps/api/src/http/pipeline.unit.test.ts` and `apps/api/src/features/clan/pin-session.unit.test.ts`. The acceptance tests of each requirement, which carry its identifier, are in `apps/api/test/entry-notices/`, `apps/api/test/node/weak-pin-single-rule.test.ts` and `e2e/specs/entry-notices.spec.ts`.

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

- The security review of the diff that the story asks for before merging.
- A phone on `preview`, Safari, and a screen reader on the new messages.
- That a person understands the icon without reading.

## For UX

- Each step now opens at its top. `EXPERIENCE.md` does not say so. With text at 200 %, the second writing of the PIN also opens at its top, so the person scrolls down to the lower keys again.
- The icon does not grow with the text of the system, like the other icons.

No text outside `EXPERIENCE.md` was added.

## Human steps

1. Review the security of the diff of `apps/api/src` and `packages/contracts/src`: `git diff e981021 -- apps/api/src packages/contracts/src`.
2. Push and wait for the `preview` job. The push empties the D1 of `preview`: start the Clan again with steps 1 to 3 of story 1.5 in `docs/process/pasos-humanos.md`.
3. On a phone, with Safari and with Chrome, on `preview`: write `1234` as the new PIN and see «Muy fácil. Elige otro.» at once, with the hint. Choose another one and leave. Fail the PIN four times and read «Te quedan 2 intentos» and «Te queda 1 intento». Turn on flight mode and see the band with its icon, with nothing dimmed.
4. Delete the operator secret: `pnpm --filter @caromagotchi/api exec wrangler secret delete OPERATOR_TOKEN --env preview`.
