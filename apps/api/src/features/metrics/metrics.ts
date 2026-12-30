/** How the Clan is doing. This module only reads. */
import type { ValidationFailedDetails } from '@caromagotchi/contracts/errors';
import type { MetricsResponse, MetricsWeek } from '@caromagotchi/contracts/metrics';
import { transitionId } from '@caromagotchi/rules/care';
import type { Store } from '../../store/store';
import { ApiError } from '../api-error';
import { listCarogotchisForMetrics } from '../care/queries';
import {
  constancyFigures,
  familyFigures,
  isActiveAt,
  isInWeek,
  restedSince,
  sicknessFigures,
} from './figures';
import {
  countFriendshipEggsHatched,
  listDeeds,
  listHealthChanges,
  listMembersUntil,
  type MemberInWeek,
} from './queries';
import { latestClosedWeek, type Week, weekOf } from './weeks';

interface Services {
  readonly store: Store;
  readonly now: number;
}

/** The last week that OKR-4 counts: the later ones say the same. */
const LAST_WEEK_OF_OKR4 = 8;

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
  const [members, deeds, friendshipEggsHatched] = await Promise.all([
    listMembersUntil(store, week.end),
    listDeeds(store, week),
    countFriendshipEggsHatched(store, lastDayOf(weekOf(Math.min(week.number, LAST_WEEK_OF_OKR4)))),
  ]);
  const active = members.filter((member) => isActiveAt(member, week.end));
  const { okr1, okr1SingleMemberFamilies } = familyFigures(active, deeds);
  return {
    week: week.number,
    latestClosedWeek: latest,
    firstDay: week.days[0] as string,
    lastDay: lastDayOf(week),
    okr1,
    okr2: constancyFigures(active, deeds),
    counters: {
      okr1SingleMemberFamilies,
      okr2LongSick: await longSick(store, active, week),
      okr3TopMember: { topCount: 0, total: 0, alarm: false },
    },
    // Nobody can help until story 6.2 is built, and nothing counts it yet: see `okr3CrossFamily`.
    okr3: { crossFamilyInteractions: 0, members: active.length },
    okr4: { friendshipEggsHatched },
  };
}

const lastDayOf = ({ days }: Week): string => days[6] as string;

async function longSick(store: Store, active: readonly MemberInWeek[], week: Week) {
  const retirementsOf = new Map(active.map(({ id, retirements }) => [id, retirements]));
  const found = await listCarogotchisForMetrics(store, [...retirementsOf.keys()], week.end);
  const counted = found
    .map((carogotchi) => ({
      ...carogotchi,
      restedAt: restedSince(carogotchi.restedAt, retirementsOf.get(carogotchi.ownerId) ?? []),
    }))
    .filter((carogotchi) => isInWeek(carogotchi, week));
  const pending = counted.flatMap(({ id: carogotchiId, pendingTransitions }) =>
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
    counted.map(({ id }) => id),
    week.end,
  );
  return sicknessFigures(active, counted, [...pending, ...saved], week);
}
