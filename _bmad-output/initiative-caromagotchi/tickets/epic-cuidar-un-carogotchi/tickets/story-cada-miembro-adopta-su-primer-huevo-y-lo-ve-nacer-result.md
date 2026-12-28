---
title: "Cada Miembro adopta su primer Huevo y lo ve nacer"
ticket: "2"
status: built
interactive: false
review: "pending"
baseline_revision: "2f37c04"
---

# Story 2.2 – build result

Contracts commit: `944c687`. Implementation: `0364423` (API) and `79f3a8b` (web). Acceptance tests: `c68bd62`. Merge: `470f137`. The fixes of the convergence are the commit after it.

## Convergence

The merge had no conflicts. «First run» is the merge as it came, before any change to the code; the browser specs are the ones of the test track.

| Gate | First run | Final run, 2026-12-27 |
|---|---|---|
| `pnpm lint` | exit 0 | exit 0 |
| `pnpm typecheck` | exit 0 | exit 0 |
| `pnpm test`, `packages/contracts` | 141/141 | 141/141 |
| `pnpm test`, `packages/content` | 7/7 | 7/7 |
| `pnpm test`, `packages/rules` | 279/279 | 279/279 |
| `pnpm test`, `apps/api` | 2085/2085 | 2102/2102 |
| `adoption.spec.ts`, built output, empty D1 | 90/94 | 102/102, inside the full suite |
| `pnpm e2e:preview`, empty D1 | 504/510 | the 6 pass: 178/178 in the two spec files that changed. The whole suite was not run again |
| `adoption.spec.ts` again, without emptying | 102/102 | 102/102 |
| `pnpm e2e:ci` | 59/59 | 59/59 |

`pnpm e2e` (dev server) was not run.

**No defect of the implementation was found.** What failed was on the side of the tests:

| Test | Clause | Fixed |
|---|---|---|
| `adoption.spec.ts`, the two tests of «loading», in both sizes | EXPERIENCE.md, «Carga inicial»: an egg that rocks and «Un momento…», without a heading. The tests waited for the `h1` of Casa while its first answer was held back | They write the PIN and wait for the request to `GET /api/carogotchis`. What they check has not changed |
| `entry-notices.spec.ts`, E01-REQ-155 (two tests), and `pin-session.spec.ts`, E01-REQ-36 (one), in both sizes | EXPERIENCE.md, «Refresco»: Casa reads again when it gets the focus back. With the session over, that read is refused too, and the tests allowed only the 401 of `/api/me` in the console | They also allow the 401 of `/api/carogotchis`, and nothing else |
| `entry.spec.ts`, «nothing is cut» | CONTRACTS-2.2.md, «Screens»: the `h1` of Casa is only for screen readers | It measures `h1:not(.visually-hidden)`. Settled before the first run |

The assumptions of the test track about the drawings are all in the documents, so no test was loosened: SVG with one `<rect>` per pixel or strip and the variables of `styles.css` (DESIGN.md, «Arte provisional de E02», «Reglas» and «Variables CSS»), the nest in the grid of the egg («Nido»), the moss from row 23 (map of `egg`), the 4×4 `ink` square (`heat-meter`) and `aria-disabled`, never `disabled`, with `mist` and a dashed border (EXPERIENCE.md, «E02 – acciones»; DESIGN.md, `action-key`). The four maps in `provisional-pet.tsx` are equal to those of DESIGN.md, character by character.

**Tests tightened or added for what was settled after the tracks split:** the time that the egg and the baby are seen, with motion and without; a message of Casa that outlives a refresh and goes with the next action; «Yo» during a command; the name of the newborn as plain text.

**Mutations, API.** 89 changes, one at a time, against the acceptance tests alone (`test/adoption`, `test/entry/all-routes` and the two of `test/node`). 82 were caught at first. New tests catch 6 of the other 7.

| Property without an acceptance test | Test added in |
|---|---|
| The second look for the receipt, after a refusal | `adoption/races`, with the new hook `looked`: also with 399 uses of the day |
| A birth reads `not_ready` or `not_egg`, not the limit | `adoption/daily-limit` |
| The Species is drawn with the seed among several (two mutations) | `adoption/species-draw`, with invented Species |
| `usageBelow` looks at that Member and that day (caught or not by the order of random ids) | `adoption/store` |
| What was authorised is what is read: the Carogotchi changes owner in between | `adoption/races` |

The one left makes `seq` grow by two. E02-REQ-30 asks for a growing `seq` and no document forbids gaps.

**Mutations, web.** 5 changes against the browser tests that this convergence added or tightened: all caught.

## Verification & AC Proof

`api/` is `apps/api/test/`, and `adoption/` is `api/adoption/`. «Browser» is `e2e/specs/adoption.spec.ts`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E02-REQ-28 | Migrations `0005`, `0006` | `adoption/schema` | Pass in local |
| E02-REQ-29 | Migration `0007` | `adoption/schema`, `api/node/activity-triggers-file` | Pass in local |
| E02-REQ-30 | `d1-store.ts`, `activity/facts.ts` | `adoption/store` | Pass |
| E02-REQ-31 | `activity/facts.ts`, `factsOf` in `care/commands.ts` | `adoption/list-and-adopt`, `adoption/warm-and-hatch` | Pass |
| E02-REQ-32, E02-REQ-33, E02-REQ-34 | `store/receipts.ts`, `http/pipeline.ts` | `adoption/receipts`, `adoption/races`, `adoption/daily-limit` | Pass |
| E02-REQ-35 | «Limpieza» of the epic design | `adoption/store`, `api/node/receipt-clean-up` | Pass: declared, story 1.6 runs it |
| E02-REQ-36 | `listMine`, `viewForOwner` | `adoption/list-and-adopt` | Pass |
| E02-REQ-37, E02-REQ-38 | `adopt`, `grants/grants.ts` | `adoption/list-and-adopt`, `adoption/races`, browser | Pass |
| E02-REQ-39 | `adopt` | `adoption/list-and-adopt`, `adoption/species-draw` | Pass |
| E02-REQ-40, E02-REQ-41, E02-REQ-45 | `takeCare` | `adoption/warm-and-hatch`, `adoption/races` | Pass |
| E02-REQ-42, E02-REQ-43, E02-REQ-44 | `hatch` | `adoption/warm-and-hatch`, `adoption/races`, browser | Pass |
| E02-REQ-46, E02-REQ-47, E02-REQ-48 | `ownerOnly` and `withSession` in `http/policy.ts`, `care/resources.ts` | `adoption/access`, `adoption/races`, browser (`@ci`) | Pass |
| E02-REQ-49 | `packages/contracts/src/carogotchi.ts` | `carogotchi.unit.test`, `adoption/list-and-adopt` | Pass |
| E02-REQ-50 | `http/app.ts` | `adoption/logs` | Pass |
| E02-REQ-51 | The four routes | `adoption/access`, `api/entry/all-routes` | Pass |
| E02-REQ-52 | `http/pipeline.ts` | `adoption/receipts`, `adoption/races`, browser | Pass |
| E02-REQ-53, E02-REQ-54 | `home/home-screen.tsx` | Browser: journey, «Casa», offline, 320 px | Pass |
| E02-REQ-55 | `home/home-screen.tsx`, `home/hatch-screen.tsx` | Browser: journey, «Atrás», offline, 320 px | Pass |
| E02-REQ-56 | `use-action.ts`, `home/` | Browser: «… that fails», 10 s, offline | Pass |
| E02-REQ-57 | `home/home-screen.tsx`, `home/provisional-pet.tsx` | Browser: journey, «keyboard and screen reader» | Pass, except a real screen reader |
| E02-REQ-58 | `home/hatch-screen.tsx`, `styles.css` | Browser: «less motion» | Pass |
| E02-REQ-59 | `app/shell.tsx`, `styles.css` | Browser: «Casa» | Pass |
| E02-REQ-60 | `adoption.spec.ts` | The journey, in `pnpm e2e:ci` | Pass in local; see below |
| E02-REQ-136, E02-REQ-137 | `usage/daily-usage.ts`, `usageBelow` | `adoption/daily-limit`, `adoption/races`, `adoption/store`, browser | Pass |
| INV-1 | `http/policy.ts`, `care/resources.ts` | `adoption/access` | Pass |
| INV-4 | The name is a short label under `displayNameSchema`, not a message | `adoption/warm-and-hatch`, browser («a name that is not valid») | Pass |
| INV-6 | The request log of `http/app.ts`; facts hold ids only | `adoption/logs` | Pass |
| INV-7 | `ownerOnly` in `http/policy.ts` | `adoption/access`, `adoption/races`, browser (`@ci`) | Pass |
| INV-9 | `rules`, the clock and the seed of the request | `adoption/warm-and-hatch`, `adoption/species-draw` | Pass |
| INV-10 | One guarded batch per command; the web shows only what the server answers | `adoption/races`, `adoption/receipts`, browser («a second device») | Pass |
| OKR-1, OKR-2 | `care.performed` of each `warm` | `adoption/warm-and-hatch` | Instrumented; read by story 2.6 |

## Build decisions, pending review by the product owner

They are in `apps/api/test/CONTRACTS-2.2.md` as PINNED, and the tests assert them unless it says otherwise.

1. A request that is refused looks for its receipt once more, so that a twin saved meanwhile gives its answer.
2. The Species is `adoptionSpeciesIds[seed mod length]`, and the seed is read once per request.
3. The facts of one batch take their `seq` in the order in which the command lists them.
4. The same `commandId` in two routes is another request (`validation_failed`); from two Members, two commands.
5. The name is hashed once normalised: a repetition that differs only in spaces is the same request.
6. An unknown Species in a row is `internal`. Only what the log holds is asserted.
7. The rule is judged before the daily limit: who has already adopted reads `already_adopted` over it.
8. The `h1` «Casa» is only for screen readers. The name of the Carogotchi in the header is plain text until story 2.4.
9. The newborn has no meters or keys until story 2.3.
10. «Por hoy ya está. Vuelve mañana» comes without «Reintentar».
11. A message in Casa stays until the next thing that the person does.
12. «Yo» works while a command has no answer.
13. With less motion the birth is the egg for 300 ms and the baby for 1 s.
14. Each change of the meter is announced as «Calor, n de 5».

## Open points, pending review by the product owner

- What a Member with more than 50 Carogotchis reads. The list stops at 50; no route of E02 gives a second one.
- Whether `seq` may have gaps.
- The points under «Not asserted» in `CONTRACTS-2.2.md`: the reason that a `warm` reads during a birth, where the focus goes after each command and which screen shows the daily limit after «Listo».

## NOT VERIFIED

- E02-REQ-28 and 29 on a remote D1: the first deploy to `preview` applies the migrations.
- E02-REQ-60 in a real CI run.
- UJ-1 on a real phone, Safari included, and what a screen reader says (E02-REQ-57).
- That the drawings and the birth read well: a person judges it.

## After the convergence

The independent review, the simplify pass and the documentation drift pass are done. Fixes that came after and touch this story: `4fe740b` (the two low findings of its security review: a tab left on another profile), `69c93a4`, `584eeeb` (the field and «Listo» at the bottom), `99dc55d` and `93ed657`. The gates after the last of them are not recorded here: the final run of the block belongs to the pull request.

## Pending

- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E02».
