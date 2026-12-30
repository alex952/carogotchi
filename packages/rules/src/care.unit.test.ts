import { care, species } from '@caromagotchi/content/data';
import { describe, expect, it } from 'vitest';
import {
  advance,
  applyCare,
  availableActions,
  availableHelps,
  type CareAction,
  type CareRules,
  type CareState,
  comeHome,
  evolve,
  type HelpKind,
  hatch,
  type ItemUse,
  metersOf,
  newEgg,
  rebase,
  rest,
  type SpeciesRules,
  type StatName,
  transitionId,
} from './care';

function firstSpecies(): SpeciesRules {
  const [first] = species;
  if (!first) throw new Error('no Species in the content');
  return first;
}
const musguin = firstSpecies();
const MINUTE = 60_000;
const L = 1_800_000_012_345;
const at = (minutes: number) => L + minutes * MINUTE;

type Values = [food: number, hygiene: number, happiness: number, energy: number];
const FULL: Values = [7200, 7200, 7200, 7200];
const EMPTY: Values = [0, 0, 0, 0];

function stateOf(
  [food, hygiene, happiness, energy]: Values,
  rest: Partial<CareState> = {},
): CareState {
  return {
    stage: 'baby',
    warmth: 5,
    lastWarmedAt: null,
    food,
    hygiene,
    happiness,
    energy,
    asleep: false,
    wellbeing: 'well',
    sadSince: null,
    growthMinutes: 0,
    lastUpdatedAt: L,
    restedAt: null,
    sickHelpCount: 0,
    ...rest,
  };
}
const sad = (since: number) => ({ wellbeing: 'sad', sadSince: since }) as const;
const sick = { wellbeing: 'sick' } as const;
const becameSad = (minute: number, ...stats: StatName[]) => ({
  type: 'carogotchi.became_sad',
  occurredAt: at(minute),
  stats,
});
const becameSick = (minute: number) => ({
  type: 'carogotchi.became_sick',
  occurredAt: at(minute),
});

const run = (state: CareState, now: number, rules = musguin) => advance(state, now, rules, care);
const act = (
  state: CareState,
  action: CareAction,
  now = L,
  rules = musguin,
  figures: CareRules = care,
) => applyCare(state, action, { by: 'owner', now }, rules, figures);
function accepted(state: CareState, action: CareAction, now = L): CareState {
  const result = act(state, action, now);
  if (!result.ok) throw new Error(`${action} refused: ${result.reason}`);
  return result.state;
}

describe('advance', () => {
  const abandoned = stateOf(FULL);
  const asleep = stateOf([5000, 5000, 5000, 1000], { asleep: true, ...sad(L) });
  const newborn = stateOf([4320, 5760, 5760, 7200]);
  const bothB = [becameSad(1920, 'food', 'happiness'), becameSick(3360)];

  // Examples A to D of the design.
  it.each<[string, CareState, number, Values, Partial<CareState>, unknown[]]>([
    ['A', abandoned, 1440, [2880, 4320, 2880, 4320], { growthMinutes: 1440 }, []],
    ['B', abandoned, 1919, [1443, 3362, 1443, 3362], { growthMinutes: 1919 }, []],
    [
      'B',
      abandoned,
      1920,
      [1440, 3360, 1440, 3360],
      { ...sad(at(1920)), growthMinutes: 1919 },
      bothB.slice(0, 1),
    ],
    [
      'B',
      abandoned,
      2880,
      [0, 1440, 0, 1440],
      { ...sad(at(1920)), growthMinutes: 1919 },
      bothB.slice(0, 1),
    ],
    [
      'B',
      abandoned,
      3359,
      [0, 482, 0, 482],
      { ...sad(at(1920)), growthMinutes: 1919 },
      bothB.slice(0, 1),
    ],
    ['B', abandoned, 3360, [0, 480, 0, 480], { ...sick, growthMinutes: 1919 }, bothB],
    ['B', abandoned, 4320, EMPTY, { ...sick, growthMinutes: 1919 }, bothB],
    ['C', asleep, 44, [4956, 4956, 5000, 1440], { asleep: true, ...sad(L) }, []],
    ['C', asleep, 45, [4955, 4955, 5000, 1450], { asleep: true, growthMinutes: 1 }, []],
    ['C', asleep, 620, [4380, 4380, 5000, 7200], { growthMinutes: 576 }, []],
    ['C', asleep, 720, [4080, 4180, 4700, 7000], { growthMinutes: 676 }, []],
    ['D', newborn, 959, [1443, 3842, 2883, 5282], { growthMinutes: 959 }, []],
    [
      'D',
      newborn,
      960,
      [1440, 3840, 2880, 5280],
      { ...sad(at(960)), growthMinutes: 959 },
      [becameSad(960, 'food')],
    ],
    [
      'D',
      newborn,
      2400,
      [0, 960, 0, 2400],
      { ...sick, growthMinutes: 959 },
      [becameSad(960, 'food'), becameSick(2400)],
    ],
  ])('example %s, after some minutes: %#', (_name, state, minutes, values, rest, transitions) => {
    const result = run(state, at(minutes));

    expect(result.state).toEqual(stateOf(values, { lastUpdatedAt: at(minutes), ...rest }));
    expect(result.transitions).toEqual(transitions);
  });

  it('E02-REQ-03, 04: leaves the seconds over and ignores an earlier instant', () => {
    expect(run(abandoned, at(1440) + 59_999).state).toEqual(run(abandoned, at(1440)).state);
    expect(run(abandoned, L + 59_999).state).toEqual(abandoned);
    expect(run(abandoned, L - 5 * MINUTE)).toMatchObject({ state: abandoned, transitions: [] });
  });

  it('E02-REQ-14, 15: an egg only moves its instant, and says when it is ready', () => {
    const egg = stateOf(EMPTY, { stage: 'egg', warmth: 4 });
    expect(run(egg, at(9999))).toEqual({
      state: { ...egg, lastUpdatedAt: at(9999) },
      transitions: [],
      hatchReady: false,
      evolveReady: false,
    });
    expect(run({ ...egg, warmth: 5 }, L).hatchReady).toBe(true);
  });

  it('E02-REQ-15: says when a baby is ready to grow, and does not change its stage', () => {
    const almost = stateOf(FULL, { growthMinutes: 4319 });
    expect(run(almost, L).evolveReady).toBe(false);
    expect(run(almost, at(1))).toMatchObject({
      evolveReady: true,
      state: { stage: 'baby', growthMinutes: 4320 },
    });
  });

  it('E02-REQ-10: falls ill at the first whole minute when the sadness is off the grid', () => {
    const state = stateOf([1000, 7200, 7200, 7200], sad(L - 600 * MINUTE + 1));
    expect(run(state, at(5000)).transitions[0]).toEqual(becameSick(841));
  });

  it('settles in the first minute a state whose wellbeing does not match its stats', () => {
    expect(run(stateOf([1440, 7200, 7200, 7200]), at(3)).transitions).toEqual([
      becameSad(1, 'food'),
    ]);
    expect(run(stateOf(FULL, sad(L)), at(3)).state).toMatchObject({
      wellbeing: 'well',
      growthMinutes: 3,
    });
  });

  it('E02-REQ-17: gives in one go what it gives minute by minute', () => {
    const levels = [0, 1, 1439, 1440, 1441, 1450, 7199, 7200];
    let seed = 20_270_104;
    const random = (below: number) => {
      seed = (Math.imul(seed, 1_103_515_245) + 12_345) >>> 0;
      return (seed >>> 8) % below;
    };
    const level = () => (random(2) === 0 ? (levels[random(levels.length)] ?? 0) : random(7201));

    for (let round = 0; round < 60; round++) {
      const start = stateOf([level(), level(), level(), level()], {
        stage: random(2) === 0 ? 'baby' : 'adult',
        asleep: random(2) === 0,
        ...[{}, sick, sad(L - random(1440 * MINUTE))][random(3)],
      });
      let state = start;
      const transitions = [];
      for (let minute = 1; minute <= 3000; minute++) {
        const step = run(state, at(minute));
        state = step.state;
        transitions.push(...step.transitions);
        if (minute % 97 === 0) {
          const once = run(start, at(minute));
          expect(once.state).toEqual(state);
          expect(once.transitions).toEqual(transitions);
        }
      }
    }
  });

  it('E02-REQ-18: does not go through the minutes one by one', () => {
    expect(run(abandoned, at(1e11)).transitions).toEqual(bothB);
  });

  it('E02-REQ-05: supports rates of zero', () => {
    const none = { food: 0, hygiene: 0, happiness: 0, energy: 0 };
    const still = {
      ...musguin,
      stages: { ...musguin.stages, baby: { ...musguin.stages.baby, awake: none } },
    };
    expect(run(abandoned, at(1e6), still).state).toEqual(
      stateOf(FULL, { growthMinutes: 1e6, lastUpdatedAt: at(1e6) }),
    );
  });
});

describe('applyCare', () => {
  it('E02-REQ-19: heals and feeds as in example E', () => {
    const healed = act(stateOf(EMPTY, sick), 'heal', L + 30_000);
    const wellAgain = stateOf([2880, 2880, 2880, 2880]);
    expect(healed).toEqual({
      ok: true,
      state: wellAgain,
      transitions: [{ type: 'carogotchi.recovered', occurredAt: L + 30_000, by: 'owner' }],
    });
    const once = accepted(wellAgain, 'feed');
    const twice = accepted(once, 'feed');
    expect([once.food, twice.food]).toEqual([5760, 7200]);
    expect(act(twice, 'feed')).toEqual({ ok: false, reason: 'not_needed' });
  });

  it('healing does not wake it and is never dated before the last minute applied', () => {
    expect(act(stateOf(EMPTY, { ...sick, asleep: true }), 'heal', L - 1)).toMatchObject({
      state: { asleep: true },
      transitions: [{ occurredAt: L }],
    });
  });

  it('cleans, plays, sleeps and wakes', () => {
    const state = stateOf([3000, 3000, 3000, 3000]);
    expect(accepted(state, 'clean')).toEqual({ ...state, hygiene: 7200 });
    expect(accepted(state, 'play')).toEqual({ ...state, happiness: 5880, energy: 2280 });
    const asleep = accepted(state, 'sleep');
    expect(asleep).toEqual({ ...state, asleep: true });
    expect(accepted(asleep, 'wake')).toEqual(state);
  });

  it('leaves sad only when no stat is low', () => {
    const state = stateOf([1000, 1000, 5000, 5000], sad(L - 7));
    const fed = accepted(state, 'feed');
    expect(fed).toMatchObject(sad(L - 7));
    expect(accepted(fed, 'clean')).toMatchObject({ wellbeing: 'well', sadSince: null });
    expect(accepted(stateOf([3000, 5000, 5000, 5000], sick), 'feed').wellbeing).toBe('sick');
  });

  it('an action that leaves a stat low, with other figures, makes it sad', () => {
    const figures: CareRules = { ...care, low: 2000 };
    const state = stateOf([5000, 5000, 5000, 2721]);
    expect(act(state, 'play', L + 5, musguin, figures)).toMatchObject({ state: { energy: 2001 } });
    expect(act({ ...state, food: 1500 }, 'play', L + 5, musguin, figures)).toMatchObject({
      state: sad(L),
      transitions: [becameSad(0, 'food')],
    });
  });

  it('refuses each action with the first reason that applies', () => {
    const now = L;
    const answers = (state: CareState) => availableActions(state, now, musguin, care);
    const onEgg = {
      feed: 'egg',
      clean: 'egg',
      play: 'egg',
      sleep: 'egg',
      wake: 'egg',
      heal: 'egg',
    };

    expect(answers(stateOf(EMPTY, { stage: 'egg', warmth: 4 }))).toEqual({ warm: 'ok', ...onEgg });
    expect(answers(stateOf(EMPTY, { stage: 'egg' }))).toEqual({ warm: 'not_needed', ...onEgg });
    expect(answers(stateOf([5760, 5760, 5760, 2161]))).toEqual({
      warm: 'not_egg',
      feed: 'ok',
      clean: 'ok',
      play: 'ok',
      sleep: 'ok',
      wake: 'awake',
      heal: 'not_sick',
    });
    expect(answers(stateOf([5761, 5761, 5761, 5761]))).toMatchObject({
      feed: 'not_needed',
      clean: 'not_needed',
      play: 'not_needed',
      sleep: 'not_needed',
    });
    expect(answers(stateOf([5000, 5000, 5000, 2160])).play).toBe('too_tired');
    expect(answers(stateOf(EMPTY, sick))).toMatchObject({ feed: 'ok', play: 'sick', heal: 'ok' });
    expect(answers(stateOf(FULL, { ...sick, asleep: true }))).toEqual({
      warm: 'not_egg',
      feed: 'asleep',
      clean: 'asleep',
      play: 'asleep',
      sleep: 'asleep',
      wake: 'ok',
      heal: 'ok',
    });
  });

  it('warms an egg, with a wait only if its Species has one', () => {
    const egg = stateOf(EMPTY, { stage: 'egg', warmth: 1, lastWarmedAt: L });
    const slow = { ...musguin, egg: { warmthToHatch: 5, warmIntervalMinutes: 10 } };

    expect(act(egg, 'warm', L - 1)).toEqual({
      ok: true,
      state: { ...egg, warmth: 2, lastWarmedAt: L - 1 },
      transitions: [],
    });
    expect(act(egg, 'warm', at(10) - 1, slow)).toEqual({ ok: false, reason: 'cooling' });
    expect(act(egg, 'warm', at(10), slow).ok).toBe(true);
    expect(act({ ...egg, lastWarmedAt: null }, 'warm', L, slow).ok).toBe(true);
  });
});

describe('the stages', () => {
  it('hatches an egg that is ready, with the stats of its Species', () => {
    const egg = stateOf(EMPTY, { stage: 'egg', lastWarmedAt: L - 1 });
    expect(hatch(egg, L + 9, musguin, care)).toEqual({
      ok: true,
      state: stateOf([4320, 5760, 5760, 7200], { lastWarmedAt: L - 1 }),
    });
    const refused = (state: CareState) => hatch(state, L, musguin, care);
    expect(refused({ ...egg, warmth: 4 })).toEqual({ ok: false, reason: 'not_ready' });
    expect(refused(stateOf(FULL))).toEqual({ ok: false, reason: 'not_egg' });
  });

  it('evolves a baby that is ready, whatever its wellbeing', () => {
    const baby = stateOf(EMPTY, { ...sick, asleep: true, growthMinutes: 4320 });
    expect(evolve(baby, L, musguin, care)).toEqual({
      ok: true,
      state: { ...baby, stage: 'adult' },
    });
    const refused = (state: CareState) => evolve(state, L, musguin, care);
    expect(refused({ ...baby, growthMinutes: 4319 })).toEqual({ ok: false, reason: 'not_ready' });
    expect(refused({ ...baby, stage: 'adult' })).toEqual({ ok: false, reason: 'not_baby' });
  });
});

describe('rebase, meters and ids', () => {
  const delta = 864_000_000;

  it('E02-REQ-21: goes on after a retirement as in example F', () => {
    const retired = run(stateOf(FULL), L + 90_000).state;
    expect(retired).toEqual(
      stateOf([7197, 7198, 7197, 7198], { lastUpdatedAt: at(1), growthMinutes: 1 }),
    );
    expect(run(rebase(retired, delta), L + 120_000 + delta).state).toEqual(
      stateOf([7194, 7196, 7194, 7196], { lastUpdatedAt: at(2) + delta, growthMinutes: 2 }),
    );
  });

  it('E02-REQ-21: moves the start of the sadness too', () => {
    const start = stateOf([1000, 7200, 7200, 7200], sad(at(-600)));
    const back = rebase(run(start, L + 90_000).state, delta);
    expect(back).toMatchObject({ food: 997, sadSince: at(-600) + delta, lastWarmedAt: null });
    expect(run(back, at(2) + delta).state).toMatchObject({ food: 994, hygiene: 7196 });
    expect(run(back, at(839) + delta).transitions).toEqual([]);
    expect(run(back, at(840) + delta).transitions).toEqual([
      { type: 'carogotchi.became_sick', occurredAt: at(840) + delta },
    ]);
    expect(rebase({ ...start, lastWarmedAt: L }, delta).lastWarmedAt).toBe(L + delta);
  });

  it('E02-REQ-01: rounds every meter up', () => {
    expect(metersOf(stateOf([0, 1, 1440, 1441]), care)).toEqual({
      food: 0,
      hygiene: 1,
      happiness: 1,
      energy: 2,
    });
    expect(metersOf(stateOf([5760, 5761, 7200, 0]), care)).toMatchObject({
      food: 4,
      hygiene: 5,
      happiness: 5,
    });
  });

  it('E02-REQ-16: builds the id from the type, the Carogotchi and the instant', () => {
    expect(transitionId('c1', { type: 'carogotchi.became_sick', occurredAt: L })).toBe(
      `carogotchi.became_sick:c1:${L}`,
    );
  });
});

describe('a care with an item', () => {
  const food = (points: number, happiness?: number): ItemUse => ({
    kind: 'food',
    effect: { food: points, ...(happiness !== undefined && { happiness }) },
  });
  const toy = (happiness: number, energyCost: number): ItemUse => ({
    kind: 'toy',
    effect: { happiness, energyCost },
  });
  const medicine = (healFloor: number): ItemUse => ({ kind: 'medicine', effect: { healFloor } });
  const use = (state: CareState, action: CareAction, item?: ItemUse) =>
    applyCare(state, action, { by: 'owner', now: L, item }, musguin, care);

  // «Ejemplos numéricos» of the design, those that are accepted.
  it.each<[string, CareState, CareAction, ItemUse, Values]>([
    [
      '1',
      stateOf([1000, 5000, 6000, 5000], sad(L)),
      'feed',
      food(2880, 1440),
      [3880, 5000, 7200, 5000],
    ],
    ['2', stateOf(EMPTY, sick), 'heal', medicine(5760), [5760, 5760, 5760, 5760]],
    ['5', stateOf([5000, 5000, 3000, 2161]), 'play', toy(2880, 0), [5000, 5000, 5880, 2161]],
    ['6', stateOf([5760, 5000, 5000, 5000]), 'feed', food(4320), [7200, 5000, 5000, 5000]],
    [
      '8',
      stateOf([5000, 5000, 100, 7200], sad(L)),
      'play',
      toy(7200, 720),
      [5000, 5000, 7200, 6480],
    ],
    ['9', stateOf([0, 5000, 0, 0], sick), 'heal', medicine(4320), [4320, 5000, 4320, 4320]],
  ])('example %s takes the place of the basic effect', (_name, before, action, item, values) => {
    const copy = structuredClone(before);
    expect(use(before, action, item)).toEqual({
      ok: true,
      state: { ...before, ...stateOf(values) },
      transitions:
        action === 'heal' ? [{ type: 'carogotchi.recovered', occurredAt: L, by: 'owner' }] : [],
    });
    expect(before).toEqual(copy);
  });

  it('is accepted exactly when the basic care is', () => {
    const tired = stateOf([5000, 5000, 3000, 2160]);
    const states = [
      newEgg(L, musguin),
      tired,
      stateOf([5761, 5000, 1000, 5000], sad(L)),
      stateOf([5000, 5000, 3000, 5000], { asleep: true }),
      stateOf([3000, 5000, 3000, 5000], sick),
      stateOf([3000, 5000, 3000, 5000], { ...sick, asleep: true }),
    ];
    const uses = [
      ['feed', food(2880, 1440)],
      ['play', toy(2880, 0)],
      ['heal', medicine(7200)],
    ] as const;
    for (const state of states) {
      for (const [action, item] of uses) {
        const { [action]: basic } = availableActions(state, L, musguin, care);
        const result = use(state, action, item);
        expect(result.ok ? 'ok' : result.reason).toBe(basic);
      }
    }
    expect(use(tired, 'play', toy(2880, 0))).toEqual({ ok: false, reason: 'too_tired' });
  });

  it('that is not for that action is said before any other reason', () => {
    const fits = { food: 'feed', toy: 'play', medicine: 'heal' } as const;
    const actions = ['warm', 'feed', 'clean', 'play', 'sleep', 'wake', 'heal'] as const;
    for (const item of [food(2880), toy(2880, 720), medicine(2880)]) {
      for (const action of actions.filter((one) => one !== fits[item.kind])) {
        expect(use(newEgg(L, musguin), action, item)).toEqual({ ok: false, reason: 'wrong_item' });
      }
    }
  });
});

describe('resting', () => {
  const DAY = 1440;
  const adult = (values: Values, over: Partial<CareState> = {}) =>
    stateOf(values, { stage: 'adult', ...over });
  const start = adult([5000, 5000, 5000, 5000]);
  const goRest = (state: CareState, now: number) => {
    const result = rest(state, now, musguin, care);
    if (!result.ok) throw new Error(result.reason);
    return result;
  };
  const goHome = (state: CareState, now: number) => {
    const result = comeHome(state, now);
    if (!result.ok) throw new Error(result.reason);
    return result.state;
  };

  it('examples A1 to A3: rests as it is then, and goes on from there', () => {
    const { state: resting, transitions } = goRest(start, at(600));
    expect(resting).toEqual(
      adult([3800, 3800, 3800, 3800], { lastUpdatedAt: at(600), restedAt: at(600) }),
    );
    expect(transitions).toEqual([]);
    const back = goHome(resting, at(15_000));
    expect(back).toEqual(adult([3800, 3800, 3800, 3800], { lastUpdatedAt: at(15_000) }));
    expect(run(back, at(15_060)).state).toMatchObject({ food: 3680, energy: 3680 });
  });

  it('examples B1 to B4 and C: retirements in between neither add time nor take it', () => {
    const restedAt = at(600) + 30_000;
    const { state: resting } = goRest(start, restedAt);
    expect(resting).toMatchObject({ lastUpdatedAt: at(600), restedAt });
    const back = restedAt + 10 * DAY * MINUTE;

    const once = rebase(resting, 3 * DAY * MINUTE);
    expect(once).toEqual({
      ...resting,
      lastUpdatedAt: at(4920),
      restedAt: restedAt + 3 * DAY * MINUTE,
    });
    expect(goHome(once, back)).toEqual(goHome(resting, back));
    expect(goHome(once, back).lastUpdatedAt).toBe(at(15_000));
    expect(run(goHome(once, back), back + 60 * MINUTE).state.food).toBe(3680);

    const twice = rebase(once, 5 * DAY * MINUTE);
    const later = restedAt + 20 * DAY * MINUTE;
    expect(goHome(twice, later)).toEqual(goHome(resting, later));
  });

  it('example D: the time to fall ill stops too', () => {
    const { state: resting } = goRest(adult([1000, 7200, 7200, 7200], sad(at(-600))), L + 90_000);
    expect(resting).toMatchObject({ food: 998, hygiene: 7198, lastUpdatedAt: at(1) });
    const delta = 10 * DAY * MINUTE;
    const back = goHome(resting, L + 90_000 + delta);
    expect(back).toMatchObject({ lastUpdatedAt: at(1) + delta, sadSince: at(-600) + delta });
    expect(run(back, at(2) + delta).state).toMatchObject({ food: 996, hygiene: 7196 });
    expect(run(back, at(839) + delta).transitions).toEqual([]);
    expect(run(back, at(840) + delta).transitions).toEqual([
      { type: 'carogotchi.became_sick', occurredAt: at(840) + delta },
    ]);
  });

  it('never goes past the instant in which it went to rest', () => {
    const { state: resting } = goRest(start, L + 30_000);
    expect(run(resting, at(1e9))).toMatchObject({ state: resting, transitions: [] });
    // Also one whose state was saved before: up to that instant and no further.
    const behind = { ...start, restedAt: at(600) };
    expect(run(behind, at(1e9)).state).toEqual(goRest(start, at(600)).state);
    expect(run(behind, at(10)).state.food).toBe(4980);
  });

  it('rests sick, sad or asleep and comes back the same, with what time had left', () => {
    for (const over of [{ ...sick }, { ...sad(at(-5)) }, { ...sick, asleep: true }]) {
      const before = adult([1000, 1000, 1000, 1000], over);
      const { state: resting } = goRest(before, L);
      expect(resting).toEqual({ ...before, restedAt: L });
      expect(goHome(resting, L)).toEqual(before);
    }
    expect(goRest(adult([1442, 7200, 7200, 7200]), at(5)).transitions).toEqual([
      becameSad(1, 'food'),
    ]);
  });

  it('only for an adult, and then only for one at home', () => {
    const refused = (state: CareState) => rest(state, L, musguin, care);
    expect(refused(newEgg(L, musguin))).toEqual({ ok: false, reason: 'not_adult' });
    // No rule leaves a baby like this one: it shows which reason goes first.
    expect(refused(stateOf(FULL, { restedAt: L }))).toEqual({ ok: false, reason: 'not_adult' });
    expect(refused({ ...start, restedAt: L })).toEqual({ ok: false, reason: 'resting' });
    expect(comeHome(start, L)).toEqual({ ok: false, reason: 'not_resting' });
  });

  it('moves nothing when the clock went back', () => {
    const { state: resting } = goRest(start, at(600));
    expect(goHome(resting, at(1))).toEqual({ ...resting, restedAt: null });
  });

  it('is the first reason of everything, except of an item that does not fit', () => {
    const states = [
      newEgg(L, musguin),
      stateOf(FULL, { growthMinutes: 9999 }),
      adult(EMPTY, { ...sick, asleep: true }),
    ].map((state) => ({ ...state, restedAt: L }));
    for (const state of states) {
      expect(new Set(Object.values(availableActions(state, L, musguin, care)))).toEqual(
        new Set(['resting']),
      );
      expect(act(state, 'heal')).toEqual({ ok: false, reason: 'resting' });
      expect(hatch(state, L, musguin, care)).toEqual({ ok: false, reason: 'resting' });
      expect(evolve(state, L, musguin, care)).toEqual({ ok: false, reason: 'resting' });
      const item: ItemUse = { kind: 'medicine', effect: { healFloor: 1 } };
      const use = (action: CareAction) =>
        applyCare(state, action, { by: 'owner', now: L, item }, musguin, care);
      expect(use('heal')).toEqual({ ok: false, reason: 'resting' });
      expect(use('feed')).toEqual({ ok: false, reason: 'wrong_item' });
    }
  });

  it('does not change the state that it receives', () => {
    const before = structuredClone(start);
    const { state: resting } = goRest(start, at(600));
    expect(start).toEqual(before);
    const copy = structuredClone(resting);
    goHome(resting, at(900));
    expect(resting).toEqual(copy);
  });
});

describe('newEgg', () => {
  it('starts cold, well and awake, with the stats that its Species hatches with', () => {
    expect(newEgg(L, musguin)).toEqual({
      stage: 'egg',
      warmth: 0,
      lastWarmedAt: null,
      food: 4320,
      hygiene: 5760,
      happiness: 5760,
      energy: 7200,
      asleep: false,
      wellbeing: 'well',
      sadSince: null,
      growthMinutes: 0,
      lastUpdatedAt: L,
      restedAt: null,
      sickHelpCount: 0,
    });
  });

  it('takes the figures of whichever Species it is given', () => {
    const other = {
      ...musguin,
      hatch: { food: 1500, hygiene: 1600, happiness: 1700, energy: 1800 },
    };
    expect(newEgg(L, other)).toMatchObject(other.hatch);
  });

  it('is warmed as many times as its Species asks and then hatches with the stats it had', () => {
    let state = newEgg(L, musguin);
    expect(availableActions(state, L, musguin, care)).toEqual({
      warm: 'ok',
      feed: 'egg',
      clean: 'egg',
      play: 'egg',
      sleep: 'egg',
      wake: 'egg',
      heal: 'egg',
    });
    for (let touch = 1; touch <= musguin.egg.warmthToHatch; touch += 1) {
      expect(hatch(state, L, musguin, care)).toEqual({ ok: false, reason: 'not_ready' });
      const warmed = applyCare(state, 'warm', { by: 'owner', now: L }, musguin, care);
      if (!warmed.ok) throw new Error(warmed.reason);
      state = warmed.state;
    }
    expect(advance(state, L, musguin, care).hatchReady).toBe(true);
    const born = hatch(state, L, musguin, care);
    expect(born).toMatchObject({ ok: true, state: { stage: 'baby', ...musguin.hatch } });
  });
});

describe('availableHelps', () => {
  const helps = (state: CareState) => {
    const { feed, clean, cheer } = availableHelps(state, L, musguin, care);
    return [feed, clean, cheer];
  };
  const same = (answer: string) => [answer, answer, answer];
  const rested = { stage: 'adult', restedAt: L } as const;

  it.each([
    ['well and full', stateOf(FULL), same('not_needed')],
    ['sad', stateOf([7000, 1000, 5000, 5000], sad(L)), ['not_needed', 'ok', 'ok']],
    ['sick and full', stateOf(FULL, sick), same('ok')],
    ['sick and empty', stateOf(EMPTY, sick), same('ok')],
    ['sick and asleep', stateOf(FULL, { ...sick, asleep: true }), same('asleep')],
    ['asleep and hungry', stateOf(EMPTY, { ...sad(L), asleep: true }), same('asleep')],
    // The cap (R127), one stat at a time.
    ['with clean at the cap', stateOf([5759, 5760, 0, 0], sad(L)), ['ok', 'not_needed', 'ok']],
    ['with feed at the cap', stateOf([5760, 5759, 0, 0], sad(L)), ['not_needed', 'ok', 'ok']],
    ['with cheer at the cap', stateOf([5759, 5759, 5760, 0], sad(L)), ['ok', 'ok', 'not_needed']],
    ['an egg', newEgg(L, musguin), same('egg')],
    ['an egg, before its sleep', { ...newEgg(L, musguin), asleep: true }, same('egg')],
    ['one that rests, sick', stateOf(EMPTY, { ...sick, ...rested }), same('resting')],
    ['one that rests, asleep', stateOf(FULL, { asleep: true, ...rested }), same('resting')],
  ])('E06-REQ-08: %s', (_name, state, expected) => {
    expect(helps(state)).toEqual(expected);
  });
});

describe('a help', () => {
  const try_ = (state: CareState, help: HelpKind, now = L, figures: CareRules = care) =>
    applyCare(state, help, { by: 'relative', now, help }, musguin, figures);
  function helped(state: CareState, help: HelpKind, now = L) {
    const result = try_(state, help, now);
    if (!result.ok) throw new Error(`${help} refused: ${result.reason}`);
    return result;
  }
  const recovered = (occurredAt: number) => ({
    type: 'carogotchi.recovered',
    occurredAt,
    by: 'help',
  });
  const ill = (values: Values, sickHelpCount = 0, more: Partial<CareState> = {}) =>
    stateOf(values, { ...sick, sickHelpCount, ...more });

  it('example A: the third to one that is sick heals it', () => {
    const one = helped(ill(EMPTY), 'feed');
    expect(one).toEqual({ ok: true, state: ill([2880, 0, 0, 0], 1), transitions: [] });
    const two = helped(one.state, 'clean');
    expect(two).toEqual({ ok: true, state: ill([2880, 4320, 0, 0], 2), transitions: [] });
    expect(helped(two.state, 'cheer', L + 7)).toEqual({
      ok: true,
      state: stateOf([2880, 4320, 2880, 2880]),
      transitions: [recovered(L + 7)],
    });
  });

  it.each<[string, CareState, HelpKind, CareState]>([
    ['1', ill([7000, 5000, 5000, 5000]), 'feed', ill([7000, 5000, 5000, 5000], 1)],
    ['3', stateOf([1000, 5000, 6000, 5000], sad(L)), 'feed', stateOf([3880, 5000, 6000, 5000])],
    ['4', ill([100, 100, 100, 500]), 'cheer', ill([100, 100, 2980, 500], 1)],
  ])('example B%s', (_name, before, help, state) => {
    const copy = structuredClone(before);
    expect(try_(before, help)).toEqual({ ok: true, state, transitions: [] });
    expect(before).toEqual(copy);
  });

  it('example C: counts on different days, and heals up to the floor what time has taken', () => {
    const first = helped(ill(EMPTY), 'feed').state;
    const nextDay = run(first, at(1440)).state;
    expect(nextDay).toEqual(ill(EMPTY, 1, { lastUpdatedAt: at(1440) }));
    const second = helped(nextDay, 'clean', at(1440)).state;
    const lastDay = run(second, at(2880)).state;
    expect(lastDay).toEqual(ill([0, 1440, 0, 0], 2, { lastUpdatedAt: at(2880) }));
    expect(helped(lastDay, 'cheer', at(2880))).toEqual({
      ok: true,
      state: stateOf([2880, 2880, 2880, 2880], { lastUpdatedAt: at(2880) }),
      transitions: [recovered(at(2880))],
    });
  });

  it('example D: its owner heals it, with an item or without it, and the count starts again', () => {
    const before = ill(EMPTY, 2);
    const healed = accepted(before, 'heal');
    expect(healed).toEqual(stateOf([2880, 2880, 2880, 2880]));
    const item: ItemUse = { kind: 'medicine', effect: { healFloor: 4320 } };
    expect(applyCare(before, 'heal', { by: 'owner', now: L, item }, musguin, care)).toMatchObject({
      state: stateOf([4320, 4320, 4320, 4320]),
    });
    expect(accepted(before, 'feed').sickHelpCount).toBe(2);

    const { state: again, transitions } = run(healed, at(1920));
    expect(transitions).toMatchObject([becameSad(480, 'food', 'happiness'), becameSick(1920)]);
    expect(helped(again, 'feed', at(1920)).state).toEqual(
      ill([2880, 0, 0, 0], 1, { lastUpdatedAt: at(1920), growthMinutes: 479 }),
    );
  });

  it('example E: the one after the third is a normal help', () => {
    const won = helped(ill(EMPTY, 2), 'feed').state;
    expect(won).toEqual(stateOf([2880, 2880, 2880, 2880]));
    expect(helped(won, 'feed')).toEqual({
      ok: true,
      state: stateOf([5760, 2880, 2880, 2880]),
      transitions: [],
    });
  });

  it('example H: one minute before it falls sick it does not count', () => {
    const almost = helped(run(stateOf(FULL), at(3359)).state, 'clean', at(3359)).state;
    expect(almost).toMatchObject({ hygiene: 4802, ...sad(at(1920)), sickHelpCount: 0 });
    expect(run(almost, at(3360)).state).toMatchObject({ hygiene: 4800, ...sick, sickHelpCount: 0 });
    expect(helped(run(stateOf(FULL), at(3360)).state, 'feed', at(3360)).state).toMatchObject({
      food: 2880,
      hygiene: 480,
      ...sick,
      sickHelpCount: 1,
    });
  });

  it('E06-REQ-35: one that is still low stays sad since when it was', () => {
    expect(helped(stateOf([1000, 1000, 5000, 5000], sad(L - 9)), 'clean')).toEqual({
      ok: true,
      state: stateOf([1000, 5320, 5000, 5000], sad(L - 9)),
      transitions: [],
    });
  });

  it('leaves what is over the floor, and is never dated before the last minute applied', () => {
    expect(helped(ill([7000, 2879, 2881, 0], 2), 'feed', L - 5)).toEqual({
      ok: true,
      state: stateOf([7000, 2880, 2881, 2880]),
      transitions: [recovered(L)],
    });
  });

  it('heals with as many as the content says', () => {
    const once: CareRules = { ...care, help: { ...care.help, sickHelpsToRecover: 1 } };
    expect(try_(ill(EMPTY), 'cheer', L, once)).toMatchObject({ state: { wellbeing: 'well' } });
  });

  it('E06-REQ-28 to 30: is refused exactly when `availableHelps` says it, with its reason', () => {
    const states = [
      stateOf(FULL),
      stateOf([5759, 5760, 0, 0], sad(L)),
      stateOf([5760, 5759, 5761, 0], sad(L)),
      stateOf([5000, 5000, 5000, 5000], { asleep: true }),
      ill(FULL, 1),
      ill(FULL, 1, { asleep: true }),
      newEgg(L, musguin),
      ill(EMPTY, 2, { stage: 'adult', restedAt: L }),
    ];
    for (const state of states) {
      for (const [help, answer] of Object.entries(availableHelps(state, L, musguin, care))) {
        const result = try_(state, help as HelpKind);
        expect(result.ok ? 'ok' : result.reason).toBe(answer);
      }
    }
  });

  it('R1: an action that is not its help is a fault of the program', () => {
    expect(() =>
      applyCare(ill(EMPTY), 'clean', { by: 'relative', now: L, help: 'feed' }, musguin, care),
    ).toThrow('The help is not that of the action');
  });

  it('D-E06-21: the count survives resting, coming home and a retirement', () => {
    const before = ill(EMPTY, 2, { stage: 'adult' });
    const resting = rest(before, at(5), musguin, care);
    if (!resting.ok) throw new Error(resting.reason);
    expect(resting.state.sickHelpCount).toBe(2);
    expect(comeHome(resting.state, at(9))).toMatchObject({ state: { sickHelpCount: 2 } });
    expect(rebase(before, 99).sickHelpCount).toBe(2);
  });
});

describe('a gift', () => {
  const food = (points: number, happiness?: number): ItemUse => ({
    kind: 'food',
    effect: { food: points, ...(happiness !== undefined && { happiness }) },
  });
  const medicine = (healFloor: number): ItemUse => ({ kind: 'medicine', effect: { healFloor } });
  const toy: ItemUse = { kind: 'toy', effect: { happiness: 2880, energyCost: 0 } };
  const baya = food(4320);
  const tirita = medicine(4320);
  const ACTION = { food: 'feed', medicine: 'heal', toy: 'feed' } as const;
  const give = (state: CareState, item: ItemUse, now = L) =>
    applyCare(state, ACTION[item.kind], { by: 'relative', now, item }, musguin, care);
  const ill = (values: Values, sickHelpCount = 0, more: Partial<CareState> = {}) =>
    stateOf(values, { ...sick, sickHelpCount, ...more });
  const recovered = (occurredAt = L) => ({ type: 'carogotchi.recovered', occurredAt, by: 'gift' });
  const asleep = { asleep: true } as const;

  it.each<[string, CareState, ItemUse, CareState, boolean]>([
    ['1', ill([0, 5000, 0, 0], 2), tirita, stateOf([4320, 5000, 4320, 4320]), true],
    ['2', ill(EMPTY, 0, asleep), tirita, stateOf([4320, 4320, 4320, 4320], asleep), true],
    ['4', ill(EMPTY, 1), baya, ill([4320, 0, 0, 0], 1), false],
    ['5', ill([5759, 0, 6000, 0], 2), food(2880, 1440), ill([5760, 0, 6000, 0], 2), false],
  ])('example F%s', (_name, before, item, state, heals) => {
    const copy = structuredClone(before);
    expect(give(before, item)).toEqual({
      ok: true,
      state,
      transitions: heals ? [recovered()] : [],
    });
    expect(before).toEqual(copy);
  });

  it.each<[string, CareState, ItemUse, string]>([
    ['3', ill(EMPTY, 0, asleep), baya, 'asleep'],
    ['6', stateOf([7000, 1000, 5000, 5000], sad(L)), baya, 'not_needed'],
    ['7', stateOf(FULL), tirita, 'not_sick'],
    ['8, food', newEgg(L, musguin), baya, 'egg'],
    ['8, medicine', newEgg(L, musguin), tirita, 'egg'],
    ['9', ill([7000, 0, 0, 0]), baya, 'not_needed'],
    ['R66, asleep and full', stateOf(FULL, asleep), baya, 'asleep'],
    ['R66, an egg asleep', { ...newEgg(L, musguin), ...asleep }, baya, 'egg'],
    ['R66, resting', stateOf(FULL, { ...asleep, stage: 'adult', restedAt: L }), baya, 'resting'],
    ['R68, resting', stateOf(FULL, { stage: 'adult', restedAt: L }), tirita, 'resting'],
    ['R127, at the cap', ill([5760, 0, 0, 0]), baya, 'not_needed'],
  ])('is refused: example F%s', (_name, state, item, reason) => {
    expect(give(state, item)).toEqual({ ok: false, reason });
  });

  it('R67: food settles the wellbeing of one that is not sick', () => {
    expect(give(stateOf([1000, 5000, 5000, 5000], sad(L - 9)), baya)).toEqual({
      ok: true,
      state: stateOf([5320, 5000, 5000, 5000]),
      transitions: [],
    });
    expect(give(stateOf([1000, 1000, 5000, 5000], sad(L - 9)), baya)).toMatchObject({
      state: { food: 5320, ...sad(L - 9) },
    });
  });

  it('R68: the recovery is never dated before the last minute applied', () => {
    expect(give(ill(EMPTY), tirita, L - 5)).toMatchObject({ transitions: [recovered(L)] });
    expect(give(ill(EMPTY), tirita, L + 5)).toMatchObject({ transitions: [recovered(L + 5)] });
  });

  it('R65: an item that does not go with its action is said before any other reason', () => {
    const egg = newEgg(L, musguin);
    for (const [action, item] of [
      ['feed', tirita],
      ['heal', baya],
      ['feed', toy],
      ['heal', toy],
    ] as const) {
      expect(applyCare(egg, action, { by: 'relative', now: L, item }, musguin, care)).toEqual({
        ok: false,
        reason: 'wrong_item',
      });
    }
    // Nor does a toy with its own action, which no relative has.
    const play = 'play' as 'feed';
    expect(applyCare(stateOf(EMPTY), play, { by: 'relative', now: L, item: toy }, musguin, care))
      // It would be accepted of its owner.
      .toEqual({ ok: false, reason: 'wrong_item' });
  });

  it('R69: does what it does for its owner, and only `by` changes, below the cap', () => {
    const states = [
      stateOf(FULL),
      stateOf([1440, 5000, 1000, 5000], sad(L)),
      stateOf([3000, 5000, 3000, 5000], asleep),
      ill([5761, 0, 0, 0], 1),
      ill([100, 6000, 4320, 0], 2),
      ill(EMPTY, 2, asleep),
      newEgg(L, musguin),
    ];
    for (const state of states) {
      for (const item of [baya, food(2880, 1440), tirita, medicine(7200)]) {
        const own = applyCare(
          state,
          ACTION[item.kind],
          { by: 'owner', now: L, item },
          musguin,
          care,
        );
        expect(give(state, item)).toEqual(
          own.ok
            ? { ...own, transitions: own.transitions.map((one) => ({ ...one, by: 'gift' })) }
            : own,
        );
      }
    }
  });

  it('R127: food stops at the cap in both stats, and never lowers one that is over it', () => {
    expect(give(stateOf([3000, 5000, 5000, 5000]), food(7200, 1440))).toMatchObject({
      state: { food: 5760, happiness: 5760 },
    });
    expect(give(stateOf([3000, 5000, 6500, 5000]), food(7200, 1440))).toMatchObject({
      state: { food: 5760, happiness: 6500 },
    });
  });
});
