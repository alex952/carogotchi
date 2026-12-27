---
title: "El Clan tiene el nombre que le pone quien lo instala"
ticket: "8"
status: built
blocked_reason: ""
interactive: false
review: "independent"
baseline_revision: "a28597ced89e04dce1e05186e6ce70076a6f6823"
---

# Story 1.8 – build result

The six requirements are implemented and the two tracks have converged: every gate passes and no test is left undecided.

Contracts commit: `2beb5a7`. Implementation: `29f016a`. Acceptance tests: `33fb45d`, merged in `432c0f4`. Convergence: the commit after the merge.

Phases 3 and 5 of `docs/process/epic-loop.md` are complete. The documentation drift check (phase 6) has not run.

## Gates after convergence, 2026-12-27

| Gate | First run, on the merge commit | Final |
|---|---|---|
| `pnpm lint` | exit 0 | exit 0 |
| `pnpm typecheck` | failed: `test/support/invented-names.ts` imported a deleted module | exit 0 |
| `pnpm test` | `packages/contracts` 26/26; `apps/api` 290/290, with 30 of 56 files failing to load | `packages/contracts` 26/26; `apps/api` 862/862 |
| `pnpm e2e` | 248/248 | 248/248 |
| `pnpm e2e:preview` | 248/248 | 248/248 |

Each browser run started from an empty local D1 (`.github/scripts/empty-d1.sh --local`, then `pnpm db:migrate`).

## Convergence

- One failure, on the test side: `apps/api/test/support/invented-names.ts` re-exported `apps/api/scripts/invented-names.ts`, which the implementation had deleted. The support file now defines the names itself. No assertion changed.
- `apps/api/test/CONTRACTS-1.8.md` and a comment of `e2e/support/invented-names.ts` no longer point at the deleted module or describe the contracts commit as the current state.
- No implementation defect was found.

## Mutations

Twenty mutations of the implementation, in a throwaway clone. Each was caught by at least one test: `clanName` optional with a built-in default (the scan and behavioural tests both fail with `Caro`, behavioural ones alone with another name), unvalidated, accepting null and empty, checked after `state_changed`, stored raw or altered, a constant in the answer of bootstrap, login or `Me`, a rescue or a second bootstrap that overwrites it, each length limit moved by one, each field with the other rule and invisible code points accepted. No test was added.

## Verification & AC Proof

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E01-REQ-162 | `bootstrapClan` in `apps/api/src/features/clan/operator.ts` | `clan-name/bootstrap-clan-name.test.ts` and `clan.unit`: « Los   Olivos » is answered, stored and said by `Me` as «Los Olivos» | Pass |
| E01-REQ-163 | `bootstrapRequestSchema` in `packages/contracts/src/clan.ts` | `clan-name/bootstrap-clan-name.test.ts`: every invalid form answers `validation_failed` on `clanName` and creates nothing, also on a Clan already started. `clan.unit` of the API and of contracts | Pass |
| E01-REQ-164 | `Me.clanName` from `clans.name` (`entry.ts`) | `clan.unit`, as for E01-REQ-162. No screen names the Clan | Pass. The screens are checked in story 1.2 |
| E01-REQ-165 | The built-in constant is gone | No whole word `Caro`, in any case, in `apps/*/src`, `packages/*/src` or `apps/api/scripts`. The seeding script keeps its own invented names | Pass. `node/no-built-in-names.test.ts` scans the tracked files of `apps/`, `packages/` and `e2e/`. It matches whole words only, a limit that is accepted |
| E01-REQ-166 | `groupNameSchema` and `displayNameSchema` | `clan-name/name-lengths.test.ts` and `clan.unit` of contracts: 12/13 and 24/25, normalisation and rejected characters | Pass |
| E01-REQ-167 | No change: `h1` and `.title` of `styles.css` | Static page with the built CSS and fonts at 360 and 320 px, with 24-character names with and without spaces, in a screen title, a header row beside an avatar and a button and a profile tile: no clipping and no horizontal scroll | Pass. No screen shows these names yet |
| INV-1 | `clanName` only in `Me` and in the operator's answer | `meSchema` and `bootstrapResponseSchema` are the only responses with it | Pass |
| INV-10 | `Me` reads the stored row | As above | Pass |

## Review

An independent code review found no defect in the runtime code: the fixes are tests, one fixture value and small clean-ups. Each new or changed check of F4, F5 and F6 and of the narrowed scan was seen to fail against a mutation, which was then reverted.

| Finding | Outcome | Covered by | Mutation seen to fail |
|---|---|---|---|
| F2 – a fixture value with a real-looking surname | Fixed: it is now `Leo-Inventado`. No other surname or real person's name was found in the tracked files of `apps/`, `packages/` and `e2e/` | `platform/request-logs.test` | The pipeline logs the URL or the body |
| F4 – nothing failed if a name was logged (AD-16) | Fixed, tests only | `clan-name/bootstrap-clan-name.test`: «the names and the logs» (bootstrap and login) | A `console.log` of each name tried, in the bootstrap and in the login |
| F5 – the response schema normalised a name before the test compared it | Fixed: the tests compare the JSON strings as sent | `clan-name/bootstrap-clan-name.test`: bootstrap, login and `Me` | `Me` or the bootstrap answers in NFD; the bootstrap answers with spaces |
| F6 – trimming was only tested with U+0020 | Fixed, test only: the current behaviour is pinned for the three names. AD-28 only says «sin espacios en los extremos» | `packages/contracts/src/clan.unit.test`: «white space other than U+0020» | Only U+0020 trimmed; any white space collapsed inside a name |

The scan for built-in names now leaves out only `CONTRACTS-1.8.md` and itself. It does not forbid the surname of F2: the rule would have to write it in a tracked file of a public repository. Git history is not rewritten, so the old value is still in it.

Simplifications applied: the redundant `BOOTSTRAP` override of `pin-session.unit.test.ts` is gone; `captureConsole` is shared in `test/support/console.ts`; `expectSent` is built on `expectOk`; `clan.unit.test.ts` uses the invented-name constants and its `redeemed` helper.

Deferred: merging the two tables of stored names in `bootstrap-clan-name.test.ts`, and making `e2e/support/invented-names.ts` re-export the API one (each track keeps its own).

Gates after the review fixes, 2026-12-27: `pnpm lint` and `pnpm typecheck` exit 0; `pnpm test` `packages/contracts` 122/122 and `apps/api` 864/864; `pnpm e2e` 248/248; `pnpm e2e:preview` 248/248.

## Rulings applied

- The seeding script keeps its own invented Families, «Los Pinos» and «Los Robles».
- `apps/api/scripts/invented-names.ts` is deleted: nothing imported it.

## For story 1.2

- A name of 24 characters does not always need two lines: a narrow one fits in one at 360 px.
- In the two-column profile tile of «Elegir perfil», a name of 24 characters takes up to four lines. That tile shows Member names today, of at most 12, so there is nothing to fix now. A list of Families in that layout would not meet «a second line».
- E01-REQ-167 and the screen part of E01-REQ-164 are checked there.

Recorded by the review:

- Family uniqueness is on the normalised key, and the contract needs an error for a duplicate.
- Names that look alike are stored as different ones: the apostrophes U+0027 and U+02BC, and Latin and Cyrillic letters. AD-28 may need an amendment.
- Check the layout with 24 wide characters without spaces, and with text at 200 %.
- Right-to-left names need `<bdi>` or `dir="auto"`.
- Renaming the Clan should reuse the rule of group names and log ids only.
- `Me` is a strict schema: once production exists, a new field breaks tabs that are already open.

## NOT VERIFIED

- A phone on `preview`.
- Long names on real screens, which arrive with story 1.2, and with text at 200 %.
- Right-to-left names on screen.

## Human steps

The commands are in `docs/process/pasos-humanos.md`, story 1.5.

1. Push and wait for the `preview` job. The push empties the D1 of `preview`.
2. Set a new `OPERATOR_TOKEN` on `preview`.
3. Start the Clan on `preview` with an invented `clanName`.
4. Seed the invented data.
5. Delete `OPERATOR_TOKEN` and check the 404.
6. On a phone, enter the game.
