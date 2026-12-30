import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { StatePhrase } from './state';

/** What the nest of «Sin Carogotchi» says to a screen reader. */
export const NEST_TEXT = 'Huevo en un nido';

/** What the drawing of an egg says to a screen reader. */
export const eggText = (egg: CarogotchiView['egg']): string =>
  egg ? `Huevo, calor ${egg.warmth} de ${egg.warmthToHatch}` : 'Huevo';

/**
 * What the drawing of a baby or an adult says to a screen reader. `owner` is said of one that is
 * visited (D-E06-30).
 */
export const petText = (
  name: CarogotchiView['name'],
  stage: CarogotchiView['stage'],
  state: StatePhrase,
  owner?: string,
): string =>
  `${name}, ${stage === 'adult' ? 'adulto' : 'cría'}${owner ? ` de ${owner}` : ''}, ${state}`;
