/**
 * The friendly ranking of the Families in the days of this week that have ended or, on a Monday, in the
 * week before (AD-114). It only reads, and counts what OKR-1 counts: `apps/api/test/CONTRACTS-8.3.md`.
 */
import {
  RANKING_STEP,
  type RankingFamily,
  type RankingResponse,
  type RankingWeek,
} from '@caromagotchi/contracts/wall';
import type { Store } from '../../store/store';
import { clanDay } from '../activity/clan-day';
import { listRoster, type RosterFamily } from '../clan/roster';
import { listMemberDays, type MemberDays } from './queries';
import { possibleDays, weekShown } from './weeks';

interface Services {
  readonly store: Store;
  readonly now: number;
}

/**
 * The days played of the possible ones, in per cent, to the nearest multiple of 5 and the halves up
 * (R394). With integers only. At least 5 with a day played (R421), and 0 if none was possible.
 */
export function scoreOf(memberDays: number, possibleDays: number): number {
  if (memberDays === 0) return 0;
  const steps = 100 / RANKING_STEP;
  const nearest = Math.floor((2 * steps * memberDays + possibleDays) / (2 * possibleDays));
  return RANKING_STEP * Math.max(1, nearest);
}

/**
 * The Families with somebody active, by `score` and, with the same one, in the order of the roster
 * (R396). Only whoever is in both lists counts (R398). None if nobody had a possible day (R422).
 */
export function rankFamilies(
  roster: readonly RosterFamily[],
  memberDays: readonly MemberDays[],
  week: RankingWeek,
  ownFamilyId: string,
): RankingFamily[] {
  const daysOf = new Map(memberDays.map((days) => [days.memberId, days]));
  const counted = roster
    .map(({ id, name, members }) => {
      const active = members.flatMap((member) => {
        const days = daysOf.get(member.id);
        if (!days) return [];
        const possible = possibleDays(week, days.joinedOn);
        // A day played before arriving, as after a change of time zone, is no possible one (R431).
        return [{ possible, played: Math.min(days.playedDays, possible) }];
      });
      return {
        id,
        name,
        activeMembers: active.length,
        played: sum(active.map(({ played }) => played)),
        possible: sum(active.map(({ possible }) => possible)),
      };
    })
    .filter(({ activeMembers }) => activeMembers > 0);
  if (counted.every(({ possible }) => possible === 0)) return [];

  const scored = counted
    .map(({ id, name, played, possible }) => ({ id, name, score: scoreOf(played, possible) }))
    .sort((one, other) => other.score - one.score);
  const scores = [...new Set(scored.map(({ score }) => score))];
  return scored.map(({ id, name, score }) => ({
    id,
    name,
    own: id === ownFamilyId,
    score,
    position: scores.indexOf(score) + 1,
  }));
}

const sum = (numbers: readonly number[]): number =>
  numbers.reduce((total, number) => total + number, 0);

/**
 * `GET /api/ranking`, for that Member. The week comes from `now` alone: if midnight passes during the
 * reads, a fact or a Member of the new day is of no finished day and adds nothing. Both reads go at once
 * because neither order matters: whoever arrives, is retired or comes back between them is in one list
 * only, and `rankFamilies` leaves them out (R398).
 */
export async function readRanking(
  { store, now }: Services,
  actor: { readonly memberId: string; readonly familyId: string },
): Promise<RankingResponse> {
  const week = weekShown(clanDay(now));
  const [roster, memberDays] = await Promise.all([listRoster(store), listMemberDays(store, week)]);
  return {
    serverNow: now,
    memberId: actor.memberId,
    week,
    families: rankFamilies(roster, memberDays, week, actor.familyId),
  };
}
