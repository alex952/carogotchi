import { care, species } from '@caromagotchi/content/data';
import type { CareState, Stats } from '../../src/care';

export const MINUTE = 60_000;
/** The initial `lastUpdatedAt`: a real instant that is not a whole minute. */
export const L = Date.parse('2027-01-05T09:17:23.456Z');
/** `L` plus a number of minutes, and optionally some milliseconds. */
export const at = (minutes: number, ms = 0): number => L + minutes * MINUTE + ms;

const [first] = species;
if (!first) throw new Error('no Species in the content');
/** The Species of the worked examples. Found by position: no code names a Species. */
export const musguin = first;
export { care };

/** Stats in the order `food`/`hygiene`/`happiness`/`energy`. */
export const stats = (food: number, hygiene: number, happiness: number, energy: number): Stats => ({
  food,
  hygiene,
  happiness,
  energy,
});

/** A baby, awake, `well`, with 7200 in all four, unless said otherwise. */
export const baby = (changes: Partial<CareState> = {}): CareState => ({
  stage: 'baby',
  warmth: 5,
  lastWarmedAt: null,
  ...stats(7200, 7200, 7200, 7200),
  asleep: false,
  wellbeing: 'well',
  sadSince: null,
  growthMinutes: 0,
  lastUpdatedAt: L,
  restedAt: null,
  sickHelpCount: 0,
  ...changes,
});

export const adult = (changes: Partial<CareState> = {}): CareState =>
  baby({ stage: 'adult', ...changes });

export const egg = (changes: Partial<CareState> = {}): CareState =>
  baby({ stage: 'egg', warmth: 0, ...changes });

export const statsOf = ({ food, hygiene, happiness, energy }: CareState): Stats => ({
  food,
  hygiene,
  happiness,
  energy,
});

export function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}
