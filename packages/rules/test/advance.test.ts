import { describe, expect, it } from 'vitest';
import { type AdvanceResult, advance, type CareState, metersOf, transitionId } from '../src/care';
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
import { referenceAdvance } from './support/reference';

const DAY = 1440;
const run = (state: CareState, now: number): AdvanceResult =>
  advance(deepFreeze(state), now, musguin, care);

const sad = (minute: number, low: string[]) => ({
  type: 'carogotchi.became_sad',
  occurredAt: at(minute),
  stats: low,
});
const sick = (minute: number) => ({ type: 'carogotchi.became_sick', occurredAt: at(minute) });

interface Expected {
  stats: [number, number, number, number];
  wellbeing?: CareState['wellbeing'];
  sadSince?: number | null;
  asleep?: boolean;
  growth?: number;
  transitions?: object[];
}

/** One case of the documents: the state at `minute` after `L`. */
interface Case {
  name: string;
  start: CareState;
  minute: number;
  expected: Expected;
}

const full = baby();
const sleeper = baby({
  ...stats(5000, 5000, 5000, 1000),
  asleep: true,
  wellbeing: 'sad',
  sadSince: L,
});
const newborn = baby({ ...stats(4320, 5760, 5760, 7200) });

const row = (name: string, start: CareState, minute: number, expected: Expected): Case => ({
  name,
  start,
  minute,
  expected,
});

const b = (minute: number, expected: Expected): Case =>
  row('E02-REQ-09/10: B', full, minute, expected);
const bSad = [sad(1920, ['food', 'happiness'])];
const bAll = [...bSad, sick(3360)];
const cSad = [sad(1600, ['food']), sick(3040)];

const CASES: Case[] = [
  row('E02-REQ-05: A, a day without visits', full, DAY, {
    stats: [2880, 4320, 2880, 4320],
    wellbeing: 'well',
    growth: 1440,
    transitions: [],
  }),
  b(1919, { stats: [1443, 3362, 1443, 3362], wellbeing: 'well', growth: 1919, transitions: [] }),
  b(1920, {
    stats: [1440, 3360, 1440, 3360],
    wellbeing: 'sad',
    sadSince: at(1920),
    growth: 1919,
    transitions: bSad,
  }),
  b(2400, { stats: [0, 2400, 0, 2400], wellbeing: 'sad', transitions: bSad }),
  b(2880, { stats: [0, 1440, 0, 1440], wellbeing: 'sad', sadSince: at(1920), transitions: bSad }),
  b(3359, { stats: [0, 482, 0, 482], wellbeing: 'sad', transitions: bSad }),
  b(3360, { stats: [0, 480, 0, 480], wellbeing: 'sick', sadSince: null, transitions: bAll }),
  b(4320, { stats: [0, 0, 0, 0], wellbeing: 'sick', growth: 1919, transitions: bAll }),
  row('E02-REQ-06: C', sleeper, 44, {
    stats: [4956, 4956, 5000, 1440],
    wellbeing: 'sad',
    sadSince: L,
    asleep: true,
    transitions: [],
  }),
  row('E02-REQ-11: C, back to well with no event', sleeper, 45, {
    stats: [4955, 4955, 5000, 1450],
    wellbeing: 'well',
    sadSince: null,
    transitions: [],
  }),
  row('E02-REQ-08: C, wakes by itself', sleeper, 620, {
    stats: [4380, 4380, 5000, 7200],
    asleep: false,
    growth: 576,
    transitions: [],
  }),
  row('E02-REQ-08: C, awake rates after waking', sleeper, 720, {
    stats: [4080, 4180, 4700, 7000],
    wellbeing: 'well',
    asleep: false,
    growth: 676,
  }),
  row('E02-REQ-09: D, newborn', newborn, 959, {
    stats: [1443, 3842, 2883, 5282],
    wellbeing: 'well',
    transitions: [],
  }),
  row('E02-REQ-09: D, newborn', newborn, 960, {
    stats: [1440, 3840, 2880, 5280],
    wellbeing: 'sad',
    growth: 959,
    transitions: [sad(960, ['food'])],
  }),
  row('E02-REQ-10: D, newborn', newborn, 2400, {
    stats: [0, 960, 0, 2400],
    wellbeing: 'sick',
    transitions: [sad(960, ['food']), sick(2400)],
  }),
  row('E02-REQ-05: adult', adult(), 2879, {
    stats: [1442, 1442, 1442, 1442],
    wellbeing: 'well',
    growth: 0,
    transitions: [],
  }),
  row('E02-REQ-09: adult, the four low in the fixed order', adult(), 2880, {
    stats: [1440, 1440, 1440, 1440],
    wellbeing: 'sad',
    growth: 0,
    transitions: [sad(2880, ['food', 'hygiene', 'happiness', 'energy'])],
  }),
  row('E02-REQ-10: adult', adult(), 4320, {
    stats: [0, 0, 0, 0],
    wellbeing: 'sick',
    growth: 0,
    transitions: [sad(2880, ['food', 'hygiene', 'happiness', 'energy']), sick(4320)],
  }),
  row('E02-REQ-06: adult asleep', adult({ ...sleeper, stage: 'adult' }), 720, {
    stats: [4180, 4180, 4800, 7000],
    wellbeing: 'well',
    asleep: false,
    growth: 0,
  }),
  row(
    'E02-REQ-12: asleep and sick, stays sick',
    baby({ ...stats(0, 0, 0, 0), asleep: true, wellbeing: 'sick' }),
    720,
    { stats: [0, 0, 0, 7200], wellbeing: 'sick', asleep: false, growth: 0, transitions: [] },
  ),
  row('E02-REQ-13/18: C left alone for 100 days', sleeper, 100 * DAY, {
    stats: [0, 0, 0, 0],
    wellbeing: 'sick',
    growth: 1555,
    transitions: cSad,
  }),
  row('E02-REQ-07: clipped, never negative', baby({ ...stats(2, 1, 2, 1), wellbeing: 'sick' }), 1, {
    stats: [0, 0, 0, 0],
    wellbeing: 'sick',
  }),
];

function check(result: AdvanceResult, { minute, expected }: Case): void {
  expect(statsOf(result.state)).toEqual(stats(...expected.stats));
  expect(result.state.lastUpdatedAt).toBe(at(minute));
  const { wellbeing, sadSince, asleep, growth, transitions } = expected;
  if (wellbeing !== undefined) expect(result.state.wellbeing).toBe(wellbeing);
  if (sadSince !== undefined) expect(result.state.sadSince).toBe(sadSince);
  if (asleep !== undefined) expect(result.state.asleep).toBe(asleep);
  if (growth !== undefined) expect(result.state.growthMinutes).toBe(growth);
  if (transitions !== undefined) expect(result.transitions).toEqual(transitions);
}

describe('the reference simulation gives the figures of the documents', () => {
  it.each(CASES)('$name, L + $minute min', (example) => {
    check(referenceAdvance(example.start, at(example.minute), musguin, care), example);
  });
});

describe('advance: worked examples', () => {
  it.each(CASES)('$name, L + $minute min', (example) => {
    const result = run(example.start, at(example.minute));
    check(result, example);
    expect(result).toEqual(referenceAdvance(example.start, at(example.minute), musguin, care));
  });

  it('E02-REQ-01: the meters of examples A and D', () => {
    expect(metersOf(run(full, at(DAY)).state, care)).toEqual(stats(2, 3, 2, 3));
    expect(metersOf(newborn, care)).toEqual(stats(3, 4, 4, 5));
    expect(metersOf(run(newborn, at(960)).state, care)).toEqual(stats(1, 3, 2, 4));
  });

  it('E02-REQ-17: C in two cuts gives the same as in one', () => {
    const middle = run(sleeper, at(620));
    const last = run(middle.state, at(720));
    expect(last.state).toEqual(run(sleeper, at(720)).state);
  });

  it('E02-REQ-16: the transitions of example B have deterministic ids', () => {
    const ids = run(full, at(4320)).transitions.map((t) => transitionId('pet-1', t));
    expect(ids).toEqual([
      `carogotchi.became_sad:pet-1:${at(1920)}`,
      `carogotchi.became_sick:pet-1:${at(3360)}`,
    ]);
  });

  it('E02-REQ-16: the id of a recovery', () => {
    expect(
      transitionId('pet-2', { type: 'carogotchi.recovered', occurredAt: 1234567, by: 'owner' }),
    ).toBe('carogotchi.recovered:pet-2:1234567');
  });
});

describe('advance: whole minutes (E02-REQ-03, E02-REQ-04)', () => {
  it('E02-REQ-03: keeps the seconds left over for the next time', () => {
    const result = run(full, at(DAY, 59_000));
    expect(result.state).toEqual(run(full, at(DAY)).state);
    expect(result.state.lastUpdatedAt).toBe(at(DAY));
    // The 59 s count: one more second completes the next minute.
    expect(run(result.state, at(DAY + 1)).state.lastUpdatedAt).toBe(at(DAY + 1));
  });

  it('E02-REQ-03: 90 s apply one minute (example F)', () => {
    const { state } = run(full, at(0, 90_000));
    expect(statsOf(state)).toEqual(stats(7197, 7198, 7197, 7198));
    expect(state).toMatchObject({ lastUpdatedAt: at(1), growthMinutes: 1 });
  });

  it('E02-REQ-03: counts from lastUpdatedAt, not from a grid of whole minutes', () => {
    // A whole minute of the clock passes between L and L + 59 999 ms.
    expect(run(full, at(0, MINUTE - 1)).state).toEqual(full);
    expect(run(full, at(1)).state.food).toBe(7197);
  });

  it.each([
    ['30 s after', at(0, 30_000)],
    ['at the same instant', L],
    ['1 ms before', L - 1],
    ['a day before', at(-DAY)],
  ])('E02-REQ-04: leaves the state as it is %s', (_name, now) => {
    const start = baby({ ...stats(100, 7200, 7200, 7200), wellbeing: 'sad', sadSince: at(-5000) });
    const result = run(start, now);
    expect(result.state).toEqual(start);
    expect(result.transitions).toEqual([]);
  });

  it('E02-REQ-04/15: the ready flags still describe a state that did not move', () => {
    expect(run(egg({ warmth: 5 }), at(-1))).toMatchObject({
      hatchReady: true,
      evolveReady: false,
    });
    expect(run(baby({ growthMinutes: 4320 }), at(-1))).toMatchObject({
      hatchReady: false,
      evolveReady: true,
    });
  });
});

describe('advance: an egg does not decay (E02-REQ-14)', () => {
  it.each([
    ['full', stats(7200, 7200, 7200, 7200)],
    ['empty', stats(0, 0, 0, 0)],
  ])('only moves lastUpdatedAt, %s', (_name, values) => {
    const start = egg({ ...values, warmth: 2, lastWarmedAt: L - 1000 });
    const result = run(start, at(30 * DAY, 5));
    expect(result.state).toEqual({ ...start, lastUpdatedAt: at(30 * DAY) });
    expect(result.transitions).toEqual([]);
    expect(result).toMatchObject({ hatchReady: false, evolveReady: false });
  });
});

describe('advance: growth and ready flags (E02-REQ-13, E02-REQ-15)', () => {
  it.each([
    [4, false],
    [5, true],
    [6, true],
  ])('E02-REQ-15: an egg with warmth %i has hatchReady %s', (warmth, hatchReady) => {
    const result = run(egg({ warmth }), at(10));
    expect(result).toMatchObject({ hatchReady, evolveReady: false });
    expect(result.state.stage).toBe('egg');
  });

  it('E02-REQ-15: a baby becomes ready at 4320 minutes well and stays a baby', () => {
    const start = baby({ growthMinutes: 4319 });
    expect(run(start, at(0))).toMatchObject({ evolveReady: false, hatchReady: false });
    const result = run(start, at(1));
    expect(result).toMatchObject({ evolveReady: true, hatchReady: false });
    expect(result.state).toMatchObject({ stage: 'baby', growthMinutes: 4320 });
  });

  it('E02-REQ-13: growth has no upper limit while the baby is well', () => {
    expect(run(baby({ growthMinutes: 4320 }), at(100)).state.growthMinutes).toBe(4420);
  });

  it('E02-REQ-13: sad and sick minutes add nothing and erase nothing', () => {
    const start = baby({ growthMinutes: 3000 });
    const result = run(start, at(30 * DAY));
    expect(result.state.growthMinutes).toBe(3000 + 1919);
    expect(result.evolveReady).toBe(true);
  });

  it('E02-REQ-15: an adult is never ready to evolve or to hatch', () => {
    expect(run(adult({ growthMinutes: 9000 }), at(1))).toMatchObject({
      evolveReady: false,
      hatchReady: false,
    });
  });
});

describe('advance: wellbeing', () => {
  it('E02-REQ-09: a well state with a stat already low turns sad at t_1', () => {
    const result = run(baby({ food: 100 }), at(1));
    expect(result.state).toMatchObject({ wellbeing: 'sad', sadSince: at(1), growthMinutes: 0 });
    expect(result.transitions).toEqual([sad(1, ['food'])]);
  });

  it('E02-REQ-10: sick exactly 1440 minutes after sadSince', () => {
    const start = baby({ food: 100, wellbeing: 'sad', sadSince: at(-1000) });
    expect(run(start, at(439)).state.wellbeing).toBe('sad');
    const result = run(start, at(440));
    expect(result.state).toMatchObject({ wellbeing: 'sick', sadSince: null });
    expect(result.transitions).toEqual([sick(440)]);
  });

  it.each([1, 30_000, MINUTE - 1])(
    'E02-REQ-10: counts the 1440 minutes in milliseconds, with sadSince %i ms off the minute',
    (ms) => {
      // Cleanliness gets low in minute 1439, so that minute is worked out by itself.
      const start = baby({
        ...stats(100, 1440 + 2 * 1439, 7200, 7200),
        wellbeing: 'sad',
        sadSince: at(-1, ms),
      });
      expect(run(start, at(1439)).state).toMatchObject({ wellbeing: 'sad', hygiene: 1440 });
      expect(run(start, at(3000)).transitions).toEqual([sick(1440)]);
    },
  );

  it('E02-REQ-11: a sleeper with exactly 1440 of energy is well one minute later', () => {
    const start = baby({
      ...stats(5000, 5000, 5000, 1440),
      asleep: true,
      wellbeing: 'sad',
      sadSince: at(-44),
    });
    const { state } = run(start, at(100));
    expect(state).toMatchObject({ wellbeing: 'well', sadSince: null, growthMinutes: 100 });
  });

  it('E02-REQ-08: with 7199 of energy it is still asleep, also in the minute it turns sad', () => {
    const start = baby({ ...stats(1441, 5000, 5000, 7189), asleep: true });
    const result = run(start, at(1));
    expect(result.state).toMatchObject({ energy: 7199, asleep: true, wellbeing: 'sad' });
    expect(run(start, at(2)).state).toMatchObject({ energy: 7200, asleep: false });
  });

  it('E02-REQ-12: a sick one with no stat low stays sick', () => {
    const result = run(baby({ wellbeing: 'sick', growthMinutes: 7 }), at(100));
    expect(result.state).toMatchObject({ wellbeing: 'sick', sadSince: null, growthMinutes: 7 });
    expect(result.transitions).toEqual([]);
  });
});
