/**
 * The rules of care (AD-2, AD-3): pure functions over integers. Instants are milliseconds since the
 * epoch and always arrive as parameters. No function changes the state it receives.
 */

export type StatName = 'food' | 'hygiene' | 'happiness' | 'energy';
export type Stats = Record<StatName, number>;
export type Stage = 'egg' | 'baby' | 'adult';
export type Wellbeing = 'well' | 'sad' | 'sick';
export type CareAction = 'warm' | 'feed' | 'clean' | 'play' | 'sleep' | 'wake' | 'heal';

export interface CareState extends Stats {
  stage: Stage;
  warmth: number;
  lastWarmedAt: number | null;
  asleep: boolean;
  wellbeing: Wellbeing;
  /** Has a value exactly while `wellbeing` is `sad`. */
  sadSince: number | null;
  /** Minutes spent `well` as a baby. It never goes down. */
  growthMinutes: number;
  /** The last whole minute applied. The seconds left over count for the next time. */
  lastUpdatedAt: number;
}

export interface StageRates {
  /** Points lost per minute awake. */
  awake: Stats;
  /** Points lost per minute asleep, except `energyGain`, which is gained. */
  asleep: { food: number; hygiene: number; happiness: number; energyGain: number };
}

/** What the rules need of a Species. It has no id on purpose: no rule may depend on one (AD-10). */
export interface SpeciesRules {
  egg: { warmthToHatch: number; warmIntervalMinutes: number };
  /** The stats of a newborn. */
  hatch: Stats;
  stages: {
    baby: StageRates & { minutesWellToEvolve: number };
    adult: StageRates;
  };
}

/** The figures shared by every Species. */
export interface CareRules {
  statMax: number;
  /** Points in one segment of a meter. */
  segment: number;
  /** A stat with this value or less is low. */
  low: number;
  sickAfterSadMinutes: number;
  actions: {
    feed: { food: number };
    clean: { hygiene: number };
    play: { happiness: number; energyCost: number };
    /** Healing raises to `floor` every stat below it. */
    heal: { floor: number };
  };
}

export type Transition =
  | { type: 'carogotchi.became_sad'; occurredAt: number; stats: StatName[] }
  | { type: 'carogotchi.became_sick'; occurredAt: number }
  | { type: 'carogotchi.recovered'; occurredAt: number; by: 'owner' };

/** Why an action is refused, in the order in which the reasons are checked. */
export type CareRefusal =
  | 'egg'
  | 'not_egg'
  | 'asleep'
  | 'awake'
  | 'sick'
  | 'not_sick'
  | 'not_needed'
  | 'too_tired'
  | 'cooling';

export interface AdvanceResult {
  state: CareState;
  /** In order of `occurredAt`. */
  transitions: Transition[];
  hatchReady: boolean;
  evolveReady: boolean;
}

export type CareResult =
  { ok: true; state: CareState; transitions: Transition[] } | { ok: false; reason: CareRefusal };

export type StageResult =
  { ok: true; state: CareState } | { ok: false; reason: 'not_egg' | 'not_baby' | 'not_ready' };

/**
 * Applies the whole minutes between `lastUpdatedAt` and `now`. It never changes the stage: it says
 * whether the next one is ready.
 */
export function advance(
  _state: CareState,
  _now: number,
  _species: SpeciesRules,
  _care: CareRules,
): AdvanceResult {
  throw new Error('not implemented');
}

/** Applies one action to a state already advanced to `ctx.now`. */
export function applyCare(
  _state: CareState,
  _action: CareAction,
  _ctx: { by: 'owner'; now: number },
  _species: SpeciesRules,
  _care: CareRules,
): CareResult {
  throw new Error('not implemented');
}

/** What `applyCare` would answer to each action, for a state already advanced to `now`. */
export function availableActions(
  _state: CareState,
  _now: number,
  _species: SpeciesRules,
  _care: CareRules,
): Record<CareAction, 'ok' | CareRefusal> {
  throw new Error('not implemented');
}

/** Turns an egg that is ready into a baby. `lastUpdatedAt` does not move. */
export function hatch(
  _state: CareState,
  _now: number,
  _species: SpeciesRules,
  _care: CareRules,
): StageResult {
  throw new Error('not implemented');
}

/** Turns a baby that is ready into an adult. Nothing else changes. */
export function evolve(
  _state: CareState,
  _now: number,
  _species: SpeciesRules,
  _care: CareRules,
): StageResult {
  throw new Error('not implemented');
}

/** Moves every instant of the state by `deltaMs`, when a Member comes back (AD-20). */
export function rebase(_state: CareState, _deltaMs: number): CareState {
  throw new Error('not implemented');
}

/** Filled segments of each meter. */
export function metersOf(_state: CareState, _care: CareRules): Stats {
  throw new Error('not implemented');
}

/** `{type}:{carogotchiId}:{occurredAt}`, the id of the transition in the Activity (AD-3). */
export function transitionId(_carogotchiId: string, _transition: Transition): string {
  throw new Error('not implemented');
}
