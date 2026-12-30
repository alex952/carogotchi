import { describe, expect, it } from 'vitest';
import {
  applyCare,
  availableActions,
  type CareAction,
  type CareRefusal,
  type CareResult,
  type CareState,
  evolve,
  hatch,
  metersOf,
  type SpeciesRules,
} from '../src/care';
import {
  adult,
  at,
  baby,
  care,
  deepFreeze,
  egg,
  L,
  MINUTE,
  musguin,
  stats,
  statsOf,
} from './support/fixtures';
import { ACTIONS, referenceAnswer } from './support/reference';

const apply = (
  state: CareState,
  action: CareAction,
  now = L,
  species: SpeciesRules = musguin,
): CareResult => applyCare(deepFreeze(state), action, { by: 'owner', now }, species, care);

/** The state after an accepted action. */
function accepted(
  state: CareState,
  action: CareAction,
  now = L,
  species: SpeciesRules = musguin,
): CareState {
  const result = apply(state, action, now, species);
  if (!result.ok) throw new Error(`${action} refused: ${result.reason}`);
  return result.state;
}

const refused = (reason: CareRefusal) => ({ ok: false, reason });

describe('E: healing and feeding (E02-REQ-19)', () => {
  const lost = baby({ ...stats(0, 0, 0, 0), wellbeing: 'sick', growthMinutes: 1919 });

  it('heal from 0 in all four and sick leaves it well with 2880, with one recovered', () => {
    const result = apply(lost, 'heal');
    expect(result).toEqual({
      ok: true,
      state: { ...lost, ...stats(2880, 2880, 2880, 2880), wellbeing: 'well' },
      transitions: [{ type: 'carogotchi.recovered', occurredAt: L, by: 'owner' }],
    });
  });

  it('then feed gives 5760, then 7200, then not_needed', () => {
    const healed = accepted(lost, 'heal');
    const once = accepted(healed, 'feed');
    expect(once.food).toBe(5760);
    const twice = accepted(once, 'feed');
    expect(twice.food).toBe(7200);
    expect(apply(twice, 'feed')).toEqual(refused('not_needed'));
  });

  it('E02-REQ-19: heal raises only the stats below 2880 and does not wake it', () => {
    const start = baby({ ...stats(100, 7000, 2879, 2881), wellbeing: 'sick', asleep: true });
    const state = accepted(start, 'heal');
    expect(statsOf(state)).toEqual(stats(2880, 7000, 2880, 2881));
    expect(state).toMatchObject({ asleep: true, wellbeing: 'well', sadSince: null });
  });

  it('E02-REQ-07: heal never leaves a stat over the scale, whatever its figure', () => {
    const rules = { ...care, actions: { ...care.actions, heal: { floor: 9000 } } };
    expect(applyCare(lost, 'heal', { by: 'owner', now: L }, musguin, rules)).toMatchObject({
      ok: true,
      state: stats(7200, 7200, 7200, 7200),
    });
  });

  it.each([
    ['now after lastUpdatedAt', at(0, 30_000), at(0, 30_000)],
    ['now before lastUpdatedAt', at(-10), L],
  ])('recovered occurs at the later instant, %s', (_name, now, occurredAt) => {
    const result = apply(lost, 'heal', now);
    expect(result).toMatchObject({ ok: true });
    if (result.ok) {
      expect(result.transitions).toEqual([
        { type: 'carogotchi.recovered', occurredAt, by: 'owner' },
      ]);
      expect(result.state.lastUpdatedAt).toBe(L);
    }
  });
});

describe('the limits of each action', () => {
  const hungry = (changes: Partial<CareState>): CareState =>
    baby({ ...stats(3000, 3000, 3000, 3000), ...changes });

  it.each([
    ['feed', 'food'],
    ['clean', 'hygiene'],
    ['play', 'happiness'],
    ['sleep', 'energy'],
  ] as const)('E02-REQ-01: %s is accepted at 5760 and not needed at 5761', (action, stat) => {
    expect(apply(hungry({ [stat]: 5760 }), action)).toMatchObject({ ok: true });
    expect(apply(hungry({ [stat]: 5761 }), action)).toEqual(refused('not_needed'));
    expect(apply(hungry({ [stat]: 7200 }), action)).toEqual(refused('not_needed'));
  });

  it.each([
    ['feed', 'food', 1500, 4380],
    ['feed', 'food', 5760, 7200],
    ['clean', 'hygiene', 1500, 5820],
    ['clean', 'hygiene', 5760, 7200],
    ['play', 'happiness', 1500, 4380],
    ['play', 'happiness', 5760, 7200],
  ] as const)('E02-REQ-07: %s takes %s from %i to %i', (action, stat, from, to) => {
    const start = hungry({ [stat]: from });
    const result = apply(start, action);
    const energy = action === 'play' ? 2280 : start.energy;
    expect(result).toEqual({
      ok: true,
      state: { ...start, energy, [stat]: to },
      transitions: [],
    });
  });

  it('E02-REQ-02: play needs energy of 2161 or more, so it never leaves it low', () => {
    expect(apply(hungry({ energy: 2160 }), 'play')).toEqual(refused('too_tired'));
    expect(apply(hungry({ energy: 0 }), 'play')).toEqual(refused('too_tired'));
    expect(accepted(hungry({ energy: 2161 }), 'play')).toMatchObject({
      energy: 1441,
      wellbeing: 'well',
    });
  });

  it('sleep only puts it to sleep and wake only wakes it', () => {
    const start = hungry({});
    expect(apply(start, 'sleep')).toEqual({
      ok: true,
      state: { ...start, asleep: true },
      transitions: [],
    });
    const sleeping = hungry({ asleep: true });
    expect(apply(sleeping, 'wake')).toEqual({
      ok: true,
      state: { ...sleeping, asleep: false },
      transitions: [],
    });
  });

  it('applyCare does not advance: a later now applies no decay', () => {
    const start = hungry({});
    expect(accepted(start, 'feed', at(10_000))).toMatchObject({
      food: 5880,
      hygiene: 3000,
      lastUpdatedAt: L,
    });
  });

  it.each(['baby', 'adult'] as const)('E02-REQ-19: a %s can be cared for', (stage) => {
    expect(accepted(hungry({ stage }), 'feed').food).toBe(5880);
  });
});

describe('wellbeing after an action', () => {
  const sadOne = (changes: Partial<CareState>): CareState =>
    baby({
      ...stats(1000, 3000, 3000, 3000),
      wellbeing: 'sad',
      sadSince: at(-100),
      ...changes,
    });

  it('E02-REQ-11: the care that leaves no stat low makes it well, with no transition', () => {
    const result = apply(sadOne({}), 'feed');
    expect(result).toMatchObject({
      ok: true,
      state: { food: 3880, wellbeing: 'well', sadSince: null },
      transitions: [],
    });
  });

  it('E02-REQ-09: with a stat still low it stays sad since the same instant', () => {
    const result = apply(sadOne({ hygiene: 100 }), 'feed');
    expect(result).toMatchObject({
      ok: true,
      state: { wellbeing: 'sad', sadSince: at(-100) },
      transitions: [],
    });
  });

  it.each(['feed', 'clean', 'sleep'] as const)(
    'E02-REQ-12: %s is accepted when sick and it stays sick',
    (action) => {
      const start = baby({ ...stats(3000, 3000, 3000, 3000), wellbeing: 'sick' });
      expect(apply(start, action)).toMatchObject({
        ok: true,
        state: { wellbeing: 'sick', sadSince: null },
        transitions: [],
      });
    },
  );

  it('E02-REQ-12: wake is accepted when sick and it stays sick', () => {
    expect(accepted(baby({ wellbeing: 'sick', asleep: true }), 'wake')).toMatchObject({
      asleep: false,
      wellbeing: 'sick',
    });
  });

  it('E02-REQ-09: an action that leaves it sad does so since lastUpdatedAt', () => {
    // A `well` state with a low stat is one no rule leaves: the action works wellbeing out.
    const start = baby({ ...stats(100, 3000, 3000, 3000) });
    expect(apply(start, 'clean', at(0, 5))).toMatchObject({
      ok: true,
      state: { wellbeing: 'sad', sadSince: L },
      transitions: [{ type: 'carogotchi.became_sad', occurredAt: L, stats: ['food'] }],
    });
  });
});

describe('refusals and their order', () => {
  const sleeping = baby({ asleep: true });
  const sickFull = baby({ wellbeing: 'sick' });

  it.each<[string, CareState, CareAction, CareRefusal]>([
    ['warm a baby', baby({ warmth: 0 }), 'warm', 'not_egg'],
    ['warm an adult', adult(), 'warm', 'not_egg'],
    ['warm a full egg', egg({ warmth: 5 }), 'warm', 'not_needed'],
    ['feed an egg', egg(), 'feed', 'egg'],
    ['clean an egg', egg(), 'clean', 'egg'],
    ['play with an egg', egg(), 'play', 'egg'],
    ['put an egg to sleep', egg(), 'sleep', 'egg'],
    ['wake an egg', egg(), 'wake', 'egg'],
    ['heal an egg', egg(), 'heal', 'egg'],
    ['feed asleep, even if full', sleeping, 'feed', 'asleep'],
    ['clean asleep', sleeping, 'clean', 'asleep'],
    ['play asleep and sick', baby({ asleep: true, wellbeing: 'sick' }), 'play', 'asleep'],
    ['sleep when asleep', sleeping, 'sleep', 'asleep'],
    ['wake when awake', baby(), 'wake', 'awake'],
    ['heal when well', baby(), 'heal', 'not_sick'],
    ['heal when sad', baby({ wellbeing: 'sad', sadSince: L, food: 0 }), 'heal', 'not_sick'],
    ['heal asleep and well', sleeping, 'heal', 'not_sick'],
    ['play sick, even if happy', sickFull, 'play', 'sick'],
    ['play happy and tired', baby({ energy: 0 }), 'play', 'not_needed'],
    ['feed one that rests, even if hungry', adult({ food: 0, restedAt: L }), 'feed', 'resting'],
    ['warm an adult that rests', adult({ restedAt: L }), 'warm', 'resting'],
    ['wake one that rests asleep', adult({ asleep: true, restedAt: L }), 'wake', 'resting'],
    ['heal one that rests sick', adult({ wellbeing: 'sick', restedAt: L }), 'heal', 'resting'],
  ])('%s is refused', (_name, state, action, reason) => {
    expect(apply(state, action)).toEqual(refused(reason));
    expect(availableActions(state, L, musguin, care)[action]).toBe(reason);
  });

  it('availableActions answers all seven', () => {
    const state = baby({ ...stats(3000, 7000, 3000, 2000) });
    expect(availableActions(deepFreeze(state), L, musguin, care)).toEqual({
      warm: 'not_egg',
      feed: 'ok',
      clean: 'not_needed',
      play: 'too_tired',
      sleep: 'ok',
      wake: 'awake',
      heal: 'not_sick',
    });
    expect(availableActions(egg(), L, musguin, care)).toEqual({
      warm: 'ok',
      feed: 'egg',
      clean: 'egg',
      play: 'egg',
      sleep: 'egg',
      wake: 'egg',
      heal: 'egg',
    });
    for (const action of ACTIONS) {
      expect(availableActions(state, L, musguin, care)[action]).toBe(
        referenceAnswer(state, action, L, musguin, care),
      );
    }
  });
});

describe('warm (E02-REQ-15)', () => {
  const slow: SpeciesRules = { ...musguin, egg: { warmthToHatch: 5, warmIntervalMinutes: 10 } };

  it('adds one and notes the instant, five times without waiting', () => {
    let state = egg();
    for (let tap = 1; tap <= 5; tap += 1) {
      const result = apply(state, 'warm', L + tap);
      expect(result).toEqual({
        ok: true,
        state: { ...state, warmth: tap, lastWarmedAt: L + tap },
        transitions: [],
      });
      state = accepted(state, 'warm', L + tap);
    }
    expect(apply(state, 'warm', L + 6)).toEqual(refused('not_needed'));
  });

  it('does not work out the wellbeing of an egg again', () => {
    expect(accepted(egg({ ...stats(0, 0, 0, 0) }), 'warm')).toMatchObject({
      wellbeing: 'well',
      sadSince: null,
    });
  });

  it.each([
    ['1 ms before the interval', 10 * MINUTE - 1, false],
    ['at the exact interval', 10 * MINUTE, true],
    ['after it', 11 * MINUTE, true],
    ['at once', 0, false],
    ['with now before the last warming', -MINUTE, false],
  ])('with an interval, %s', (_name, elapsed, ok) => {
    const state = egg({ warmth: 1, lastWarmedAt: L });
    const result = apply(state, 'warm', L + elapsed, slow);
    if (ok) expect(result).toMatchObject({ ok: true, state: { warmth: 2 } });
    else expect(result).toEqual(refused('cooling'));
    expect(availableActions(state, L + elapsed, slow, care).warm).toBe(ok ? 'ok' : 'cooling');
  });

  it('is never cooling without a previous warming', () => {
    expect(apply(egg(), 'warm', L, slow)).toMatchObject({ ok: true });
  });

  it('is never cooling with an interval of 0, not even before the last warming', () => {
    expect(apply(egg({ lastWarmedAt: L }), 'warm', L - MINUTE)).toMatchObject({ ok: true });
  });

  it('says not_needed before cooling', () => {
    expect(apply(egg({ warmth: 5, lastWarmedAt: L }), 'warm', L, slow)).toEqual(
      refused('not_needed'),
    );
  });
});

describe('hatch (E02-REQ-15)', () => {
  const ready = egg({ ...stats(0, 0, 0, 0), warmth: 5, lastWarmedAt: L - 5 });
  const born = {
    stage: 'baby',
    ...musguin.hatch,
    asleep: false,
    wellbeing: 'well',
    sadSince: null,
    growthMinutes: 0,
  };

  it('turns a ready egg into a newborn baby without moving lastUpdatedAt', () => {
    const result = hatch(deepFreeze(ready), at(500), musguin, care);
    expect(result).toEqual({ ok: true, state: { ...ready, ...born } });
    if (result.ok) expect(metersOf(result.state, care)).toEqual(stats(3, 4, 4, 5));
  });

  it('is born awake, well and with no growth, whatever the egg brought', () => {
    const odd = {
      ...ready,
      asleep: true,
      wellbeing: 'sad',
      sadSince: L,
      growthMinutes: 7,
    } as const;
    expect(hatch(odd, L, musguin, care)).toEqual({ ok: true, state: { ...ready, ...born } });
  });

  it('takes the stats of the Species it receives', () => {
    const other = { ...musguin, hatch: stats(2000, 3000, 4000, 5000) };
    const result = hatch(ready, L, other, care);
    expect(result).toMatchObject({ ok: true, state: stats(2000, 3000, 4000, 5000) });
  });

  it.each([
    ['a baby', baby(), 'not_egg'],
    ['an adult', adult(), 'not_egg'],
    ['a baby without warmth', baby({ warmth: 0 }), 'not_egg'],
    ['an egg with warmth 4', egg({ warmth: 4 }), 'not_ready'],
  ])('refuses %s', (_name, state, reason) => {
    expect(hatch(state, L, musguin, care)).toEqual({ ok: false, reason });
  });
});

describe('evolve (E02-REQ-15)', () => {
  it.each<[string, Partial<CareState>]>([
    ['well', {}],
    ['sad and asleep', { wellbeing: 'sad', sadSince: L, asleep: true, food: 0 }],
    ['sick', { wellbeing: 'sick', ...stats(0, 0, 0, 0) }],
    ['well over the figure', { growthMinutes: 9000 }],
  ])('changes only the stage of a ready baby, %s', (_name, changes) => {
    const start = baby({ growthMinutes: 4320, ...changes });
    expect(evolve(deepFreeze(start), at(100), musguin, care)).toEqual({
      ok: true,
      state: { ...start, stage: 'adult' },
    });
  });

  it.each([
    ['an egg', egg({ growthMinutes: 4320 }), 'not_baby'],
    ['an adult', adult({ growthMinutes: 4320 }), 'not_baby'],
    ['an adult that never grew', adult(), 'not_baby'],
    ['a baby with 4319 minutes', baby({ growthMinutes: 4319 }), 'not_ready'],
  ])('refuses %s', (_name, state, reason) => {
    expect(evolve(state, L, musguin, care)).toEqual({ ok: false, reason });
  });
});

describe('metersOf (E02-REQ-01)', () => {
  it.each([
    [0, 0],
    [1, 1],
    [1440, 1],
    [1441, 2],
    [5760, 4],
    [5761, 5],
    [7200, 5],
  ])('%i gives %i', (value, segments) => {
    expect(metersOf(baby(stats(value, value, value, value)), care)).toEqual(
      stats(segments, segments, segments, segments),
    );
  });

  it('takes the size of a segment from the figures', () => {
    expect(metersOf(baby(stats(0, 100, 101, 500)), { ...care, segment: 100 })).toEqual(
      stats(0, 1, 2, 5),
    );
  });
});
