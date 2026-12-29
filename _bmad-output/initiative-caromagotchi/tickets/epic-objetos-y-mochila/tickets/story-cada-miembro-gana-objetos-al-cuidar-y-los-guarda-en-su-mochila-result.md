---
title: "Cada Miembro gana Objetos al cuidar y los guarda en su Mochila"
ticket: 1
status: built
interactive: false
review: "pending"
baseline_revision: "a86022b"
---

# Story 4.1 – build result

Decisions before the build: `8918db9`. Contracts commits: `332bf7c` and `0b401ea`. Implementation: `459f7ca`, `4af1048`, `013ee32` (API and rules), `2d4232a`, `2a5cdc4` and `82fcab0` (web). Acceptance tests: `1e92a89` and `b005c97`. Merges: `7e5e3c0` and `c9fff10`. Rulings of the convergence: `e0649ce` and `17990b7`. Later fixes: `15f0f8b`, `a08bf92`, `7a670f3`, `888ad71` and `4f36390`.

## Convergence

What was settled when the tracks met is in `apps/api/test/CONTRACTS-4.1.md`, «Ruled when the tracks met». Mutation checks: 51 of 53 caught; the survivors are equivalent or not observable.

## Figures of the epic

At its end: Vitest 5,161 tests (`apps/api` 4,478, `rules` 516, `contracts` 160, `content` 7); `pnpm e2e:ci` 63 runs (58 `@ci` tests on `mobile`). Independent review: nothing critical, high or medium, and two low findings, fixed. QA: two major defects and one cosmetic, fixed, plus two focus defects. The final gates of the block belong to the pull request.

Full browser suite: not completed for this block. The run was stopped at the owner's request after 743 of 2,016 tests, all passing, because of its length; the stories rest on the `@ci` subset and the specs of the epic, run in full on mobile.

## Verification & AC Proof

`items/` is `apps/api/test/items/`, `node/` is `apps/api/test/node/` and `rules/` is `packages/rules/test/`. «Browser» is the spec named under `e2e/specs/`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-58 | `packages/content/src/` | `rules/items-content` | Pass |
| E04-REQ-04 | `items`, `care`, web | `node/item-ids` | Pass |
| E04-REQ-05, E04-REQ-06, E04-REQ-28 | `rules/src/pick.ts`, `drops.ts` | `rules/pick`, `items/day-grants` | Pass |
| E04-REQ-07, E04-REQ-08 | `0009_item_stacks.sql`, `features/items` | `items/schema-and-stacks` | Pass |
| E04-REQ-09, E04-REQ-10, E04-REQ-11, E04-REQ-13, E04-REQ-16 | `features/items`, `care`, `grants`, `activity` | `items/day-grants`, `items/milestones` | Pass |
| E04-REQ-12 | `care` (hatch and evolve) | `items/milestones` | Pass |
| E04-REQ-14, E04-REQ-15, E04-REQ-17 | `grants`, receipts | `items/refusals-and-receipts`, `items/races`, `items/batch` | Pass |
| E04-REQ-18, E04-REQ-19 | `GET /api/items`, `policy.ts` | `items/list`, `items/list-retired-item` | Pass |
| E04-REQ-20 | No route takes a quantity | `items/only-by-playing` | Pass |
| E04-REQ-21, E04-REQ-22, E04-REQ-23, E04-REQ-26, E04-REQ-60 | `shell.tsx`, `features/backpack/` | Browser (`backpack`, `adoption`) | Pass |
| E04-REQ-24, E04-REQ-25, E04-REQ-59 | `toast-queue.ts`, `features/home/`, `entry.tsx` | Browser (`backpack`), `node/toast-queue` | Pass |
| E04-REQ-27 | `item-icon-maps.ts` | `node/art/item-icons`, `node/art/contact-sheet`; approved on the sheet on 2026-12-29 (D-E04-19) | Pass |
| E04-REQ-29 | – | The whole of `items/` | Pass |
| OKR-2 | Item of the first care of the day | `items/day-grants` | Not measured until the game opens |
| INV-1, INV-3, INV-10 | Policy, only play grants, one batch | `items/list`, `items/only-by-playing`, `items/races` | Pass |

## Build decisions, pending review by the product owner

D-E04-11 to D-E04-25, taken before and at the start of the build, and D-E04-26 to D-E04-28, taken while building. All are in the epic. The PINNED points are in `CONTRACTS-4.1.md`.

## Deviations from the documents, now corrected

- The limit of the day is the last check before the batch, and the statements of the grants go before the use of the day and the receipt. The epic design says so.
- The sheet of an item opened with the focus on «Cerrar» until 4.2 added «Usar».

## NOT VERIFIED

- A real phone, Safari included, and a screen reader.
- Two batches at the same instant on a deployed D1, and the rows and CPU of AD-65.
- That two items a day feel right.

## Pending

- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E04».
