---
title: "Cada Miembro usa sus Objetos con sus Carogotchis"
ticket: 2
status: built
interactive: false
review: "pending"
baseline_revision: "4f36390"
---

# Story 4.2 – build result

Decisions of the build: `ba784cc`. Contracts commit: `7bca73c`. Implementation: `aa84dc8`, `17953d2`, `ff3dfc5` (API and rules), `420613b`, `866756e` and `f0b9018` (web). Acceptance tests: `712a705` and `760ce60`. Merges: `faf8918` and `1697275`. Rulings of the convergence: `954d407`; tests from the mutation checks: `489739c`. Fixes after QA and review: `7169596`, `1908f50`, `55e79d3`, `c5cdb78`, `03c3b43`, `6bcbf2a`, `a976c35` and `25db9b8`, with their tests in `b5cf712`, `06928d4` and `1bb7d48`. Simplification: `03ae0c4` to `2f576e7` and `9be8cc2`.

## Convergence

The first run of the merged branch had lint, typecheck and `pnpm test` green. On `mobile`, `backpack.spec.ts` passed 91 of 92 and `use-items.spec.ts` had 8 failures: one defect of the implementation (`Entry` kept the Carogotchis after the session ended), fixed, and the rest on the side of the tests. The rulings are in `apps/api/test/CONTRACTS-4.2.md`, «Ruled when the tracks met». Mutation checks: 98 of 99 caught; the survivor is equivalent or not observable.

## Figures of the epic

At its end: Vitest 5,161 tests (`apps/api` 4,478, `rules` 516, `contracts` 160, `content` 7); `pnpm e2e:ci` 63 runs (58 `@ci` tests on `mobile`). Independent review: nothing critical, high or medium, and two low findings, fixed. QA: two major defects and one cosmetic, fixed, plus two focus defects. The final gates of the block belong to the pull request.

Full browser suite: not completed for this block. The run was stopped at the owner's request after 743 of 2,016 tests, all passing, because of its length; the stories rest on the `@ci` subset and the specs of the epic, run in full on mobile.

## Verification & AC Proof

`items/` is `apps/api/test/items/` and `rules/` is `packages/rules/test/`. «Browser» is the spec named under `e2e/specs/`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E04-REQ-30, E04-REQ-31, E04-REQ-38, E04-REQ-42 | `contracts/src/carogotchi.ts`, `features/care` | `items/use-refusals`, `items/use-retired-item` | Pass |
| E04-REQ-32, E04-REQ-33, E04-REQ-34, E04-REQ-35, E04-REQ-36, E04-REQ-37, E04-REQ-53 | `rules/src/care.ts` | `rules/item-effects`, `items/use` | Pass |
| E04-REQ-39, E04-REQ-40 | `spend`, `itemQuantityAtLeast` | `items/spend` | Pass |
| E04-REQ-41 | `activity` | `items/use` | Pass |
| E04-REQ-43, E04-REQ-54 | One batch with receipt | `items/use-races` | Pass |
| E04-REQ-44, E04-REQ-45, E04-REQ-46, E04-REQ-47, E04-REQ-61 | `care-sheet.tsx`, `home-screen.tsx` | Browser (`use-items`) | Pass |
| E04-REQ-48, E04-REQ-49, E04-REQ-50, E04-REQ-51, E04-REQ-52 | `features/backpack/` | Browser (`use-items`, `use-items-defects`) | Pass, with D-E04-36 |
| E04-REQ-55, E04-REQ-56 | – | Browser (`backpack`, `@ci`) | Pass in local |
| E04-REQ-57 | – | A person on `preview` | NOT VERIFIED |
| OKR-3 | `spend`, ready for the gifts of E06 | `items/spend` | Not measured until E06 |
| INV-1, INV-3, INV-7, INV-10 | Policy, content effects, one batch | `items/use-refusals`, `items/use-races`, Browser (`backpack`) | Pass |

## Build decisions, pending review by the product owner

D-E04-29 to D-E04-39, taken while building, and D-E04-40 to D-E04-47, after QA and review. All are in the epic. The rulings and PINNED points are in `CONTRACTS-4.2.md`.

## Deviations from the documents, now corrected

- A message does not show over an open sheet: the reason of «Usar» is inside the sheet and the rest wait (D-E04-36). `EXPERIENCE.md` and `DESIGN.md` say so.
- `item.used` comes after the facts of E02 (D-E04-38), and Mochila reads the Carogotchis too (D-E04-35).
- After «Reintentar» of a care the focus goes to its key and not to the message (D-E04-45).

## NOT VERIFIED

- E04-REQ-57, on a real phone.
- What a real screen reader says when a sheet closes and a message comes.
- The focus test of Safari in CI, which has no WebKit.
- Two batches at the same instant on a deployed D1, and the rows and CPU of AD-65.

## Pending

- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E04».
