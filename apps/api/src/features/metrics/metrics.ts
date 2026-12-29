/** How the Clan is doing. This module only reads. */
import type { ValidationFailedDetails } from '@caromagotchi/contracts/errors';
import type { MetricsResponse, MetricsWeek } from '@caromagotchi/contracts/metrics';
import { transitionId } from '@caromagotchi/rules/care';
import type { Store } from '../../store/store';
import { ApiError } from '../api-error';
import { listCarogotchisForMetrics } from '../care/queries';
import { constancyFigures, familyFigures, isActiveAt, sicknessFigures } from './figures';
import { listDeeds, listHealthChanges, listMembersUntil, type MemberInWeek } from './queries';
import { latestClosedWeek, type Week, weekOf } from './weeks';

interface Services {
  readonly store: Store;
  readonly now: number;
}

/** The figures of a closed week; without `week`, of the latest one, if there is any. */
export async function readMetrics(
  { store, now }: Services,
  week?: number,
): Promise<MetricsResponse> {
  const latest = latestClosedWeek(now);
  if (week === undefined && latest === 0) return { week: null, latestClosedWeek: null };
  const number = week ?? latest;
  if (number > latest) {
    throw new ApiError('validation_failed', { fields: ['week'] } satisfies ValidationFailedDetails);
  }
  return figuresOf(store, weekOf(number), latest);
}

async function figuresOf(store: Store, week: Week, latest: number): Promise<MetricsWeek> {
  const [members, deeds] = await Promise.all([
    listMembersUntil(store, week.end),
    listDeeds(store, week),
  ]);
  const active = members.filter((member) => isActiveAt(member, week.end));
  const { okr1, okr1SingleMemberFamilies } = familyFigures(active, deeds);
  return {
    week: week.number,
    latestClosedWeek: latest,
    firstDay: week.days[0] as string,
    lastDay: week.days[6] as string,
    okr1,
    okr2: constancyFigures(active, deeds),
    counters: { okr1SingleMemberFamilies, okr2LongSick: await longSick(store, active, week) },
    // Nobody gives an egg of friendship until E07, and nothing counts them yet.
    okr4: { friendshipEggsHatched: 0 },
  };
}

async function longSick(store: Store, active: readonly MemberInWeek[], week: Week) {
  const ownerIds = active.map(({ id }) => id);
  const found = await listCarogotchisForMetrics(store, ownerIds, week.end);
  const hatched = found.filter(({ hatchedAt }) => hatchedAt !== null && hatchedAt < week.end);
  const pending = hatched.flatMap(({ id: carogotchiId, pendingTransitions }) =>
    pendingTransitions.map((transition) => ({
      id: transitionId(carogotchiId, transition),
      carogotchiId,
      type: transition.type,
      occurredAt: transition.occurredAt,
    })),
  );
  // After the Carogotchis: what a command saves between both reads is then seen twice, with the
  // same id. The other way round it would not be seen at all.
  const saved = await listHealthChanges(
    store,
    hatched.map(({ id }) => id),
    week.end,
  );
  return sicknessFigures(active, hatched, [...pending, ...saved], week);
}
