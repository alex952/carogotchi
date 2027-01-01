/**
 * The friendly ranking of the Families in the days of this week that have ended or, on a Monday, in the
 * week before (AD-114). It only reads, and counts what OKR-1 counts: `apps/api/test/CONTRACTS-8.3.md`.
 */
import type { RankingFamily, RankingResponse, RankingWeek } from '@caromagotchi/contracts/wall';
import type { Store } from '../../store/store';
import type { RosterFamily } from '../clan/roster';
import type { MemberDays } from './queries';

interface Services {
  readonly store: Store;
  readonly now: number;
}

/**
 * The days played of the possible ones, in per cent, to the nearest multiple of 5 and the halves up
 * (R394). With integers only. At least 5 with a day played (R421), and 0 if none was possible.
 */
export function scoreOf(_memberDays: number, _possibleDays: number): number {
  throw new Error('not implemented');
}

/**
 * The Families with somebody active, by `score` and, with the same one, in the order of the roster
 * (R396). Only whoever is in both lists counts (R398). None if nobody had a possible day (R422).
 */
export function rankFamilies(
  _roster: readonly RosterFamily[],
  _memberDays: readonly MemberDays[],
  _week: RankingWeek,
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
