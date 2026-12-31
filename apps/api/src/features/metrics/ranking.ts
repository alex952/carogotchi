/**
 * The friendly ranking of the Families in the week that is going on (AD-114). It only reads, and counts
 * what OKR-1 counts: `apps/api/test/CONTRACTS-8.3.md`.
 */
import type { RankingFamily, RankingResponse } from '@caromagotchi/contracts/wall';
import type { Store } from '../../store/store';
import type { RosterFamily } from '../clan/roster';
import type { PlayedDay } from './queries';

interface Services {
  readonly store: Store;
  readonly now: number;
}

/**
 * The days played of the possible ones, in per cent, to the nearest multiple of 5 and the halves up
 * (R394). With integers only. There is always an active Member and a day.
 */
export function scoreOf(_memberDays: number, _activeMembers: number, _daysElapsed: number): number {
  throw new Error('not implemented');
}

/**
 * The Families with somebody active, by `score` and, with the same one, in the order of the roster
 * (R396). Those of `played` who are not in the roster do not count.
 */
export function rankFamilies(
  _roster: readonly RosterFamily[],
  _played: readonly PlayedDay[],
  _daysElapsed: number,
  _ownFamilyId: string,
): RankingFamily[] {
  throw new Error('not implemented');
}

/** `GET /api/ranking`, for that Member. */
export async function readRanking(
  _services: Services,
  _actor: { readonly memberId: string; readonly familyId: string },
): Promise<RankingResponse> {
  throw new Error('not implemented');
}
