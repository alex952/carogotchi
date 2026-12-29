/** Properties over states and cuts generated from fixed seeds (E02-REQ-27). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  advance,
  applyCare,
  availableActions,
  type CareAction,
  type CareRules,
  type CareState,
  comeHome,
  evolve,
  hatch,
  metersOf,
  rebase,
  rest,
  type SpeciesRules,
  type Transition,
  transitionId,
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
} from './support/fixtures';
import { randomCare, randomResting, randomSpecies, randomState } from './support/generate';
import { type Random, SEEDS, seeded } from './support/random';
import {
  ACTIONS,
  referenceAdvance,
  referenceApply,
  STAT_NAMES,
  thresholdMinutes,
} from './support/reference';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

interface Sample {
  state: CareState;
  species: SpeciesRules;
  rules: CareRules;
}

/** The content for half of the cases, other rates and figures for the rest. */
function sample(random: Random, i: number, stages?: readonly CareState['stage'][]): Sample {
  const rules = i % 4 === 3 ? randomCare(random) : care;
  const species = i % 2 === 1 ? randomSpecies(random) : musguin;
  return {
    state: deepFreeze(randomState(random, { rules, ...(stages ? { stages } : {}) })),
    species,
    rules,
  };
}

/** A span of time, not on a whole minute: from minutes to some days. */
const span = (random: Random): number =>
  random.pick([random.int(0, 3), random.int(0, 800), random.int(0, 9000)]) * MINUTE +
  random.int(0, MINUTE - 1);

const describeSample = ({ state, species, rules }: Sample, extra: object): string =>
  JSON.stringify({ state, species, rules, ...extra });

const isWell = (state: CareState): boolean => state.wellbeing === 'well';

describe.each(SEEDS)('seed %i', (seed) => {
  it('E02-REQ-17/18: advance is the rule of one minute applied m times', () => {
    const random = seeded(seed);
    for (let i = 0; i < 600; i += 1) {
      const s = sample(random, i, ['baby', 'adult', 'baby', 'adult', 'egg']);
      const now = s.state.lastUpdatedAt + span(random);
      expect(
        advance(s.state, now, s.species, s.rules),
        describeSample(s, { case: i, now }),
      ).toEqual(referenceAdvance(s.state, now, s.species, s.rules));
    }
  });

  it('E02-REQ-17: several cuts give the same as advancing once', () => {
    const random = seeded(seed + 1);
    for (let i = 0; i < 300; i += 1) {
      const s = sample(random, i);
      const total = span(random) + span(random);
      const end = s.state.lastUpdatedAt + total;
      const cuts = Array.from({ length: random.int(1, 6) }, () => random.int(0, total))
        .sort((x, y) => x - y)
        .map((offset) => s.state.lastUpdatedAt + offset);
      let state = s.state;
      const transitions: Transition[] = [];
      for (const now of [...cuts, end]) {
        const step = advance(deepFreeze(state), now, s.species, s.rules);
        state = step.state;
        transitions.push(...step.transitions);
      }
      const once = advance(s.state, end, s.species, s.rules);
      expect(state, describeSample(s, { case: i, cuts, end })).toEqual(once.state);
      expect(transitions, describeSample(s, { case: i, cuts, end })).toEqual(once.transitions);
    }
  });

  it('E02-REQ-17: cuts one minute before, at and after each threshold', () => {
    const random = seeded(seed + 2);
    const HORIZON = 8000;
    for (let i = 0; i < 40; i += 1) {
      const s = sample(random, i);
      const end = s.state.lastUpdatedAt + HORIZON * MINUTE + random.int(0, MINUTE - 1);
      const once = advance(s.state, end, s.species, s.rules);
      expect(once, describeSample(s, { case: i, end })).toEqual(
        referenceAdvance(s.state, end, s.species, s.rules),
      );
      for (const minute of thresholdMinutes(s.state, HORIZON, s.species, s.rules)) {
        for (const k of [minute - 1, minute, minute + 1]) {
          const cut = s.state.lastUpdatedAt + k * MINUTE + random.int(0, MINUTE - 1);
          const first = advance(s.state, cut, s.species, s.rules);
          const second = advance(deepFreeze(first.state), end, s.species, s.rules);
          const context = describeSample(s, { case: i, cut, end });
          expect(second.state, context).toEqual(once.state);
          expect([...first.transitions, ...second.transitions], context).toEqual(once.transitions);
        }
      }
    }
  });

  it('E02-REQ-17: the same call twice gives equal results and changes no input', () => {
    const random = seeded(seed + 3);
    for (let i = 0; i < 200; i += 1) {
      const s = sample(random, i, ['egg', 'baby', 'adult']);
      const species = deepFreeze(structuredClone(s.species));
      const rules = deepFreeze(structuredClone(s.rules));
      const now = s.state.lastUpdatedAt + span(random);
      const calls = (): unknown[] => [
        advance(s.state, now, species, rules),
        availableActions(s.state, now, species, rules),
        ...ACTIONS.map((a) => applyCare(s.state, a, { by: 'owner', now }, species, rules)),
        hatch(s.state, now, species, rules),
        evolve(s.state, now, species, rules),
        rebase(s.state, 12_345),
        metersOf(s.state, rules),
      ];
      expect(calls()).toEqual(calls());
    }
  });

  it('E02-REQ-05/06: no stat rises awake, energy does not fall asleep, growth never falls', () => {
    const random = seeded(seed + 4);
    for (let i = 0; i < 150; i += 1) {
      const s = sample(random, i);
      let previous = s.state;
      let now = s.state.lastUpdatedAt;
      for (let step = 0; step < 30; step += 1) {
        now += random.int(0, 400 * MINUTE);
        const { state } = advance(previous, now, s.species, s.rules);
        const context = describeSample(s, { case: i, step, now });
        if (!previous.asleep) {
          expect(state.asleep, context).toBe(false);
          for (const name of STAT_NAMES) {
            expect(state[name], context).toBeLessThanOrEqual(previous[name]);
          }
        } else if (state.asleep) {
          expect(state.energy, context).toBeGreaterThanOrEqual(previous.energy);
        }
        expect(state.growthMinutes, context).toBeGreaterThanOrEqual(previous.growthMinutes);
        expect(state.lastUpdatedAt, context).toBeGreaterThanOrEqual(previous.lastUpdatedAt);
        previous = state;
      }
    }
  });

  it('E02-REQ-07: stats stay integers on the scale, sadSince goes with sad, the stage stays', () => {
    const random = seeded(seed + 5);
    for (let i = 0; i < 100; i += 1) {
      const s = sample(random, i, ['egg', 'baby', 'adult']);
      let state: CareState = s.state;
      let now = state.lastUpdatedAt;
      for (let step = 0; step < 40; step += 1) {
        now += span(random) % (700 * MINUTE);
        const advanced = advance(state, now, s.species, s.rules).state;
        expect(advanced.stage).toBe(state.stage);
        const action = random.pick(ACTIONS);
        const result = applyCare(advanced, action, { by: 'owner', now }, s.species, s.rules);
        state = result.ok ? result.state : advanced;
        for (const each of [advanced, state]) {
          const context = describeSample(s, { case: i, step, now, action });
          for (const name of STAT_NAMES) {
            expect(Number.isInteger(each[name]), context).toBe(true);
            expect(each[name], context).toBeGreaterThanOrEqual(0);
            expect(each[name], context).toBeLessThanOrEqual(s.rules.statMax);
          }
          expect(each.sadSince !== null, context).toBe(each.wellbeing === 'sad');
        }
      }
    }
  });

  it('E02-REQ-19/20: availableActions and applyCare agree, and follow the table', () => {
    const random = seeded(seed + 6);
    for (let i = 0; i < 1000; i += 1) {
      const s = sample(random, i, ['egg', 'baby', 'adult']);
      const now = s.state.lastUpdatedAt + random.int(0, MINUTE - 1);
      const available = availableActions(s.state, now, s.species, s.rules);
      expect(Object.keys(available).sort()).toEqual([...ACTIONS].sort());
      for (const action of ACTIONS) {
        const result = applyCare(s.state, action, { by: 'owner', now }, s.species, s.rules);
        const context = describeSample(s, { case: i, now, action });
        expect(available[action], context).toBe(result.ok ? 'ok' : result.reason);
        expect(result, context).toEqual(referenceApply(s.state, action, now, s.species, s.rules));
      }
    }
  });

  it('E02-REQ-19: from any state, accepted actions and waits reach well (INV-5)', () => {
    const random = seeded(seed + 7);
    for (let i = 0; i < 300; i += 1) {
      let state: CareState = randomState(random);
      let now = state.lastUpdatedAt;
      const context = JSON.stringify({ case: i, state });
      const attempt = (action: CareAction): void => {
        const result = applyCare(state, action, { by: 'owner', now }, musguin, care);
        if (result.ok) state = result.state;
      };
      for (let turn = 0; turn < 40 && !isWell(state); turn += 1) {
        attempt('heal');
        if (state.energy >= 3000) attempt('wake');
        for (const action of ['feed', 'feed', 'clean', 'play'] as const) attempt(action);
        if (state.energy <= 2160) attempt('sleep');
        if (isWell(state)) break;
        now += 30 * MINUTE;
        state = advance(state, now, musguin, care).state;
      }
      expect(state.wellbeing, context).toBe('well');
    }
  });

  it('E02-REQ-19: from sick, heal alone gives well at once', () => {
    const random = seeded(seed + 8);
    for (let i = 0; i < 100; i += 1) {
      const species = i % 2 === 0 ? musguin : randomSpecies(random);
      const rules = i % 4 === 3 ? randomCare(random) : care;
      const state: CareState = {
        ...randomState(random, { rules }),
        wellbeing: 'sick',
        sadSince: null,
      };
      const now = state.lastUpdatedAt;
      const result = applyCare(state, 'heal', { by: 'owner', now }, species, rules);
      expect(result).toMatchObject({ ok: true, state: { wellbeing: 'well', sadSince: null } });
    }
  });

  it('E02-REQ-21: rebasing and advancing commute, transitions moved by the same delta', () => {
    const random = seeded(seed + 9);
    for (let i = 0; i < 300; i += 1) {
      const s = sample(random, i, ['egg', 'baby', 'adult']);
      const now = s.state.lastUpdatedAt + span(random) + span(random);
      const delta = random.int(1, 100_000) * random.int(1, 100_000);
      const plain = advance(s.state, now, s.species, s.rules);
      const moved = advance(deepFreeze(rebase(s.state, delta)), now + delta, s.species, s.rules);
      const context = describeSample(s, { case: i, now, delta });
      expect(moved.state, context).toEqual(rebase(plain.state, delta));
      expect(moved.transitions, context).toEqual(
        plain.transitions.map((t) => ({ ...t, occurredAt: t.occurredAt + delta })),
      );
      expect([moved.hatchReady, moved.evolveReady]).toEqual([plain.hatchReady, plain.evolveReady]);
    }
  });
});

describe.each(SEEDS)('those that rest, seed %i (E05-REQ-21)', (seed) => {
  function resting(random: Random, i: number): Sample {
    const { species, rules } = sample(random, i);
    return { state: deepFreeze(randomResting(random, { rules })), species, rules };
  }

  it('E05-REQ-05: `advance` is the rule of one minute, until it went to rest', () => {
    const random = seeded(seed + 20);
    for (let i = 0; i < 300; i += 1) {
      const s = resting(random, i);
      const now = s.state.lastUpdatedAt + span(random);
      const found = advance(s.state, now, s.species, s.rules);
      const context = describeSample(s, { case: i, now });
      expect(found, context).toEqual(referenceAdvance(s.state, now, s.species, s.rules));
      expect(found.state.lastUpdatedAt, context).toBeLessThanOrEqual(s.state.restedAt as number);
      expect(found.state.restedAt, context).toBe(s.state.restedAt);
    }
  });

  it('E05-REQ-05: any split of the time gives the same', () => {
    const random = seeded(seed + 21);
    for (let i = 0; i < 300; i += 1) {
      const s = resting(random, i);
      const total = span(random) + span(random);
      const end = s.state.lastUpdatedAt + total;
      const cuts = Array.from({ length: random.int(1, 6) }, () => random.int(0, total))
        .sort((x, y) => x - y)
        .map((offset) => s.state.lastUpdatedAt + offset);
      let state = s.state;
      const transitions: Transition[] = [];
      for (const now of [...cuts, end]) {
        const step = advance(deepFreeze(state), now, s.species, s.rules);
        state = step.state;
        transitions.push(...step.transitions);
      }
      const once = advance(s.state, end, s.species, s.rules);
      const context = describeSample(s, { case: i, cuts, end });
      expect(state, context).toEqual(once.state);
      expect(transitions, context).toEqual(once.transitions);
    }
  });

  it('E05-REQ-06: every action of every state is refused with `resting`', () => {
    const random = seeded(seed + 22);
    for (let i = 0; i < 200; i += 1) {
      const s = resting(random, i);
      const now = s.state.lastUpdatedAt + span(random);
      const available = availableActions(s.state, now, s.species, s.rules);
      for (const action of ACTIONS) {
        const result = applyCare(s.state, action, { by: 'owner', now }, s.species, s.rules);
        expect(available[action]).toBe('resting');
        expect(result).toEqual(referenceApply(s.state, action, now, s.species, s.rules));
      }
    }
  });

  it('E05-REQ-08, E05-REQ-11, E05-REQ-24: resting shifts everything by the time rested, with 0, 1 or 2 retirements', () => {
    const random = seeded(seed + 23);
    for (let i = 0; i < 300; i += 1) {
      const s = sample(random, i, ['adult']);
      const from = s.state.lastUpdatedAt + span(random);
      const away = Array.from({ length: i % 3 }, () => random.int(0, 30 * 1440 * MINUTE));
      const spent = away.reduce((sum, delta) => sum + delta, 0);
      const back = from + spent + span(random);
      const context = describeSample(s, { case: i, from, away, back });

      const gone = rest(s.state, from, s.species, s.rules);
      if (!gone.ok) throw new Error(`${gone.reason}: ${context}`);
      let state = gone.state;
      for (const delta of away) state = rebase(deepFreeze(state), delta);
      const came = comeHome(deepFreeze(state), back);
      if (!came.ok) throw new Error(`${came.reason}: ${context}`);

      const before = advance(s.state, from, s.species, s.rules);
      expect(gone.transitions, context).toEqual(before.transitions);
      expect(gone.state, context).toEqual({ ...before.state, restedAt: from });
      expect(came.state, context).toEqual(rebase(before.state, back - from));

      // From then on it lives what it would have lived, that much later.
      const longer = span(random);
      const lived = advance(came.state, back + longer, s.species, s.rules);
      const never = advance(s.state, from + longer, s.species, s.rules);
      expect(lived.state, context).toEqual(rebase(never.state, back - from));
      expect([...gone.transitions, ...lived.transitions], context).toEqual(
        never.transitions.map((transition, index) =>
          index < gone.transitions.length
            ? transition
            : { ...transition, occurredAt: transition.occurredAt + (back - from) },
        ),
      );
    }
  });

  it('E05-REQ-11: rebasing and advancing commute for one that rests too', () => {
    const random = seeded(seed + 24);
    for (let i = 0; i < 200; i += 1) {
      const s = resting(random, i);
      const now = s.state.lastUpdatedAt + span(random) + span(random);
      const delta = random.int(1, 100_000) * random.int(1, 100_000);
      const plain = advance(s.state, now, s.species, s.rules);
      const moved = advance(rebase(s.state, delta), now + delta, s.species, s.rules);
      const context = describeSample(s, { case: i, now, delta });
      expect(moved.state, context).toEqual(rebase(plain.state, delta));
      expect(moved.state.restedAt, context).toBe((s.state.restedAt as number) + delta);
    }
  });
});

describe('bounded cost (E02-REQ-18)', () => {
  /** A loop over the minutes does not pass this first call, so the huge ones are never tried. */
  function quickly<T>(work: () => T): T {
    const started = performance.now();
    const result = work();
    expect(performance.now() - started).toBeLessThan(250);
    return result;
  }
  const HUGE = 100_000_000_000;

  it('answers at once however long it was left', () => {
    quickly(() => advance(baby(), at(100_000_000), musguin, care));
    const result = quickly(() => advance(baby(), at(HUGE), musguin, care));
    expect(result.state).toMatchObject({
      ...stats(0, 0, 0, 0),
      wellbeing: 'sick',
      growthMinutes: 1919,
      lastUpdatedAt: at(HUGE),
    });
    expect(result.transitions.map((t) => t.occurredAt)).toEqual([at(1920), at(3360)]);
  });

  it('answers at once for an adult, a sleeper and an egg', () => {
    quickly(() => advance(baby(), at(100_000_000), musguin, care));
    quickly(() => {
      advance(adult(), at(HUGE), musguin, care);
      advance(baby({ asleep: true, energy: 0 }), at(HUGE), musguin, care);
      advance(egg(), at(HUGE), musguin, care);
    });
  });

  it('answers at once for one that never gets worse', () => {
    const none = { food: 0, hygiene: 0, happiness: 0, energy: 0 };
    const still: SpeciesRules = {
      ...musguin,
      stages: { ...musguin.stages, baby: { ...musguin.stages.baby, awake: none } },
    };
    quickly(() => advance(baby(), at(100_000_000), still, care));
    const result = quickly(() => advance(baby(), at(HUGE), still, care));
    expect(result.state.growthMinutes).toBe(HUGE);
  });
});

describe('independent of the machine (E02-REQ-17, E02-REQ-20)', () => {
  const calls = (): unknown[] => {
    const hungry = baby({ ...stats(3000, 3000, 3000, 3000) });
    const sleeper = baby({ asleep: true, energy: 100, food: 100 });
    const results = [baby(), adult(), sleeper, egg()].map((state) =>
      advance(state, at(5000, 17), musguin, care),
    );
    return [
      results,
      availableActions(hungry, L, musguin, care),
      applyCare(hungry, 'play', { by: 'owner', now: L }, musguin, care),
      hatch(egg({ warmth: 5 }), L, musguin, care),
      evolve(baby({ growthMinutes: 4320 }), L, musguin, care),
      rebase(hungry, 99),
      metersOf(hungry, care),
      results.flatMap((r) => r.transitions.map((t) => transitionId('pet', t))),
    ];
  };

  it('needs no clock, randomness, locale or time zone', () => {
    const expected = calls();
    vi.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('the rules must not use randomness');
    });
    vi.stubGlobal('Date', undefined);
    vi.stubGlobal('Intl', undefined);
    const stripped = calls();
    vi.unstubAllGlobals();
    expect(stripped).toEqual(expected);
  });

  it.each([
    ['1999-01-01T00:00:00Z', 'Pacific/Kiritimati', 'ar_EG.UTF-8'],
    ['2090-06-30T23:59:59Z', 'America/St_Johns', 'tr_TR.UTF-8'],
  ])('gives the same with the clock at %s in %s', (instant, zone, locale) => {
    const expected = calls();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(instant));
    vi.stubEnv('TZ', zone);
    vi.stubEnv('LANG', locale);
    vi.stubEnv('LC_ALL', locale);
    expect(calls()).toEqual(expected);
  });

  it.each([
    ['the spring clock change', '2027-03-28T01:00:00Z'],
    ['the autumn clock change', '2027-10-31T01:00:00Z'],
  ])('E02-REQ-27: decays across %s as on any other day', (_name, change) => {
    const start = Date.parse(change) - 720 * MINUTE;
    const { state } = advance(baby({ lastUpdatedAt: start }), start + 1440 * MINUTE, musguin, care);
    expect(state).toMatchObject({ ...stats(2880, 4320, 2880, 4320), growthMinutes: 1440 });
  });
});
