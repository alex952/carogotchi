---
title: "El Carogotchi se cuida, enferma y se recupera"
ticket: "3"
status: built
interactive: false
review: "pending"
baseline_revision: "0a14d83"
---

# Story 2.3 – build result

Contracts commit: `8a2a30d`. Implementation: `89189f7` (the reads) and `deeec3e` (web). Acceptance tests: `6375981`. Merge: `cdbcf0d`. The fixes of the convergence are the commit after it.

## Convergence

The merge had no conflicts. «First run» is the merge as it came.

| Gate | First run | Final run, 2026-12-27 |
|---|---|---|
| `pnpm lint` | exit 0 | exit 0 |
| `pnpm typecheck` | exit 0 | exit 0 |
| `pnpm test`: `contracts`, `content`, `rules` | 141/141, 7/7, 279/279 | the same |
| `pnpm test`, `apps/api` | 2228/2228 | 2228/2228 |
| `care.spec.ts`, built output, empty D1 | 138/144 | inside the full suite |
| `pnpm e2e:preview`, empty D1 | not run | 684/684, 38.3 min |
| `care.spec.ts` and `adoption.spec.ts` again, without emptying | not run | 276/276 |
| `pnpm e2e:ci` | not run | 61/61 |

`pnpm e2e` (dev server) was not run.

**Failures of the first run.** Three tests, in both sizes, all on the side of the tests:

| Test | Clause | Fixed |
|---|---|---|
| The two hops of «the drawing» | DESIGN.md, «Movimiento»: the drawing goes up and down twice. Nothing says that it is the same element, and each hop puts a new one | They look the drawing up in each frame |
| «announces each meter that changes» | E02-REQ-89: each change of a meter. Energía went from 4000 to 3280, three segments both times, so there was nothing to announce | It starts from 4400, four segments |

**Defects of the implementation**, found by measuring and looking at screenshots. All are fixed, with a test:

| Where | What | Clause |
|---|---|---|
| `styles.css`, `.key-marked` | The 4 px border left «Dormir» 3 px short at 320 px, with normal text too, and cut its «r» | EXPERIENCE.md, «E02 – 320 px y texto al 200 %»: the labels fit in a line, never under 14 px |
| `styles.css`, the rule of narrow phones | It stopped at 320 px. With text at 200 %, just above that width the keys were under 48 px wide (45 px at 330) and «Limpieza» was broken in two | The same, and «Táctil» |
| `styles.css`, `.stat-name` | The names of the meters stopped at 8 % of the width: 183 % at 320 px | EXPERIENCE.md, «Texto»: up to 200 %. The exceptions of DESIGN.md do not name them |
| `styles.css`, focus on the night | `cream` | DESIGN.md, `focus-ring`: `sun` on `night` |

Up to 400 px wide, the columns of «Comer» and «Dormir» are now a little wider than the other three.

**Tests loosened**, because no document states the detail: which element of a meter paints its segments, and which other `svg` the loading screen has. The other assumptions of the test track are in the documents; `CONTRACTS-2.3.md` has the clause of each.

**Mutations.** The two reads: 12 changes, all caught. The web: 58 changes against `care.spec.ts`; 46 were caught at first and the other 12 after these tests:

| Property without a test | Test added or tightened |
|---|---|
| Availability and reason only from `actions` (2) | «what each key can do comes only from the server» |
| Asleep and sick or sad, only the badge of asleep | «the scene», compared with the badge of that state alone |
| No mark on a needed key that cannot be used | «the key that is needed»: no other key has the thick border |
| No key says its text while another one waits | «it stays sunken…» |
| The same `version` and a lower `serverNow` (2) | «with the same version…» |
| No refresh while the page is hidden | «each 60 s with the page in sight…» |
| The icon of the action, for 2 s (2) | «the icon of the action is beside the drawing…» |
| «Calor» says nothing else with less motion | It now waits for the words that should not come |
| No blink with «Menos movimiento» of «Yo» | «the needed key appears already marked», in both ways |

## Verification & AC Proof

`care/` is `apps/api/test/care/`. «Browser» is `e2e/specs/care.spec.ts`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E02-REQ-61, E02-REQ-62 | `takeCare` in `care/commands.ts`, `rules` | `care/actions`, browser | Pass |
| E02-REQ-63, E02-REQ-68 | The same | `care/actions` (2161 and 2160), browser | Pass |
| E02-REQ-64, E02-REQ-65 | The same | `care/actions`, browser | Pass |
| E02-REQ-66, E02-REQ-67, E02-REQ-69, E02-REQ-70 | The same | `care/actions` | Pass |
| E02-REQ-71 | `factsOf` in `care/commands.ts` | `care/actions`, `care/time-and-facts` | Pass |
| E02-REQ-72 | `takeCare` | `care/actions`, `care/time-and-facts` (400th) | Pass |
| E02-REQ-73 (OKR-1, OKR-2) | `factsOf` | `care/time-and-facts` | Pass |
| E02-REQ-74 | `care/commands.ts` | `care/time-and-facts` (56 h) | Pass |
| E02-REQ-75 | `care/queries.ts`, `care/carogotchis.ts` | `care/reads`, `queries.unit.test` | Pass |
| E02-REQ-76, E02-REQ-78, E02-REQ-80 | `care/commands.ts` | `care/races`, browser (retry) | Pass |
| E02-REQ-77 | `packages/contracts/src/carogotchi.ts` | `care/actions`: another key answers `validation_failed` | Pass |
| E02-REQ-79 | `rules` | `care/time-and-facts` (example A) | Pass in local; a person repeats it on `preview` |
| E02-REQ-81 | `care.spec.ts` | Two tests tagged `@ci` | Pass in local |
| E02-REQ-82 | `home/pet-care.tsx`, `styles.css` | Browser: «the meters and the keys», «on a narrow phone» | Pass |
| E02-REQ-83 | `home/pet-care.tsx` | Browser: order, refusals, «what each key can do» | Pass |
| E02-REQ-84 | `home/home-screen.tsx` | Browser: hop, icon, «while a key waits» | Pass |
| E02-REQ-85 | `home/changed-text.ts` | Browser: ten refusals and ten `state_changed` | Pass |
| E02-REQ-86, E02-REQ-87 | `home/scene.ts` | Browser: «Arriba», «the scene» | Pass |
| E02-REQ-88 | `home/scene.ts`, `styles.css` | Browser: «the key that is needed» | Pass |
| E02-REQ-89 | `home/home-screen.tsx`, `home/provisional-pet.tsx` | Browser: «keyboard and screen reader» | Pass, except a real screen reader |
| E02-REQ-90, E02-REQ-91 | `home/home-screen.tsx`, `home/freshness.ts` | Browser: «a second device» | Pass |
| E02-REQ-92 | `use-action.ts`, `app/button.tsx` | Browser: failures, 10 s, offline | Pass |
| E02-REQ-93 | `home/` | Browser: the 56 h journey | Pass |
| E02-REQ-138 | `usage/daily-usage.ts` | `care/time-and-facts`, `care/races` | Pass |
| E02-REQ-139 | `home/home-screen.tsx` | Browser: «the daily limit» | Pass |
| INV-5 | `rules`, `heal` | `care/actions`, browser: 56 h alone and healed | Pass |
| INV-7 | `ownerOnly` in `http/policy.ts` | `care/time-and-facts`, browser (`@ci`) | Pass |
| INV-9 | `rules` | `care/reads`: the same instant gives the same | Pass |
| INV-10 | `care/commands.ts`; the web predicts nothing | `care/races`, browser: `actions` that no rule gives | Pass |

## Build decisions, pending review by the product owner

They are in `apps/api/test/CONTRACTS-2.3.md`, and the tests assert them.

1. A care request with any other key answers `validation_failed`.
2. The two reads for other modules never have `actions`.
3. While a key waits for its answer no other key sends or says anything.
4. A meter marks its key for 2 s, from the last touch, without blinking. Only a key that is needed blinks.
5. A key that is not available keeps its grey look when a meter marks it, with the thick border.
6. A touch on a meter, or on a Carogotchi that is well, clears a message and never a «Reintentar» on offer.
7. The drawing is a button in every state, and only does something when it is well.
8. Each meter that changes is announced in a line of its own, «Comida, 4 de 5».
9. When two devices heal at once, the second one reads «Está sano».
10. With less motion the results are said in words, with the texts of E03. «Calor» says nothing else.
11. The loading egg is the plain one, cream with a band of moss.
12. On narrow phones the five columns of keys are not equal, so that every label fits.

## Open points, pending review by the product owner

- Whether the 2 px that the drawing goes up are of the screen, as now, or of the drawing (DESIGN.md, «Movimiento»). At ×6 they are a third of a pixel of the drawing.
- Labels of the keys do not reach 200 % on narrow phones (UXQ-59, already open).

## NOT VERIFIED

- A whole day alone on `preview` against example A (E02-REQ-79): a person does it.
- E02-REQ-81 in a real CI run.
- A real phone, Safari included, what a screen reader says and whether a child tells the four states apart.

## After the convergence

The independent review, the simplify pass and the documentation drift pass are done. Fixes that came after and touch this story: `69c93a4` (focus after «Reintentar»), `99dc55d` and `93ed657`. The gates after the last of them are not recorded here: the final run of the block belongs to the pull request.

## Pending

- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E02».
