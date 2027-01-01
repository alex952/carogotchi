/**
 * What the segment «Ranking» says, without a screen, so that its tests need no browser:
 * `apps/api/test/CONTRACTS-8.3.md`. It imports nothing that needs the DOM.
 */
import type { RankingFamily, RankingResponse } from '@caromagotchi/contracts/wall';

/**
 * How a Family is heard: «1. Familia Olivo Uno», with its own position and not that of the list. It
 * always ends in the saved name, which is all that is seen (R405).
 */
export function rankHeard(_family: Pick<RankingFamily, 'name' | 'position'>): string {
  throw new Error('not implemented');
}

/** The name of its bar: «Puesto 1» or, if another one has the same, «Puesto 1, compartido» (R406). */
export function barHeard(
  _family: Pick<RankingFamily, 'id' | 'position'>,
  _families: readonly Pick<RankingFamily, 'id' | 'position'>[],
): string {
  throw new Error('not implemented');
}

/**
 * The title over the cards: «Esta semana» or «La semana pasada», by the `kind` of the answer and never by
 * a clock. Without Families, always the first one (R404, R413).
 */
export function weekTitle(_ranking: Pick<RankingResponse, 'week' | 'families'>): string {
  throw new Error('not implemented');
}

/** The answer to show once `fresh` has come: whole, and never a mixture of two (R410). */
export function latestRanking(
  _shown: RankingResponse | undefined,
  _fresh: RankingResponse,
): RankingResponse {
  throw new Error('not implemented');
}
