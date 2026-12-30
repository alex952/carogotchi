/** Random states, Species and figures from a seeded generator. */
import type {
  CareRules,
  CareState,
  SpeciesRules,
  Stage,
  StageRates,
  Wellbeing,
} from '../../src/care';
import { care, L, MINUTE, musguin } from './fixtures';
import type { Random } from './random';

/** A stat, often at or near an end of the scale or the low mark. */
function stat(random: Random, rules: CareRules): number {
  const { low, statMax, segment } = rules;
  const edges = [0, 1, low - 1, low, low + 1, statMax - segment, statMax - segment + 1, statMax];
  if (random.chance(0.3)) return random.pick(edges);
  if (random.chance(0.3)) return random.int(low + 1, Math.min(statMax, low + 800));
  return random.int(0, statMax);
}

export interface StateOptions {
  stages?: readonly Stage[];
  rules?: CareRules;
}

/** A state with the shape of the rules: `sadSince` has a value exactly while `sad`. */
export function randomState(random: Random, options: StateOptions = {}): CareState {
  const rules = options.rules ?? care;
  const stage = random.pick(options.stages ?? (['baby', 'adult'] as const));
  const wellbeing: Wellbeing = stage === 'egg' ? 'well' : random.pick(['well', 'sad', 'sick']);
  const lastUpdatedAt = L + random.int(0, 100_000) * MINUTE + random.int(0, MINUTE - 1);
  return {
    stage,
    warmth: stage === 'egg' ? random.int(0, 7) : 5,
    lastWarmedAt: random.chance(0.5) ? null : lastUpdatedAt - random.int(0, 30 * MINUTE),
    food: stat(random, rules),
    hygiene: stat(random, rules),
    happiness: stat(random, rules),
    energy: stat(random, rules),
    asleep: stage !== 'egg' && random.chance(0.4),
    wellbeing,
    sadSince:
      wellbeing === 'sad'
        ? lastUpdatedAt - random.int(0, rules.sickAfterSadMinutes - 1) * MINUTE
        : null,
    growthMinutes: stage === 'egg' ? 0 : random.int(0, 6000),
    lastUpdatedAt,
    restedAt: null,
    // Only one that is sick has had any (AD-92).
    sickHelpCount: wellbeing === 'sick' ? random.int(0, rules.help.sickHelpsToRecover - 1) : 0,
  };
}

/**
 * An adult that rests. It is saved up to the minute in which it went to rest, except for some, which
 * no rule leaves: with them `advance` still has minutes to apply.
 */
export function randomResting(random: Random, options: StateOptions = {}): CareState {
  const state = randomState(random, { ...options, stages: ['adult'] });
  const behind = random.chance(0.5) ? 0 : random.int(1, 6000) * MINUTE;
  return { ...state, restedAt: state.lastUpdatedAt + behind + random.int(0, MINUTE - 1) };
}

function randomRates(random: Random): StageRates {
  const rate = (): number => random.pick([0, 1, 2, 3, 7, 13, random.int(0, 40)]);
  return {
    awake: { food: rate(), hygiene: rate(), happiness: rate(), energy: rate() },
    asleep: {
      food: rate(),
      hygiene: rate(),
      happiness: rate(),
      energyGain: random.int(1, 40),
    },
  };
}

/** A Species with other rates and thresholds, under the id of the content or another one. */
export function randomSpecies(random: Random): SpeciesRules & { id: string } {
  return {
    id: random.pick([musguin.id, 'invented-species']),
    egg: { warmthToHatch: random.int(1, 8), warmIntervalMinutes: random.pick([0, 1, 10, 90]) },
    hatch: { ...musguin.hatch },
    stages: {
      baby: { ...randomRates(random), minutesWellToEvolve: random.int(1, 6000) },
      adult: randomRates(random),
    },
  };
}

/** Other shared figures, within what the content requires (healing leaves no stat low). */
export function randomCare(random: Random): CareRules {
  const segment = random.pick([200, 1000, 1440]);
  const statMax = segment * 5;
  const low = random.int(1, statMax - segment);
  return {
    statMax,
    segment,
    low,
    sickAfterSadMinutes: random.int(1, 3000),
    actions: {
      feed: { food: random.int(1, statMax) },
      clean: { hygiene: random.int(1, statMax) },
      play: { happiness: random.int(1, statMax), energyCost: random.int(1, statMax) },
      heal: { floor: random.int(low + 1, statMax) },
    },
    help: {
      feed: { food: random.int(1, statMax) },
      clean: { hygiene: random.int(1, statMax) },
      cheer: { happiness: random.int(1, statMax) },
      sickHelpsToRecover: random.int(1, 5),
    },
  };
}
