---
title: "Cada Familia entra desde su móvil"
ticket: "2"
status: blocked
blocked_reason: "slice A implemented, awaiting convergence; slice B not built"
interactive: false
review: "none"
baseline_revision: "586bb1276b18be245f30d8f3bb6d2b4da53e0abd"
---

# Story 1.2 – build result

Step 3b is built in two slices. This file covers **slice A, entry and «Yo»** (17 requirements). Slice B, administration (E01-REQ-15, 37, 42 to 46, 53, 101, 102, 103, 133, 146 and 168), is not built: its eight routes still answer `internal` to whoever the policy allows, and Clan (administración) is a placeholder with its title and «Atrás».

Contracts commit: `ca1a046`. Implementation of slice A: the commit that adds this file. The acceptance tests of slice A are written in another worktree and have not met this code.

## Gates, 2026-12-27

| Gate | Result |
|---|---|
| `pnpm lint` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | `packages/contracts` 133/133; `apps/api` 1226/1227, one expected failure |
| `pnpm e2e` | 242/248, six expected failures (three tests, on mobile and desktop) |
| `pnpm e2e:preview` | 242/248, the same six |

Each browser suite started from an empty local D1.

## Existing tests that fail, and why each is expected

| Test | Reason |
|---|---|
| `apps/api/test/entry/all-routes.test.ts`, «POST /api/device-pass/release without a session changes nothing» | It expects the 500 of the contracts commit. The route now answers 200, as `contract.yaml` says |
| `e2e/specs/entry.spec.ts:236`, «enters, chooses a PIN, leaves and enters again» | It looks for «Salir» on Casa. It moved to «Yo» |
| `e2e/specs/entry-notices.spec.ts:389`, «absent when the session that expired is of another profile» | Same |
| `e2e/specs/entry-notices.spec.ts:927`, «Casa» without connection | Same: the only button of Casa is now «Yo» |

A copy of both specs outside the repository, which only goes through «Yo», passes on mobile and desktop: nothing else in them is broken.

## Verification & AC Proof

`new-profile` and `own-profile` are the unit tests beside the code in `apps/api/src/features/clan/`. «Walk» is a scripted run in Chromium at 360×740 against the dev server.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E01-REQ-47 | `createProfile` in `entry.ts`; `new-profile-screen.tsx`, `profile-form.tsx` | `new-profile`: 201 with `Me`, role `member`, session and event. Walk: from «Soy nuevo» to Casa | Pass |
| E01-REQ-48 | `profiles.create` needs a pass; guard `statusIs` | `new-profile`: `unauthenticated` with a released pass and with one annulled in between | Pass |
| E01-REQ-49 | `displayNameSchema`, in the web and in the API | `new-profile`: `validation_failed`, nothing saved. Walk: «Ese nombre no vale» | Pass |
| E01-REQ-50 | `createProfile`, `updateProfile`, index `members_active_name` | Both unit tests, also when the name is taken in between. Walk: «Ese nombre ya está» | Pass |
| E01-REQ-51 | Count and guard `activeMembersBelow` | `new-profile`: full Family, two for the last place and a place taken in between | Pass |
| E01-REQ-52 | `members.family_id`, `members.created_at` | `new-profile` reads the row | Pass |
| E01-REQ-56 | `openSession`, shared with `login` | `new-profile`: the session of the kid is gone and one is left | Pass |
| E01-REQ-57 | `releaseDevice` | `new-profile`: no session row, cookie removed. Walk: dialog and «Código de Familia» | Pass |
| E01-REQ-58 | `updateProfile` in `own-profile.ts`; `me-screen.tsx` | `own-profile`: `GET /api/profiles` shows it. Walk: Casa shows the new name | Pass |
| E01-REQ-59 | `changePin` | `own-profile`: one session left and the new PIN stored. Walk: «PIN cambiado» | Pass |
| E01-REQ-60 | `reserveSessionPinAttempt`, `checkSessionPin` | `own-profile`: four `pin_incorrect` without `details`, then `unauthenticated` without them; eight at once; the profile's own count untouched. Walk: back at the PIN of the same profile, without a line | Pass |
| E01-REQ-61 | `less-motion.ts` | Walk: `localStorage` holds `less-motion` and nothing else. It sends no request by construction | Pass |
| E01-REQ-104 | `styles.css` | Browser: no animation with «Menos movimiento», one without it. `entry.spec.ts:410` covers `prefers-reduced-motion` | Pass |
| E01-REQ-131 | `createProfile` | `new-profile`: `version` goes from 1 to 2, once for two simultaneous attempts at the last place | Pass |
| E01-REQ-132 | `redeemFamilyCode` with `inheritPassHistory` | `new-profile`: after a released and an annulled pass, the session with the next code ends in 30 minutes; without a pass it does not | Pass |
| E01-REQ-149 | `releasePass` | `new-profile`: the row stays, `released` | Pass |
| E01-REQ-150 | `resolveAccess`, as before | `new-profile`: list, new profile and login answer `unauthenticated` | Pass |
| INV-1, INV-2 | Policy and pass guard | E01-REQ-48 and 150 | Pass |
| INV-6 | `member_joined` holds ids only; the preference stays on the device | `new-profile`, walk | Pass |
| INV-10 | Every message of success follows an answer | Walk | Pass |

Also checked by hand in a browser: 320 px with text at 200 % without sideways scroll, a wide name on several lines, the offline state of «Yo», the focus on «No» and back on «Otra familia», and Esc and the back of the browser closing the dialog.

## Rulings

- Ruling: after an expired session or a fifth wrong PIN in «Cambiar PIN», the person returns to «Yo» and not to the pad – that pad has the same title as the login, so a second one right after it reads as a failure – cheap to change (`RETURNS` in `entry.tsx`).
- Ruling: the fifth wrong PIN of «Cambiar PIN» leads to the PIN of the same profile – `EXPERIENCE.md`, «Sesión caducada», wins over the rulings file, whose «Elegir perfil» is for the PIN of administration – slice B has to settle that difference.
- Ruling: `family_full` on a retry of a lost request also says «Puede que ya estés. Busca tu nombre.» – `contract.yaml` says that the first request may have taken the last place – one condition in `refusalOf`.
- Ruling: «Soy nuevo» opens with the first avatar chosen – there is no text for a missing one.
- Ruling: when a tab comes back into view and the session is of another profile, it shows that profile – otherwise «Guardar» would rename somebody else.
- Ruling: an avatar is named «Dibujo 1» to «Dibujo 8» for a screen reader – no document names them.

## NOT VERIFIED

- Two phones and a shared device, by a person.
- Safari, and any phone on `preview`.
- A screen reader.
- Two windows side by side with different profiles: neither comes back into view, so the one behind does not notice.

## Human steps

1. After the push, start the Clan on `preview` again and try «Soy nuevo», «Yo» and «Otra familia» with two phones and a shared device.
