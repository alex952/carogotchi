import type { FriendshipContent } from '@caromagotchi/content/friendship-schema';
import type { FriendshipSummary } from '@caromagotchi/contracts/interactions';

type Points = Pick<FriendshipSummary, 'points' | 'nextEggAt'>;
type Rules = Pick<FriendshipContent, 'pointsWell' | 'pointsUnwell' | 'firstEggAt'>;

/**
 * How many dates are left for the next egg if each one is of two that are well: with one that is not,
 * they are more, and the number may stay as it was (D-E07-29). It never goes up before the egg.
 * Without a pair, those of one that has had none yet. Nothing if there is no next egg.
 */
export function datesToEgg(pair: Points | undefined, rules: Rules): number | undefined {
  const { points, nextEggAt } = pair ?? { points: 0, nextEggAt: rules.firstEggAt };
  if (nextEggAt === null) return undefined;
  return Math.ceil((nextEggAt - points) / Math.max(rules.pointsWell, rules.pointsUnwell));
}

export function datesToEggText(dates: number | undefined): string {
  if (dates === undefined) return 'Faltan citas para el huevo';
  return dates === 1 ? 'Falta 1 cita para el huevo' : `Faltan ${dates} citas para el huevo`;
}
