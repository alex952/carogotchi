/**
 * The rules of care (AD-2, AD-3): pure functions over integers. Instants are milliseconds since the
 * epoch and always arrive as parameters. No function changes the state it receives.
 */

export type StatName = 'food' | 'hygiene' | 'happiness' | 'energy';
export type Stats = Record<StatName, number>;
export type Stage = 'egg' | 'baby' | 'adult';
export type Wellbeing = 'well' | 'sad' | 'sick';
export type CareAction = 'warm' | 'feed' | 'clean' | 'play' | 'sleep' | 'wake' | 'heal';
/** What a Member does for the Carogotchi of another. */
export type HelpKind = 'feed' | 'clean' | 'cheer';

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
  /** Since when it rests, frozen; null while it is at home. Only an adult rests. */
  restedAt: number | null;
  /** The helps accepted since it is `sick`, and 0 whenever it is not (AD-92). */
  sickHelpCount: number;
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
  /** What each help adds. It costs no energy. */
  help: {
    feed: { food: number };
    clean: { hygiene: number };
    cheer: { happiness: number };
    /** With this many, one that is sick heals as with `heal` and without an item. */
    sickHelpsToRecover: number;
  };
}

export type Transition =
  | { type: 'carogotchi.became_sad'; occurredAt: number; stats: StatName[] }
  | { type: 'carogotchi.became_sick'; occurredAt: number }
  | { type: 'carogotchi.recovered'; occurredAt: number; by: 'owner' | 'help' | 'gift' };

/** Why an action is refused, in the order in which the reasons are checked. */
export type CareRefusal =
  | 'resting'
  | 'egg'
  | 'not_egg'
  | 'asleep'
  | 'awake'
  | 'sick'
  | 'not_sick'
  | 'not_needed'
  | 'too_tired'
  | 'cooling';

/** Why a help is refused, in the order in which the reasons are checked. */
export type HelpRefusal = Extract<CareRefusal, 'resting' | 'egg' | 'asleep' | 'not_needed'>;

export interface AdvanceResult {
  state: CareState;
  /** In order of `occurredAt`. */
  transitions: Transition[];
  hatchReady: boolean;
  evolveReady: boolean;
}

/** What a care does with an item, in the place of its basic effect. It has no id on purpose (AD-10). */
export type ItemUse =
  | { kind: 'food'; effect: { food: number; happiness?: number } }
  | { kind: 'toy'; effect: { happiness: number; energyCost: number } }
  | { kind: 'medicine'; effect: { healFloor: number } };

/** An owner with their own. */
export interface OwnerCtx {
  by: 'owner';
  now: number;
  item?: ItemUse;
}

/** Somebody who helps the Carogotchi of another. */
export interface HelpCtx {
  by: 'relative';
  now: number;
  /** The same as the action. */
  help: HelpKind;
}

/** Somebody who gives something to the Carogotchi of another. */
export interface GiftCtx {
  by: 'relative';
  now: number;
  /** Food with `feed` and medicine with `heal`. A toy goes to its owner and never comes here. */
  item: ItemUse;
}

export type CareResult =
  | { ok: true; state: CareState; transitions: Transition[] }
  /** `wrong_item` goes before any other reason: the item is not for that action. */
  | { ok: false; reason: CareRefusal | 'wrong_item' };

export type StageResult =
  | { ok: true; state: CareState }
  | { ok: false; reason: 'resting' | 'not_egg' | 'not_baby' | 'not_ready' };

export type RestResult =
  | { ok: true; state: CareState; transitions: Transition[] }
  | { ok: false; reason: 'not_adult' | 'resting' };

export type ComeHomeResult = { ok: true; state: CareState } | { ok: false; reason: 'not_resting' };

const MINUTE = 60_000;
const STAT_NAMES: readonly StatName[] = ['food', 'hygiene', 'happiness', 'energy'];
const ACTION_OF_ITEM = {
  food: 'feed',
  toy: 'play',
  medicine: 'heal',
} as const satisfies Record<ItemUse['kind'], CareAction>;

/**
 * An egg as it arrives, cold and with the stats of a newborn. Whoever creates one chooses the
 * Species: here no Species is the usual one.
 */
export function newEgg(now: number, species: SpeciesRules): CareState {
  const { food, hygiene, happiness, energy } = species.hatch;
  return {
    stage: 'egg',
    warmth: 0,
    lastWarmedAt: null,
    food,
    hygiene,
    happiness,
    energy,
    asleep: false,
    wellbeing: 'well',
    sadSince: null,
    growthMinutes: 0,
    lastUpdatedAt: now,
    restedAt: null,
    sickHelpCount: 0,
  };
}

/**
 * Applies the whole minutes between `lastUpdatedAt` and `now`, or since when it rests if that is
 * before: no caller can age one that rests (AD-71). It never changes the stage: it says whether the
 * next one is ready.
 *
 * The result is that of `applyMinute` once per minute. The minutes in which neither the sleep nor
 * the wellbeing can change are applied together, so the cost does not depend on the time elapsed.
 */
export function advance(
  state: CareState,
  now: number,
  species: SpeciesRules,
  care: CareRules,
): AdvanceResult {
  const transitions: Transition[] = [];
  let next = { ...state };
  const until = state.restedAt === null ? now : Math.min(now, state.restedAt);
  let minutes = Math.max(0, Math.floor((until - state.lastUpdatedAt) / MINUTE));

  if (state.stage === 'egg') {
    next.lastUpdatedAt += minutes * MINUTE;
    minutes = 0;
  }
  while (minutes > 0) {
    const quiet = Math.min(minutes, minutesToNextChange(next, species, care) - 1);
    next = passQuietMinutes(next, quiet, species, care);
    minutes -= quiet;
    if (minutes > 0) {
      next = applyMinute(next, species, care, transitions);
      minutes -= 1;
    }
  }

  return {
    state: next,
    transitions,
    hatchReady: isHatchReady(next, species),
    evolveReady: isEvolveReady(next, species),
  };
}

/**
 * Applies one action to a state already advanced to `ctx.now`. An item changes what the action does,
 * never when it is accepted (D-E04-09). A relative helps or gives, and does nothing else (AD-91).
 */
export function applyCare(
  state: CareState,
  action: CareAction,
  ctx: OwnerCtx,
  species: SpeciesRules,
  care: CareRules,
): CareResult;
export function applyCare(
  state: CareState,
  action: HelpKind,
  ctx: HelpCtx,
  species: SpeciesRules,
  care: CareRules,
): CareResult;
export function applyCare(
  state: CareState,
  action: 'feed' | 'heal',
  ctx: GiftCtx,
  species: SpeciesRules,
  care: CareRules,
): CareResult;
export function applyCare(
  state: CareState,
  action: CareAction | HelpKind,
  ctx: OwnerCtx | HelpCtx | GiftCtx,
  species: SpeciesRules,
  care: CareRules,
): CareResult {
  if (ctx.by === 'relative') {
    if ('item' in ctx) return giftOfRelative(state, action as CareAction, ctx, species, care);
    if (action !== ctx.help) throw new Error('The help is not that of the action');
    return helpOfRelative(state, ctx, care);
  }
  // Of an owner the first signature takes no `cheer`.
  return careWith(state, action as CareAction, ctx, species, care);
}

/** What an owner does with the same item, but food never fills a meter. A toy never acts on it. */
function giftOfRelative(
  state: CareState,
  action: CareAction,
  { now, item }: GiftCtx,
  species: SpeciesRules,
  care: CareRules,
): CareResult {
  if (item.kind === 'toy') return { ok: false, reason: 'wrong_item' };
  return careWith(state, action, { by: 'gift', now, item }, species, care);
}

function careWith(
  state: CareState,
  action: CareAction,
  ctx: { readonly by: 'owner' | 'gift'; readonly now: number; readonly item?: ItemUse },
  species: SpeciesRules,
  care: CareRules,
): CareResult {
  const { item } = ctx;
  if (item && ACTION_OF_ITEM[item.kind] !== action) return { ok: false, reason: 'wrong_item' };
  const isGift = ctx.by === 'gift';
  const reason =
    refusalOf(state, action, ctx.now, species, care) ??
    (isGift && action === 'feed' && !hasRoomForRelative(state, 'food', care) ? 'not_needed' : null);
  if (reason) return { ok: false, reason };

  const { feed, clean, play, heal } = care.actions;
  const raised = (stat: StatName, points: number) =>
    isGift ? raisedByRelative(state[stat], points, care) : clip(state[stat] + points, care);
  switch (action) {
    case 'warm':
      return {
        ok: true,
        state: { ...state, warmth: state.warmth + 1, lastWarmedAt: ctx.now },
        transitions: [],
      };
    case 'heal': {
      const floor = item?.kind === 'medicine' ? item.effect.healFloor : heal.floor;
      return healed(state, floor, ctx, care);
    }
    case 'feed': {
      const effect: { food: number; happiness?: number } =
        item?.kind === 'food' ? item.effect : feed;
      return settled(
        {
          ...state,
          food: raised('food', effect.food),
          happiness: raised('happiness', effect.happiness ?? 0),
        },
        care,
      );
    }
    case 'clean':
      return settled({ ...state, hygiene: raised('hygiene', clean.hygiene) }, care);
    case 'play': {
      const effect = item?.kind === 'toy' ? item.effect : play;
      return settled(
        {
          ...state,
          happiness: raised('happiness', effect.happiness),
          energy: raised('energy', -effect.energyCost),
        },
        care,
      );
    }
    case 'sleep':
      return settled({ ...state, asleep: true }, care);
    case 'wake':
      return settled({ ...state, asleep: false }, care);
  }
}

/** It costs no energy. The last of the helps that one that is sick needs also heals it (AD-92). */
function helpOfRelative(state: CareState, { help, now }: HelpCtx, care: CareRules): CareResult {
  const reason = helpRefusalOf(state, help, care);
  if (reason) return { ok: false, reason };

  const effect: Partial<Stats> = care.help[help];
  const helped = { ...state };
  for (const stat of STAT_NAMES) {
    helped[stat] = raisedByRelative(state[stat], effect[stat] ?? 0, care);
  }
  if (state.wellbeing !== 'sick') return settled(helped, care);

  helped.sickHelpCount += 1;
  return helped.sickHelpCount < care.help.sickHelpsToRecover
    ? { ok: true, state: helped, transitions: [] }
    : healed(helped, care.actions.heal.floor, { by: 'help', now }, care);
}

/** What `applyCare` would answer to each action, for a state already advanced to `now`. */
export function availableActions(
  state: CareState,
  now: number,
  species: SpeciesRules,
  care: CareRules,
): Record<CareAction, 'ok' | CareRefusal> {
  const answer = (action: CareAction) => refusalOf(state, action, now, species, care) ?? 'ok';
  return {
    warm: answer('warm'),
    feed: answer('feed'),
    clean: answer('clean'),
    play: answer('play'),
    sleep: answer('sleep'),
    wake: answer('wake'),
    heal: answer('heal'),
  };
}

/**
 * What a help of each kind would get, for a state already advanced to `now`. The meter refuses it
 * only in one that is not sick (AD-91), and one point before it refuses its owner (D-E06-93). It says
 * nothing of the limit of the day.
 */
export function availableHelps(
  state: CareState,
  _now: number,
  _species: SpeciesRules,
  care: CareRules,
): Record<HelpKind, 'ok' | HelpRefusal> {
  const answer = (kind: HelpKind) => helpRefusalOf(state, kind, care) ?? 'ok';
  return { feed: answer('feed'), clean: answer('clean'), cheer: answer('cheer') };
}

/** Turns an egg that is ready into a baby. `lastUpdatedAt` does not move. */
export function hatch(
  state: CareState,
  _now: number,
  species: SpeciesRules,
  _care: CareRules,
): StageResult {
  if (state.restedAt !== null) return { ok: false, reason: 'resting' };
  if (state.stage !== 'egg') return { ok: false, reason: 'not_egg' };
  if (!isHatchReady(state, species)) return { ok: false, reason: 'not_ready' };
  const { food, hygiene, happiness, energy } = species.hatch;
  return {
    ok: true,
    state: {
      ...state,
      stage: 'baby',
      food,
      hygiene,
      happiness,
      energy,
      asleep: false,
      wellbeing: 'well',
      sadSince: null,
      growthMinutes: 0,
    },
  };
}

/** Turns a baby that is ready into an adult. Nothing else changes. */
export function evolve(
  state: CareState,
  _now: number,
  species: SpeciesRules,
  _care: CareRules,
): StageResult {
  if (state.restedAt !== null) return { ok: false, reason: 'resting' };
  if (state.stage !== 'baby') return { ok: false, reason: 'not_baby' };
  if (!isEvolveReady(state, species)) return { ok: false, reason: 'not_ready' };
  return { ok: true, state: { ...state, stage: 'adult' } };
}

/**
 * Sends an adult to rest at `now`, with what time has done to it until then. It takes the state as
 * it was saved. Neither its sleep nor its wellbeing changes: it comes back the same.
 */
export function rest(
  state: CareState,
  now: number,
  species: SpeciesRules,
  care: CareRules,
): RestResult {
  if (state.stage !== 'adult') return { ok: false, reason: 'not_adult' };
  if (state.restedAt !== null) return { ok: false, reason: 'resting' };
  const advanced = advance(state, now, species, care);
  return {
    ok: true,
    state: { ...advanced.state, restedAt: now },
    transitions: advanced.transitions,
  };
}

/** Brings home one that rests, as if the time that it rested had not passed. */
export function comeHome(state: CareState, now: number): ComeHomeResult {
  if (state.restedAt === null) return { ok: false, reason: 'not_resting' };
  const rested = Math.max(0, now - state.restedAt);
  return { ok: true, state: { ...rebase(state, rested), restedAt: null } };
}

/**
 * Moves every instant of the state by `deltaMs`: when a Member comes back (AD-20) and when a
 * Carogotchi comes home (AD-71).
 */
export function rebase(state: CareState, deltaMs: number): CareState {
  const moved = (instant: number | null) => (instant === null ? null : instant + deltaMs);
  return {
    ...state,
    lastUpdatedAt: state.lastUpdatedAt + deltaMs,
    sadSince: moved(state.sadSince),
    lastWarmedAt: moved(state.lastWarmedAt),
    restedAt: moved(state.restedAt),
  };
}

/** Filled segments of each meter. */
export function metersOf(state: CareState, care: CareRules): Stats {
  return {
    food: meterOf(state.food, care),
    hygiene: meterOf(state.hygiene, care),
    happiness: meterOf(state.happiness, care),
    energy: meterOf(state.energy, care),
  };
}

/** `{type}:{carogotchiId}:{occurredAt}`, the id of the transition in the Activity (AD-3). */
export function transitionId(carogotchiId: string, transition: Transition): string {
  return `${transition.type}:${carogotchiId}:${transition.occurredAt}`;
}

const clip = (value: number, care: CareRules) => Math.min(care.statMax, Math.max(0, value));

const meterOf = (value: number, care: CareRules) => Math.ceil(value / care.segment);

const lowStats = (state: CareState, care: CareRules) =>
  STAT_NAMES.filter((stat) => state[stat] <= care.low);

const isHatchReady = (state: CareState, species: SpeciesRules) =>
  state.stage === 'egg' && state.warmth >= species.egg.warmthToHatch;

const isEvolveReady = (state: CareState, species: SpeciesRules) =>
  state.stage === 'baby' && state.growthMinutes >= species.stages.baby.minutesWellToEvolve;

/** Points that each stat gains per minute; negative when it loses them. */
function changePerMinute(state: CareState, species: SpeciesRules): Stats {
  const { awake, asleep } = state.stage === 'adult' ? species.stages.adult : species.stages.baby;
  const lost = state.asleep ? { ...asleep, energy: -asleep.energyGain } : awake;
  return {
    food: -lost.food,
    hygiene: -lost.hygiene,
    happiness: -lost.happiness,
    energy: -lost.energy,
  };
}

/** The first minute, from 1, in which the sleep or the wellbeing may change. */
function minutesToNextChange(state: CareState, species: SpeciesRules, care: CareRules): number {
  const change = changePerMinute(state, species);
  const minutes = STAT_NAMES.map((stat) => minutesToCrossLow(state[stat], change[stat], care.low));

  if (state.asleep) minutes.push(Math.ceil((care.statMax - state.energy) / change.energy));
  if (state.wellbeing !== 'sick') {
    const isSad = state.sadSince !== null;
    // No rule leaves the stats and the wellbeing out of step. If they arrive so, minute 1 settles it.
    if (isSad !== lowStats(state, care).length > 0) return 1;
    if (state.sadSince !== null) {
      const sickAt = state.sadSince + care.sickAfterSadMinutes * MINUTE;
      minutes.push(Math.ceil((sickAt - state.lastUpdatedAt) / MINUTE));
    }
  }
  return Math.max(1, Math.min(...minutes));
}

/** The first minute in which a stat becomes low or stops being low. */
function minutesToCrossLow(value: number, change: number, low: number): number {
  if (value > low && change < 0) return Math.ceil((value - low) / -change);
  if (value <= low && change > 0) return Math.floor((low - value) / change) + 1;
  return Number.POSITIVE_INFINITY;
}

/** The rates of `minutes` minutes, all of them awake or all of them asleep. */
function applyRates(
  state: CareState,
  minutes: number,
  species: SpeciesRules,
  care: CareRules,
): CareState {
  const change = changePerMinute(state, species);
  const next = { ...state, lastUpdatedAt: state.lastUpdatedAt + minutes * MINUTE };
  for (const stat of STAT_NAMES) next[stat] = clip(state[stat] + change[stat] * minutes, care);
  return next;
}

/** Rates and growth of `minutes` minutes in which the sleep and the wellbeing stay as they are. */
function passQuietMinutes(
  state: CareState,
  minutes: number,
  species: SpeciesRules,
  care: CareRules,
): CareState {
  const next = applyRates(state, minutes, species, care);
  if (next.stage === 'baby' && next.wellbeing === 'well') next.growthMinutes += minutes;
  return next;
}

/** The rule of one minute, in its order: rates, waking, wellbeing and growth. */
function applyMinute(
  state: CareState,
  species: SpeciesRules,
  care: CareRules,
  transitions: Transition[],
): CareState {
  const next = applyRates(state, 1, species, care);

  if (next.asleep && next.energy === care.statMax) next.asleep = false;

  const occurredAt = next.lastUpdatedAt;
  if (next.wellbeing !== 'sick') {
    const stats = lowStats(next, care);
    if (stats.length === 0) {
      next.wellbeing = 'well';
      next.sadSince = null;
    } else if (next.sadSince === null) {
      next.wellbeing = 'sad';
      next.sadSince = occurredAt;
      transitions.push({ type: 'carogotchi.became_sad', occurredAt, stats });
    } else if (occurredAt - next.sadSince >= care.sickAfterSadMinutes * MINUTE) {
      next.wellbeing = 'sick';
      next.sadSince = null;
      transitions.push({ type: 'carogotchi.became_sick', occurredAt });
    }
  }

  if (next.stage === 'baby' && next.wellbeing === 'well') next.growthMinutes += 1;
  return next;
}

/** Out of `sick`, with every stat at `floor` or more and no help counted. */
function healed(
  state: CareState,
  floor: number,
  { by, now }: { readonly by: 'owner' | 'help' | 'gift'; readonly now: number },
  care: CareRules,
): CareResult {
  const next: CareState = { ...state, wellbeing: 'well', sadSince: null, sickHelpCount: 0 };
  for (const stat of STAT_NAMES) next[stat] = clip(Math.max(state[stat], floor), care);
  const occurredAt = Math.max(now, state.lastUpdatedAt);
  return {
    ok: true,
    state: next,
    transitions: [{ type: 'carogotchi.recovered', occurredAt, by }],
  };
}

/**
 * The wellbeing after an accepted action. Only `healed` takes a Carogotchi out of `sick`. Exported for
 * a date, which goes through no action.
 */
export function settled(state: CareState, care: CareRules): CareResult {
  if (state.wellbeing === 'sick') return { ok: true, state, transitions: [] };
  const stats = lowStats(state, care);
  if (stats.length === 0) {
    return { ok: true, state: { ...state, wellbeing: 'well', sadSince: null }, transitions: [] };
  }
  if (state.sadSince !== null) return { ok: true, state, transitions: [] };
  const occurredAt = state.lastUpdatedAt;
  return {
    ok: true,
    state: { ...state, wellbeing: 'sad', sadSince: occurredAt },
    transitions: [{ type: 'carogotchi.became_sad', occurredAt, stats }],
  };
}

const RAISED_STAT = {
  feed: 'food',
  clean: 'hygiene',
  play: 'happiness',
  sleep: 'energy',
} as const satisfies Partial<Record<CareAction, StatName>>;

/** The first reason to refuse an action, in the order of `CareRefusal`, or null if it is accepted. */
function refusalOf(
  state: CareState,
  action: CareAction,
  now: number,
  species: SpeciesRules,
  care: CareRules,
): CareRefusal | null {
  if (state.restedAt !== null) return 'resting';
  if (action === 'warm') {
    if (state.stage !== 'egg') return 'not_egg';
    if (state.warmth >= species.egg.warmthToHatch) return 'not_needed';
    return isCooling(state, now, species) ? 'cooling' : null;
  }
  if (state.stage === 'egg') return 'egg';
  if (action === 'heal') return state.wellbeing === 'sick' ? null : 'not_sick';
  if (action === 'wake') return state.asleep ? null : 'awake';
  if (state.asleep) return 'asleep';
  if (action === 'play' && state.wellbeing === 'sick') return 'sick';
  if (isFull(state, RAISED_STAT[action], care)) return 'not_needed';
  if (action === 'play' && state.energy - care.actions.play.energyCost <= care.low) {
    return 'too_tired';
  }
  return null;
}

const HELPED_STAT = {
  feed: 'food',
  clean: 'hygiene',
  cheer: 'happiness',
} as const satisfies Record<HelpKind, StatName>;

/** The first reason to refuse a help, in the order of `HelpRefusal`, or null if it is accepted. */
function helpRefusalOf(state: CareState, kind: HelpKind, care: CareRules): HelpRefusal | null {
  if (state.restedAt !== null) return 'resting';
  if (state.stage === 'egg') return 'egg';
  if (state.asleep) return 'asleep';
  // Every help counts towards healing one that is sick, so its meter does not refuse it (AD-91).
  if (state.wellbeing !== 'sick' && !hasRoomForRelative(state, HELPED_STAT[kind], care)) {
    return 'not_needed';
  }
  return null;
}

/** Every segment of its meter is filled, although the stat may be below its maximum. */
const isFull = (state: CareState, stat: StatName, care: CareRules) =>
  meterOf(state[stat], care) >= meterOf(care.statMax, care);

/**
 * The highest value that is not full. A help, gifted food and a date stop there, so that they never
 * leave the owner without a care that is accepted, which is what keeps the streak (D-E06-93, D-E07-12).
 */
const relativeCap = (care: CareRules) => (meterOf(care.statMax, care) - 1) * care.segment;

const hasRoomForRelative = (state: CareState, stat: StatName, care: CareRules) =>
  state[stat] < relativeCap(care);

/** One that is already over the cap stays as it is. */
export const raisedByRelative = (value: number, points: number, care: CareRules) =>
  Math.max(value, Math.min(value + points, relativeCap(care)));

function isCooling(state: CareState, now: number, species: SpeciesRules): boolean {
  const interval = species.egg.warmIntervalMinutes * MINUTE;
  // Without an interval there is no wait, even if `now` is before the last time.
  return interval > 0 && state.lastWarmedAt !== null && now - state.lastWarmedAt < interval;
}
