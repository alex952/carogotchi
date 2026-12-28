---
title: "El Administrador del Clan lee cómo va el clan"
ticket: 6
status: built
interactive: false
review: "pending"
baseline_revision: "ba01fdd"
---

# Story 2.6 – build result

Contracts commit: `e44c4db`. Implementation: `4703b80` (API) and `1ad5118` (web). Acceptance tests: `a178620`. Merge: `63d0b1d`. Convergence: `b0c7b6a`, `625765b` and `e3cf93d`.

## Convergence

Added when the two tracks met: the index of migration `0008`, four rulings recorded in `apps/api/test/CONTRACTS-2.6.md`, a test of a recovery at the instant of a sickness and another of the weeks of 167 and 169 hours, and every figure of the screen in bold. The `@ci` subset lost eight variants and got back the login whose answer is lost.

The counts and gate results of this story were not recorded in the repository, so none are claimed here. The final gates of the block belong to the pull request.

## Verification & AC Proof

`metrics/` is `apps/api/test/metrics/`. «Browser» is `e2e/specs/metrics.spec.ts`, which uses «Olivo Catorce». The map is that of `apps/api/test/CONTRACTS-2.6.md`.

| ID | Implementation | Evidence | Result |
|---|---|---|---|
| E02-REQ-123 | `metrics/weeks.ts` | `metrics/weeks`, `metrics/opening-midweek`, `metrics/opening-literal` | Pass |
| E02-REQ-124 | `metrics/metrics.ts`, the schema of the query | `metrics/query`, `metrics/weeks`, `metrics/access` | Pass |
| E02-REQ-125 | `metrics/figures.ts` | `metrics/active-members`, `metrics/consistency`, `metrics/long-sick` | Pass |
| E02-REQ-126, E02-REQ-127 | The same | `metrics/figures`, `metrics/weeks` | Pass |
| E02-REQ-128 | The same | `metrics/single-member-families`, `metrics/figures` | Pass |
| E02-REQ-129 | The same, `listCarogotchisForMetrics` | `metrics/long-sick`, `metrics/consistency`, `metrics/care-query` | Pass |
| E02-REQ-130 | `metrics.read` in `http/policy.ts` | `metrics/access`, browser (`@ci`) | Pass |
| E02-REQ-131 | `metrics/queries.ts`, migration `0008` | `metrics/query`, `metrics/access`, `metrics/long-sick`, `metrics/care-query` | Pass, except the 10 ms of CPU: NOT VERIFIED |
| E02-REQ-132, E02-REQ-133 | «Cómo va el clan» | Browser | Pass with invented answers for closed weeks |
| E02-REQ-134 | `openingDay` of `clan.json` | `metrics/opening-midweek`, `metrics/opening-literal` | Pass; a person sets the date |
| E02-REQ-135 | `metrics.spec.ts` | Browser, the only `@ci` test | Pass in local |
| E02-REQ-141, E02-REQ-142 | `readMetrics` | `metrics/query`, browser | Pass |
| INV-1 | Policy | `metrics/access` | Pass |
| INV-6 | Only counts; no name or id in the console | `metrics/access`, `metrics/query` | Pass |
| OKR-1, OKR-2 | `GET /api/admin/metrics` and its screen | `metrics/figures` | Instrumented; read in weeks 5 to 8 |

## Build decisions, pending review by the product owner

Decidido por el orquestador; pendiente de revisión del responsable de producto. D-E02-30 to D-E02-33 in the epic, and in `CONTRACTS-2.6.md`: the length of a sickness is not rounded to minutes, a recovery at the instant of a sickness heals it, the focus goes to the screen on entering and only the slow first read has to be tested for «Reintentar».

## Deviations from the documents, now corrected

- The design said that E02 had three migrations and that 2.6 needed none: `0008` adds the index `activity_carogotchi_type`.
- Rows read and written in AD-49.
- `AD-8` of the spine named a constant `CLAN_OPENING_DAY`; the date is `openingDay` of `clan.json`.

## Fixes after the review and QA

`69c93a4` (focus after «Reintentar»), `99dc55d`, `93ed657`.

## NOT VERIFIED

- A closed week of the real server in a browser, until the first one closes.
- The CPU time of the route (E02-REQ-131).
- A real phone, Safari included, and a screen reader.

## Pending

- The pull request, its CI run and the approval of the product owner.
- The human steps of `docs/process/pasos-humanos.md`, section «Épica E02».
