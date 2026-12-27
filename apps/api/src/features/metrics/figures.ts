/** The figures of a week, from what was read. Pure: whole numbers only, and no names or ids. */
import type { MetricsWeek } from '@caromagotchi/contracts/metrics';
import {
  CARE,
  type Deed,
  FELL_SICK,
  type HealthChange,
  type MemberInWeek,
  RECOVERED,
  type Retirement,
} from './queries';
import type { Week } from './weeks';

const MINUTE = 60_000;
/** 3 days. A sickness is long when it lasts more. */
const LONG_SICKNESS = 4320 * MINUTE;
const DAYS_OF_CONSTANCY = 3;

/** Nobody whose retirement contains the end of the week. */
export const isActiveAt = ({ retirements }: MemberInWeek, end: number): boolean =>
  !retirements.some(
    ({ retiredAt, reactivatedAt }) =>
      retiredAt < end && (reactivatedAt === null || reactivatedAt >= end),
  );

type FamilyFigures = Pick<MetricsWeek, 'okr1'> &
  Pick<MetricsWeek['counters'], 'okr1SingleMemberFamilies'>;

/** `deeds` may be of anybody: somebody who was retired later also moved their Family. */
export function familyFigures(
  active: readonly MemberInWeek[],
  deeds: readonly Deed[],
): FamilyFigures {
  const families = new Set(active.map(({ familyId }) => familyId));
  const movers = groupBy(
    deeds.filter(({ familyId }) => families.has(familyId)),
    ({ familyId }) => familyId,
    ({ memberId }) => memberId,
  );
  const activeFamilies = movers.size;
  const count = [...movers.values()].filter(({ size }) => size === 1).length;
  return {
    okr1: { activeFamilies, families: families.size },
    okr1SingleMemberFamilies: { count, activeFamilies, alarm: count * 2 > activeFamilies },
  };
}

export function constancyFigures(
  active: readonly MemberInWeek[],
  deeds: readonly Deed[],
): MetricsWeek['okr2'] {
  const daysOfCare = groupBy(
    deeds.filter(({ type }) => type === CARE),
    ({ memberId }) => memberId,
    ({ day }) => day,
  );
  const constant = active.filter(({ id }) => (daysOfCare.get(id)?.size ?? 0) >= DAYS_OF_CONSTANCY);
  return { constantMembers: constant.length, members: active.length };
}

/** `carogotchis` are the hatched ones of the active Members. `changes` may repeat an id. */
export function sicknessFigures(
  active: readonly MemberInWeek[],
  carogotchis: readonly { readonly id: string; readonly ownerId: string }[],
  changes: readonly HealthChange[],
  week: Week,
): MetricsWeek['counters']['okr2LongSick'] {
  const retirementsOf = new Map(active.map(({ id, retirements }) => [id, retirements]));
  const changesOf = new Map<string, HealthChange[]>();
  for (const change of new Map(changes.map((one) => [one.id, one])).values()) {
    const before = changesOf.get(change.carogotchiId);
    if (before) before.push(change);
    else changesOf.set(change.carogotchiId, [change]);
  }
  const count = carogotchis.filter(({ id, ownerId }) =>
    hasLongSickness(changesOf.get(id) ?? [], retirementsOf.get(ownerId) ?? [], week),
  ).length;
  const total = carogotchis.length;
  return { count, carogotchis: total, alarm: count * 5 > total };
}

/** Whether one that touches the week lasts more than 3 days by its end. */
function hasLongSickness(
  changes: readonly HealthChange[],
  retirements: readonly Retirement[],
  { start, end }: Week,
): boolean {
  const recoveries = changes
    .filter(({ type }) => type === RECOVERED)
    .map(({ occurredAt }) => occurredAt);
  return changes.some(({ type, occurredAt: from }) => {
    if (type !== FELL_SICK || from >= end) return false;
    // A care of the same instant comes after the sickness that it heals.
    const to = Math.min(end, ...recoveries.filter((instant) => instant >= from));
    return to > start && to - from - timeAway(retirements, from, to) > LONG_SICKNESS;
  });
}

/** How much of that time the owner was retired. */
const timeAway = (retirements: readonly Retirement[], from: number, to: number): number =>
  retirements.reduce((sum, { retiredAt, reactivatedAt }) => {
    const back = Math.min(to, reactivatedAt ?? to);
    return sum + Math.max(0, back - Math.max(from, retiredAt));
  }, 0);

/** The different values of each key. */
function groupBy<Item>(
  items: readonly Item[],
  keyOf: (item: Item) => string,
  pick: (item: Item) => string,
): Map<string, Set<string>> {
  const groups = new Map<string, Set<string>>();
  for (const item of items) {
    const key = keyOf(item);
    groups.set(key, (groups.get(key) ?? new Set()).add(pick(item)));
  }
  return groups;
}
