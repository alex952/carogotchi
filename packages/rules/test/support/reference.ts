/**
 * The rules written again, as naively as the documents state them, to check the optimised ones.
 * `advance` applies the rule of one minute once per minute. Keep it naive.
 */
import type {
  AdvanceResult,
  CareAction,
  CareRefusal,
  CareResult,
  CareRules,
  CareState,
  HelpKind,
  ItemUse,
  SpeciesRules,
  StatName,
  Transition,
} from '../../src/care';
import { MINUTE } from './fixtures';

export const STAT_NAMES: readonly StatName[] = ['food', 'hygiene', 'happiness', 'energy'];
export const ACTIONS: readonly CareAction[] = [
  'warm',
  'feed',
  'clean',
  'play',
  'sleep',
  'wake',
  'heal',
];

const lowStats = (state: CareState, care: CareRules): StatName[] =>
  STAT_NAMES.filter((name) => state[name] <= care.low);

const clip = (value: number, care: CareRules): number => Math.min(care.statMax, Math.max(0, value));

/** One minute, on the state itself: rates and clipping, waking, wellbeing, growth. */
function oneMinute(
  state: CareState,
  t: number,
  species: SpeciesRules,
  care: CareRules,
  transitions: Transition[],
): void {
  if (state.stage === 'egg') return;
  const rates = species.stages[state.stage];

  // 1. Rates, then clipping.
  if (state.asleep) {
    state.food = clip(state.food - rates.asleep.food, care);
    state.hygiene = clip(state.hygiene - rates.asleep.hygiene, care);
    state.happiness = clip(state.happiness - rates.asleep.happiness, care);
    state.energy = clip(state.energy + rates.asleep.energyGain, care);
  } else {
    for (const name of STAT_NAMES) state[name] = clip(state[name] - rates.awake[name], care);
  }

  // 2. Waking.
  if (state.asleep && state.energy === care.statMax) state.asleep = false;

  // 3. Wellbeing.
  if (state.wellbeing !== 'sick') {
    const low = lowStats(state, care);
    if (low.length === 0) {
      state.wellbeing = 'well';
      state.sadSince = null;
    } else if (state.wellbeing === 'well') {
      state.wellbeing = 'sad';
      state.sadSince = t;
      transitions.push({ type: 'carogotchi.became_sad', occurredAt: t, stats: low });
    } else if (t - (state.sadSince as number) >= care.sickAfterSadMinutes * MINUTE) {
      state.wellbeing = 'sick';
      state.sadSince = null;
      transitions.push({ type: 'carogotchi.became_sick', occurredAt: t });
    }
  }

  // 4. Growth.
  if (state.stage === 'baby' && state.wellbeing === 'well') state.growthMinutes += 1;
}

/** One that rests lives until it went to rest, and not a minute more (E05-REQ-05). */
const wholeMinutes = (state: CareState, now: number): number => {
  const until = state.restedAt === null ? now : Math.min(now, state.restedAt);
  return Math.max(0, Math.floor((until - state.lastUpdatedAt) / MINUTE));
};

export function referenceAdvance(
  initial: CareState,
  now: number,
  species: SpeciesRules,
  care: CareRules,
): AdvanceResult {
  const state = { ...initial };
  const transitions: Transition[] = [];
  const minutes = wholeMinutes(initial, now);
  for (let k = 1; k <= minutes; k += 1) {
    oneMinute(state, initial.lastUpdatedAt + k * MINUTE, species, care, transitions);
  }
  state.lastUpdatedAt = initial.lastUpdatedAt + minutes * MINUTE;
  return {
    state,
    transitions,
    hatchReady: state.stage === 'egg' && state.warmth >= species.egg.warmthToHatch,
    evolveReady:
      state.stage === 'baby' && state.growthMinutes >= species.stages.baby.minutesWellToEvolve,
  };
}

/**
 * The minutes (counted from `lastUpdatedAt`) in which something changes course: a stat crosses
 * `low` or reaches an end of the scale, it wakes, its wellbeing changes or it is ready to evolve.
 */
export function thresholdMinutes(
  initial: CareState,
  minutes: number,
  species: SpeciesRules,
  care: CareRules,
): number[] {
  const state = { ...initial };
  const found: number[] = [];
  for (let k = 1; k <= minutes; k += 1) {
    const before = { ...state };
    oneMinute(state, initial.lastUpdatedAt + k * MINUTE, species, care, []);
    const crossed = STAT_NAMES.some(
      (name) =>
        before[name] <= care.low !== state[name] <= care.low ||
        (before[name] !== state[name] && (state[name] === 0 || state[name] === care.statMax)),
    );
    const ripe = species.stages.baby.minutesWellToEvolve;
    if (
      crossed ||
      before.asleep !== state.asleep ||
      before.wellbeing !== state.wellbeing ||
      (before.growthMinutes < ripe && state.growthMinutes >= ripe)
    ) {
      found.push(k);
    }
  }
  return found;
}

/** The first reason that applies, in the order of the documents, or `ok`. */
export function referenceAnswer(
  state: CareState,
  action: CareAction,
  now: number,
  species: SpeciesRules,
  care: CareRules,
): 'ok' | CareRefusal {
  /** A meter that is not full: one segment or more is missing (5760 or less with the content). */
  const full = (value: number): boolean => value > care.statMax - care.segment;

  if (state.restedAt !== null) return 'resting';
  if (action === 'warm') {
    if (state.stage !== 'egg') return 'not_egg';
    if (state.warmth >= species.egg.warmthToHatch) return 'not_needed';
    const interval = species.egg.warmIntervalMinutes * MINUTE;
    if (interval > 0 && state.lastWarmedAt !== null && now - state.lastWarmedAt < interval) {
      return 'cooling';
    }
    return 'ok';
  }
  if (state.stage === 'egg') return 'egg';
  if (action === 'wake') return state.asleep ? 'ok' : 'awake';
  if (action === 'heal') return state.wellbeing === 'sick' ? 'ok' : 'not_sick';
  if (state.asleep) return 'asleep';
  if (action === 'feed') return full(state.food) ? 'not_needed' : 'ok';
  if (action === 'clean') return full(state.hygiene) ? 'not_needed' : 'ok';
  if (action === 'sleep') return full(state.energy) ? 'not_needed' : 'ok';
  if (state.wellbeing === 'sick') return 'sick';
  if (full(state.happiness)) return 'not_needed';
  return state.energy - care.actions.play.energyCost > care.low ? 'ok' : 'too_tired';
}

/** `applyCare` as the table of actions states it. */
export function referenceApply(
  initial: CareState,
  action: CareAction,
  now: number,
  species: SpeciesRules,
  care: CareRules,
): CareResult {
  const answer = referenceAnswer(initial, action, now, species, care);
  if (answer !== 'ok') return { ok: false, reason: answer };

  const state = { ...initial };
  const transitions: Transition[] = [];
  const { actions } = care;
  if (action === 'warm') {
    state.warmth += 1;
    state.lastWarmedAt = now;
    return { ok: true, state, transitions };
  }
  if (action === 'feed') state.food = clip(state.food + actions.feed.food, care);
  if (action === 'clean') state.hygiene = clip(state.hygiene + actions.clean.hygiene, care);
  if (action === 'play') {
    state.happiness = clip(state.happiness + actions.play.happiness, care);
    state.energy = clip(state.energy - actions.play.energyCost, care);
  }
  if (action === 'sleep') state.asleep = true;
  if (action === 'wake') state.asleep = false;
  if (action === 'heal') {
    for (const name of STAT_NAMES) {
      state[name] = clip(Math.max(state[name], actions.heal.floor), care);
    }
    state.wellbeing = 'well';
    state.sadSince = null;
    state.sickHelpCount = 0;
    const occurredAt = Math.max(now, state.lastUpdatedAt);
    transitions.push({ type: 'carogotchi.recovered', occurredAt, by: 'owner' });
  } else if (state.wellbeing !== 'sick') {
    const low = lowStats(state, care);
    if (low.length === 0) {
      state.wellbeing = 'well';
      state.sadSince = null;
    } else if (state.wellbeing === 'well') {
      state.wellbeing = 'sad';
      state.sadSince = state.lastUpdatedAt;
      transitions.push({
        type: 'carogotchi.became_sad',
        occurredAt: state.lastUpdatedAt,
        stats: low,
      });
    }
  }
  return { ok: true, state, transitions };
}

export const HELPS: readonly HelpKind[] = ['feed', 'clean', 'cheer'];

/** Where the help and the food of somebody else stop: the last value that is not full (R127). */
export const relativeCap = (care: CareRules): number => care.statMax - care.segment;

/** Up to there, and never down to there. */
const raisedByRelative = (value: number, points: number, care: CareRules): number =>
  value >= relativeCap(care) ? value : Math.min(value + points, relativeCap(care));

/** What the help of somebody else does: R1 to R6 of `CONTRACTS-6.2.md`, with R127 of `CONTRACTS-6.3.md`. */
export function referenceHelp(
  initial: CareState,
  help: HelpKind,
  now: number,
  care: CareRules,
): CareResult {
  const stat = ({ feed: 'food', clean: 'hygiene', cheer: 'happiness' } as const)[help];
  const isSick = initial.wellbeing === 'sick';
  if (initial.restedAt !== null) return { ok: false, reason: 'resting' };
  if (initial.stage === 'egg') return { ok: false, reason: 'egg' };
  if (initial.asleep) return { ok: false, reason: 'asleep' };
  if (!isSick && initial[stat] >= relativeCap(care)) {
    return { ok: false, reason: 'not_needed' };
  }

  const state = { ...initial };
  const { feed, clean, cheer } = care.help;
  if (help === 'feed') state.food = raisedByRelative(state.food, feed.food, care);
  if (help === 'clean') state.hygiene = raisedByRelative(state.hygiene, clean.hygiene, care);
  if (help === 'cheer') state.happiness = raisedByRelative(state.happiness, cheer.happiness, care);
  if (!isSick) {
    const isLow = lowStats(state, care).length > 0;
    state.wellbeing = isLow ? 'sad' : 'well';
    if (!isLow) state.sadSince = null;
    return { ok: true, state, transitions: [] };
  }
  state.sickHelpCount += 1;
  if (state.sickHelpCount < care.help.sickHelpsToRecover) {
    return { ok: true, state, transitions: [] };
  }
  for (const name of STAT_NAMES) state[name] = Math.max(state[name], care.actions.heal.floor);
  state.wellbeing = 'well';
  state.sadSince = null;
  state.sickHelpCount = 0;
  const occurredAt = Math.max(now, state.lastUpdatedAt);
  return {
    ok: true,
    state,
    transitions: [{ type: 'carogotchi.recovered', occurredAt, by: 'help' }],
  };
}

/** What an item from somebody else does: R65 to R69 and R127 of `apps/api/test/CONTRACTS-6.3.md`. */
export function referenceGift(
  initial: CareState,
  action: 'feed' | 'heal',
  item: ItemUse,
  now: number,
  care: CareRules,
): CareResult {
  const fits =
    (item.kind === 'food' && action === 'feed') || (item.kind === 'medicine' && action === 'heal');
  if (!fits) return { ok: false, reason: 'wrong_item' };
  if (initial.restedAt !== null) return { ok: false, reason: 'resting' };
  if (initial.stage === 'egg') return { ok: false, reason: 'egg' };

  const state = { ...initial };
  if (item.kind === 'medicine') {
    if (state.wellbeing !== 'sick') return { ok: false, reason: 'not_sick' };
    for (const name of STAT_NAMES) {
      state[name] = clip(Math.max(state[name], item.effect.healFloor), care);
    }
    state.wellbeing = 'well';
    state.sadSince = null;
    state.sickHelpCount = 0;
    const occurredAt = Math.max(now, state.lastUpdatedAt);
    return {
      ok: true,
      state,
      transitions: [{ type: 'carogotchi.recovered', occurredAt, by: 'gift' }],
    };
  }

  if (state.asleep) return { ok: false, reason: 'asleep' };
  // Of one that is sick too, unlike a help.
  if (state.food >= relativeCap(care)) return { ok: false, reason: 'not_needed' };
  const { food, happiness = 0 } = item.effect as { food: number; happiness?: number };
  state.food = raisedByRelative(state.food, food, care);
  state.happiness = raisedByRelative(state.happiness, happiness, care);
  if (state.wellbeing !== 'sick') {
    const isLow = lowStats(state, care).length > 0;
    state.wellbeing = isLow ? 'sad' : 'well';
    if (!isLow) state.sadSince = null;
  }
  return { ok: true, state, transitions: [] };
}
