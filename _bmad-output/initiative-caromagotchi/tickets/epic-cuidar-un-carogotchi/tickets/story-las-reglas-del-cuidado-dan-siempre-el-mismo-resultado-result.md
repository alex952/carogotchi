---
title: "Las reglas del cuidado dan siempre el mismo resultado"
ticket: "1"
status: blocked
blocked_reason: "converged; independent review, simplify and doc drift pending"
interactive: false
review: "pending"
baseline_revision: "da9d450"
---

# Story 2.1 – build result

Contracts commit: `69cf6b4`. Implementation: `4e1b5bd`. Acceptance tests: `deb4e4f`. Merge: `9cbf738`. The fixes of the convergence are the commit after it.

## Convergence

The merge had no conflicts and left no `unimplemented.unit.test.ts`. «First run» is the merge as it came, before any change.

| Gate | First run | Final run, 2026-12-27 |
|---|---|---|
| `pnpm lint` | exit 0 | exit 0 |
| `pnpm typecheck` | exit 0 | exit 0 |
| `pnpm test`, `packages/contracts` | 133/133 | 133/133 |
| `pnpm test`, `packages/content` | 5/5 | 5/5 |
| `pnpm test`, `packages/rules` | 252/252 | 276/276 |
| `pnpm test`, `apps/api` | 1722/1722 | 1723/1723 |

The browser tests were not run: the story has no screen or route.

No test failed on the first run, so none needed arbitration. The two readings that the test track asked to check hold: «meter full» and `too_tired` come from the figures of `care` (a hard-coded 5760 or 2160 fails), and an action that makes it `sad` sets `sadSince = lastUpdatedAt` and gives `became_sad`.

**One defect of the implementation**, found by reading: `heal` did not clip to `statMax` (`packages/rules/src/care.ts:156`), against E02-REQ-07. The content cannot reach it, because its `floor` is 2880, but the schema accepts a `floor` over `statMax`. Fixed, with a test that failed before.

**Mutations.** 197 changes, one at a time, to `care.ts`, `clan-day.ts` and the three schemas, against the acceptance tests alone. 161 were caught at first. New tests catch 28 of the other 36. One more change, `heal` without clipping, was added after the fix and is caught: 190 of 198.

| Property without an acceptance test | Test added in |
|---|---|
| The 1440 minutes of sadness are compared in milliseconds | `rules/advance` |
| A sleeper that starts with exactly 1440 of `energy` gets well at the next minute | `rules/advance` |
| It does not wake with 7199, even in a minute worked out by itself | `rules/advance` |
| `hatch` sets awake, `well` and growth 0 whatever the egg has | `rules/care-actions` |
| `rebase` moves an instant of 0: only null is no instant | `rules/rebase` |
| Unknown keys and negative, fractional or missing figures in the rest of the content (16 cases) | `rules/content` |
| `startOfClanDay` uses the offset at the start of the day, in a zone where that matters | `api/clan-day/other-zone` |

The 8 left:

- Six give the same results. Five make a segment end earlier than needed, and the rule of one minute takes over. The other rounds the time since the last warming down to whole minutes, and the interval is in whole minutes.
- Two are not settled by any document, and no test asserts them: a `warmthToHatch` of 0 and an empty `name` of a Species. The schemas refuse both.

**Determinism.** The whole suite of `rules` gave the same results in Los Angeles, Tokyo, Kiritimati and St. John's, with locales `en_US`, `ja_JP`, `tr_TR` and `C`. A separate probe of 20 000 states through the eight functions gave the same digest in the four. The tests of the Clan day pass in plain Node in Los Angeles and Tokyo, besides workerd.

## Verification & AC Proof

`rules/` is `packages/rules/test/`, `api/` is `apps/api/test/`. The code is `packages/rules/src/care.ts` unless it says otherwise.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E02-REQ-01, 02 | `metersOf`, `lowStats` | `rules/care-actions`, `rules/advance` | Pass |
| E02-REQ-03, 04 | `advance` | `rules/advance`: 59 s and 30 s left over, `now` before | Pass |
| E02-REQ-05, 06, 08 | `changePerMinute`, `applyMinute` | `rules/advance`: A, C and adult; `rules/properties` | Pass |
| E02-REQ-07 | `clip` | `rules/advance`, `rules/care-actions`, `rules/properties` | Pass, after the fix |
| E02-REQ-09, 10, 11, 12 | `applyMinute`, `settled` | `rules/advance`: B, C and D; `rules/care-actions` | Pass |
| E02-REQ-13, 14, 15 | `applyMinute`, `advance`, `hatch`, `evolve` | `rules/advance`, `rules/care-actions` | Pass |
| E02-REQ-16 | `transitionId` | `rules/advance` | Pass |
| E02-REQ-17 | `advance` | `rules/properties`: reference and cuts with two seeds; probe above | Pass |
| E02-REQ-18 | `minutesToNextChange` | `rules/properties`: 10^11 minutes at once. The number of segments is not measured | Pass |
| E02-REQ-19, INV-5 | `applyCare` | `rules/care-actions`: E; `rules/properties`: recovery | Pass |
| E02-REQ-20 | The eight functions | `api/node/care-rules-boundaries`, `rules/properties` | Pass |
| E02-REQ-21 | `rebase` | `rules/rebase`: F and variant; `rules/properties` | Pass |
| E02-REQ-22 | Schemas in `packages/content/src` | `rules/content`, `data.unit.test` | Pass |
| E02-REQ-23 | `retired`, list of published ids | `data.unit.test`; that nobody shortens the list is a matter of review | Pass |
| E02-REQ-24 | `SpeciesRules` has no id | `rules/content`, `api/node/care-rules-boundaries` | Pass |
| E02-REQ-25, 26 | `apps/api/src/features/activity/clan-day.ts` | `api/clan-day`: G and every day of 2027 | Pass |
| E02-REQ-27 | `pnpm test` | The suites above; `api/node/ci-workflow` | Pass in local; see below |
| INV-9 | `advance` | E02-REQ-17 and 27 | Pass |

## Pinned, pending review by the product owner

Nine decisions about behaviour that the design does not write in so many words. They are in `packages/rules/test/CONTRACTS-2.1.md`, «Pinned», and the tests assert them. The tenth row of that table, the strict content files, is about format and is pending too.

1. With `now` before `lastUpdatedAt`, or less than a minute after, the state is equal to the one received, and `hatchReady` and `evolveReady` still describe it.
2. No function changes the inputs it receives.
3. `growthMinutes` has no upper limit.
4. A `sick` one accepts `feed`, `clean`, `sleep` and `wake`, and stays `sick`.
5. `evolve` is accepted whatever the wellbeing, asleep or awake.
6. `cooling` ends at the exact interval. With an interval of 0 or no previous warming there is never `cooling`.
7. An action that makes it `sad` does so since `lastUpdatedAt`, with `became_sad` then.
8. An egg is always `well`, and `warm` does not work it out again.
9. A `well` state with a stat already low turns `sad` at the first minute.

## Open points, pending review by the product owner

- What `startOfClanDay` does with a text that is not a real day, and any function with an instant that is not an integer.
- Whether an unchanged state is the same object.
- Whether the content may have a `warmthToHatch` of 0 or a Species with an empty name.
- Whether the schema should tie the figures of `care.json` together. It accepts a `floor` of `heal` at or below `low` or over `statMax`. `data.unit.test` checks the first one only for the current file.
- The figures D-E02-01 to D-E02-09 and `openingDay`, which are provisional.

## NOT VERIFIED

- That a pull request that breaks a test of `rules` is not deployed: it needs a real CI run.

## Pending

- Independent review, simplify pass and documentation drift.
- For the drift pass: `AGENTS.md` says that `pnpm test` runs only the suites of `apps/api` and `packages/contracts`. It now runs those of `packages/rules` and `packages/content` too.

## Documentation

Drift pass of 2026-12-27:

- `AGENTS.md`: the packages that `pnpm test` runs, what to know about `rules` and `content` and where their tests are.
- `README.md`: the shared packages in the diagram and the repository tree.
- Epic E02: D-E02-17 to D-E02-26 and the open points of this story.
- Epic design 1.0.1: no growth limit among the segments, `heal` clipped, where the schemas and tests of the content are.
- Architecture spine 1.5.4: the answer of `applyCare` (AD-2) and the time zone in `clan.json` (AD-9).
- `docs/process/pasos-humanos.md`: section of story 2.1.
- `apps/api/test/README.md`: tests of the content and of the rules, and what cannot be automated.

