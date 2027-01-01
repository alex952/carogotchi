/**
 * What the segment «Ranking» says, without a screen, so that its tests need no browser:
 * `apps/api/test/CONTRACTS-8.3.md`. It imports nothing that needs the DOM.
 */
import type { RankingFamily, RankingResponse } from '@caromagotchi/contracts/wall';

/** Whether the Families have a position to be told: not while nobody has played on any day (R432). */
export const hasPositions = (families: readonly Pick<RankingFamily, 'score'>[]): boolean =>
  families.some(({ score }) => score > 0);

/**
 * How a Family is heard: «1. Familia Olivo Uno», with its own position and not that of the list, or
 * «Familia Olivo Uno» without one. It always ends in the saved name, which is all that is seen (R405).
 */
export function rankHeard({
  name,
  position,
}: Pick<RankingFamily, 'name'> & Partial<Pick<RankingFamily, 'position'>>): string {
  const place = position === undefined ? '' : `${position}. `;
  const word = /^familia(\s|$)/i.test(name) ? '' : 'Familia ';
  return `${place}${word}${name}`;
}

/** The name of its bar: «Puesto 1» or, if another one has the same, «Puesto 1, compartido» (R406). */
export function barHeard(
  { id, position }: Pick<RankingFamily, 'id' | 'position'>,
  families: readonly Pick<RankingFamily, 'id' | 'position'>[],
): string {
  const isShared = families.some((other) => other.id !== id && other.position === position);
  return `Puesto ${position}${isShared ? ', compartido' : ''}`;
}

/**
 * The title over the cards: «Esta semana» or «La semana pasada», by the `kind` of the answer and never by
 * a clock. Without Families, always the first one (R404, R413).
 */
export function weekTitle({ week, families }: Pick<RankingResponse, 'week' | 'families'>): string {
  return families.length > 0 && week.kind === 'previous' ? 'La semana pasada' : 'Esta semana';
}

/** The answer to show once `fresh` has come: whole, and never a mixture of two (R410). */
export function latestRanking(
  shown: RankingResponse | undefined,
  fresh: RankingResponse,
): RankingResponse {
  return shown && fresh.serverNow < shown.serverNow ? shown : fresh;
}
