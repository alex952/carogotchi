/** What the figures are worked out from: one query with a name per measure (AD-8). */

import type { RankingWeek } from '@caromagotchi/contracts/wall';
import { marksFor, readWhole, readWholeByIds } from '../../store/read-whole';
import type { Store } from '../../store/store';
import { clanDay } from '../activity/clan-day';
import { finishedDaysOf, type Week } from './weeks';

export interface Retirement {
  readonly retiredAt: number;
  /** Null while it lasts. */
  readonly reactivatedAt: number | null;
}

export interface MemberInWeek {
  readonly id: string;
  readonly familyId: string;
  /** All of them, also those of after the week. */
  readonly retirements: readonly Retirement[];
}

/**
 * Those created before `end`, whatever their status is now. The later retirements come too: each has
 * moved the `rested_at` that is read with them.
 */
export async function listMembersUntil(store: Store, end: number): Promise<MemberInWeek[]> {
  const rows = await readWhole<{
    id: string;
    family_id: string;
    retired_at: number | null;
    reactivated_at: number | null;
  }>(
    store,
    `SELECT members.id, members.family_id, periods.retired_at, periods.reactivated_at
     FROM members
     LEFT JOIN member_retirements AS periods ON periods.member_id = members.id
     WHERE members.created_at < ?`,
    [end],
  );
  const members = new Map<string, MemberInWeek & { retirements: Retirement[] }>();
  for (const { id, family_id, retired_at, reactivated_at } of rows) {
    const member = members.get(id) ?? { id, familyId: family_id, retirements: [] };
    members.set(id, member);
    if (retired_at === null) continue;
    member.retirements.push({ retiredAt: retired_at, reactivatedAt: reactivated_at });
  }
  return [...members.values()];
}

export const CARE = 'care.performed';

/** What makes a Family active. */
const ACTIVE_TYPES = [
  CARE,
  'interaction.help',
  'interaction.gift',
  'interaction.emote',
  'interaction.date',
];

/** That somebody did something of a type on a day, however many times. */
export interface Deed {
  readonly memberId: string;
  readonly familyId: string;
  readonly type: string;
  readonly day: string;
}

export const listDeeds = (store: Store, { days }: Week): Promise<Deed[]> =>
  readWhole<Deed>(
    store,
    `SELECT DISTINCT actor_member_id AS "memberId", actor_family_id AS "familyId", type,
       clan_day AS "day"
     FROM activity
     WHERE clan_day IN (${marksFor(days)}) AND type IN (${marksFor(ACTIVE_TYPES)})
       AND actor_member_id IS NOT NULL AND actor_family_id IS NOT NULL`,
    [...days, ...ACTIVE_TYPES],
  );

/** What the ranking takes from a Member. */
export interface MemberDays {
  readonly memberId: string;
  /** The Clan day on which they were created. */
  readonly joinedOn: string;
  /** On how many of the finished days of the week they did something of `ACTIVE_TYPES`. */
  readonly playedDays: number;
}

/**
 * Each active Member, also those who have not played, in the finished days of that week. It looks for
 * each Member and day by `activity_actor_day`: it does not grow with the history (R399).
 */
export async function listMemberDays(
  store: Store,
  week: RankingWeek,
): Promise<readonly MemberDays[]> {
  const days = finishedDaysOf(week);
  const rows = await readWhole<{ id: string; created_at: number; played_days: number }>(
    store,
    `WITH days (clan_day) AS (VALUES ${days.map(() => '(?)').join(', ')})
     SELECT members.id, members.created_at,
       SUM(CASE WHEN EXISTS (
         SELECT 1 FROM activity
         WHERE activity.actor_member_id = members.id AND activity.clan_day = days.clan_day
           AND activity.type IN (${marksFor(ACTIVE_TYPES)})
       ) THEN 1 ELSE 0 END) AS played_days
     FROM members CROSS JOIN days
     WHERE members.status = 'active'
     GROUP BY members.id, members.created_at`,
    [...days, ...ACTIVE_TYPES],
  );
  return rows.map(({ id, created_at, played_days }) => ({
    memberId: id,
    joinedOn: clanDay(created_at),
    playedDays: played_days,
  }));
}

/** What OKR-3 counts. */
const CROSS_FAMILY_TYPES = ['interaction.help', 'interaction.gift', 'interaction.date'];

/** How many times a Member did something for the Carogotchi of another Family. */
export interface CrossFamily {
  readonly memberId: string;
  readonly interactions: number;
}

/**
 * The helps, gifts and dates of the week whose author and owner were of different Families when they were
 * saved, by author, whatever became of them (OKR-3). Neither Emotes nor visits.
 */
export const okr3CrossFamily = (store: Store, { days }: Week): Promise<CrossFamily[]> =>
  readWhole<CrossFamily>(
    store,
    `SELECT actor_member_id AS "memberId", COUNT(*) AS interactions
     FROM activity
     WHERE clan_day IN (${marksFor(days)}) AND type IN (${marksFor(CROSS_FAMILY_TYPES)})
       AND actor_family_id <> owner_family_id
     GROUP BY actor_member_id`,
    [...days, ...CROSS_FAMILY_TYPES],
  );

export const FELL_SICK = 'carogotchi.became_sick';
export const RECOVERED = 'carogotchi.recovered';

/** Everybody's, up to that Clan day included, whatever became of their owner. */
export async function countFriendshipEggsHatched(store: Store, lastDay: string): Promise<number> {
  const [row] = await store.query<{ hatched: number }>(
    `SELECT COUNT(*) AS hatched FROM activity
     WHERE type = ? AND origin = ? AND clan_day <= ? LIMIT 1`,
    ['carogotchi.hatched', 'friendship', lastDay],
  );
  return row?.hatched ?? 0;
}

/** How many eggs of friendship were granted between two Families, whichever of the two got each. */
export interface FamilyPairEggs {
  readonly actorFamilyId: string;
  readonly ownerFamilyId: string;
  readonly eggs: number;
}

/** Of all of them up to that Clan day included. The same two Families come once for each direction. */
export const okr4FamilyPairs = (
  store: Store,
  lastDay: string,
): Promise<readonly FamilyPairEggs[]> =>
  readWhole<FamilyPairEggs>(
    store,
    `SELECT actor_family_id AS "actorFamilyId", owner_family_id AS "ownerFamilyId", COUNT(*) AS eggs
     FROM activity
     WHERE type = ? AND origin = ? AND clan_day <= ?
     GROUP BY actor_family_id, owner_family_id`,
    ['egg.granted', 'friendship', lastDay],
  );

/** A sickness starts or ends. */
export interface HealthChange {
  /** That of the fact, which is the `transitionId` of the change. */
  readonly id: string;
  readonly carogotchiId: string;
  readonly type: string;
  readonly occurredAt: number;
}

/** Those saved before `end`, since each Carogotchi hatched: a sickness may be long. */
export const listHealthChanges = (
  store: Store,
  carogotchiIds: readonly string[],
  end: number,
): Promise<HealthChange[]> =>
  readWholeByIds<HealthChange>(
    store,
    carogotchiIds,
    (marks) =>
      `SELECT id, carogotchi_id AS "carogotchiId", type, occurred_at AS "occurredAt"
       FROM activity
       WHERE carogotchi_id IN (${marks}) AND occurred_at < ? AND type IN (?, ?)`,
    [end, FELL_SICK, RECOVERED],
  );
