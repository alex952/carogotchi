---
title: "El Clan tiene el nombre que le pone quien lo instala"
ticket: "8"
status: blocked
blocked_reason: "Implemented, awaiting convergence with the test track: 26 API tests, and on an empty database 226 browser tests, still bootstrap the Clan without clanName or assert the behaviour that this story replaces."
interactive: false
review: "none"
baseline_revision: "a28597ced89e04dce1e05186e6ce70076a6f6823"
---

# Story 1.8 – build result

The six requirements are implemented. The method has no status for «implemented, awaiting convergence», so this file says `blocked`. Nothing else blocks the story.

Contracts commit: `2beb5a7`. Implementation: the commit that adds this file.

## Gates before convergence, 2026-12-27

| Gate | Result |
|---|---|
| `pnpm lint` | exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm test` | `packages/contracts` 26/26; `apps/api` 775/801, 26 expected failures |
| `pnpm e2e` | 248/248 on the local database, which already had a Clan |
| `pnpm e2e:preview` | 248/248 on the same database |
| `pnpm e2e:preview` on an empty database, in a throwaway copy of the worktree | 22/248, 226 expected failures |

CI starts from an empty database, so its browser gates fail until convergence.

### Failing API tests

With a temporary `.default('Los Olivos')` on `clanName`, only two tests fail: «without a Clan name is refused and creates nothing» of `clan.unit.test.ts`, which is right to, and «creates the Clan, the first Family, its code and the clan admin», which asserts the built-in name. So the missing `clanName` explains the other 25.

All files are under `apps/api/test/`.

| File | Tests | Why it is expected |
|---|---|---|
| `entry/operator-bootstrap.test.ts` | «E01-REQ-07: creates the Clan, the first Family, its code and the clan admin» | `BOOTSTRAP` of `support/world.ts` has no `clanName`; it also asserts the stored name `Caro` |
| Same | «E01-REQ-22: the issued code is stored only as its HMAC», «E01-REQ-27: the temporary PIN …», «E01-REQ-07, E01-REQ-19, E01-REQ-24: the issued credentials …», «E01-REQ-07: stores the normalised names», «E01-REQ-08: a second bootstrap …», «E01-REQ-08: of two simultaneous bootstraps …» | Bootstrap without `clanName`: 422 |
| Same | «rejects an empty object …» | Expects three missing fields; there are four |
| Same | The 9 other «rejects …» cases: a Family name of 25 characters, a symbol, a tab, the four invisible names, an unknown avatar and an unknown field (the case of a body that is not an object passes) | The body lacks `clanName`, so `details.fields` also names it |
| `entry/operator-secret.test.ts` | «is accepted in any case», «the Clan cannot be started by an app without a secret …» | Bootstrap without `clanName` |
| `entry/stored-secrets.test.ts` | «holds no code, PIN or token in clear», «holds neither the pepper nor the operator secret» | Same |
| `pin-session/security-log.test.ts` | «the bootstrap records clan_bootstrapped …», «a refused operator command records nothing», «a bootstrap whose event cannot be saved creates nothing» | Same |
| `pin-session/weak-pin.test.ts` | «the bootstrap never issues a weak one» | Same |
| `node/seed-invented.test.ts` | «adds invented Families and Members to the Clan …» | Its own bootstrap body has no `clanName` |

### Failing browser tests, on an empty database

All 226 fail with `validation_failed`, `fields: ["clanName"]`, from the bootstrap of `freshClanAdmin` in `e2e/support/clan.ts`. With the temporary default, 248/248 pass.

| File | Failures, per project (mobile and desktop) |
|---|---|
| `e2e/specs/entry-notices.spec.ts` | 61, all of the file |
| `e2e/specs/pin-session.spec.ts` | 27, all of the file |
| `e2e/specs/entry.spec.ts` | 25; the six of «screens that need no Clan» pass |

## Verification & AC Proof

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E01-REQ-162 | `bootstrapClan` in `apps/api/src/features/clan/operator.ts` | `clan.unit`: « Los   Olivos » is answered, stored and said by `Me` as «Los Olivos» | Pass |
| E01-REQ-163 | `bootstrapRequestSchema` in `packages/contracts/src/clan.ts` | `clan.unit`: without a name and with 25 characters, `validation_failed` on `clanName` and no Clan or Family. `clan.unit` of contracts. Both failed before the change | Pass |
| E01-REQ-164 | `Me.clanName` from `clans.name` (`entry.ts`) | `clan.unit`, as for E01-REQ-162. No screen names the Clan | Pass. The screens are checked in story 1.2 |
| E01-REQ-165 | The built-in constant is gone | No whole word `Caro`, in any case, in `apps/*/src`, `packages/*/src` or `apps/api/scripts`. The seeding script keeps its own invented names | Pass in the implementation track. The tests are swept by the test track |
| E01-REQ-166 | `groupNameSchema` and `displayNameSchema` | `clan.unit` of contracts: 12/13 and 24/25, normalisation and rejected characters | Pass |
| E01-REQ-167 | No change: `h1` and `.title` of `styles.css` | Static page with the built CSS and fonts at 360 and 320 px, with 24-character names with and without spaces, in a screen title, a header row beside an avatar and a button and a profile tile: no clipping and no horizontal scroll | Pass. No screen shows these names yet |
| INV-1 | `clanName` only in `Me` and in the operator's answer | `meSchema` and `bootstrapResponseSchema` are the only responses with it | Pass |
| INV-10 | `Me` reads the stored row | As above | Pass |

## Rulings applied

- The seeding script keeps its own invented Families, «Los Pinos» and «Los Robles».
- `apps/api/scripts/invented-names.ts` is deleted: nothing imported it.

## For story 1.2

- A name of 24 characters does not always need two lines: a narrow one fits in one at 360 px.
- In the two-column tile of «Elegir perfil», which shows Member names of at most 12 today, 24 characters take up to four lines. A list of Families in that layout would not meet «a second line».

## NOT VERIFIED

- Convergence with the acceptance tests of the test track.
- A phone on `preview`.
- Long names on real screens, which arrive with story 1.2, and with text at 200 %.

## Human steps

After convergence. The commands are in `docs/process/pasos-humanos.md`, story 1.5.

1. Push and wait for the `preview` job. The push empties the D1 of `preview`.
2. Set a new `OPERATOR_TOKEN` on `preview`.
3. Start the Clan with an invented `clanName`.
4. Seed the invented data.
5. Delete `OPERATOR_TOKEN` and check the 404.
6. On a phone, enter the game.
