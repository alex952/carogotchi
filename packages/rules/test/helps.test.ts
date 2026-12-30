/**
 * What the help of somebody else would get (E06-REQ-08, AD-91): the table «Rules» of
 * `apps/api/test/CONTRACTS-6.1.md`.
 */
import { describe, expect, it } from 'vitest';
import { availableActions, availableHelps, type CareState, metersOf } from '../src/care';
import { adult, baby, care, deepFreeze, egg, L, musguin, stats } from './support/fixtures';
import { randomCare, randomResting, randomSpecies, randomState } from './support/generate';
import { SEEDS, seeded } from './support/random';

const helps = (state: CareState, now = state.lastUpdatedAt) =>
  availableHelps(deepFreeze(state), now, musguin, care);

const all = <Answer>(answer: Answer) => ({ feed: answer, clean: answer, cheer: answer });

const SICK = { wellbeing: 'sick' } as const;
const SAD = { wellbeing: 'sad', sadSince: L } as const;

describe('the table', () => {
  it.each<[string, CareState, ReturnType<typeof helps>]>([
    ['well and full', baby(), all('not_needed')],
    [
      'sad with 7000/1000/5000/5000',
      baby({ ...SAD, ...stats(7000, 1000, 5000, 5000) }),
      { feed: 'not_needed', clean: 'ok', cheer: 'ok' },
    ],
    ['sick, awake and full', baby(SICK), all('ok')],
    ['sick, awake and empty', baby({ ...SICK, ...stats(0, 0, 0, 0) }), all('ok')],
    ['sick and asleep', baby({ ...SICK, asleep: true }), all('asleep')],
    [
      'sad with 5760/5761/0/0',
      baby({ ...SAD, ...stats(5760, 5761, 0, 0) }),
      { feed: 'ok', clean: 'not_needed', cheer: 'ok' },
    ],
    ['an egg', egg(), all('egg')],
    ['one that rests', adult({ restedAt: L }), all('resting')],
    ['one that rests, sick', adult({ ...SICK, restedAt: L }), all('resting')],
    ['one that rests, asleep', adult({ asleep: true, restedAt: L }), all('resting')],
  ])('E06-REQ-08: %s', (_, state, expected) => {
    expect(helps(state)).toStrictEqual(expected);
  });

  it('E06-REQ-08: asleep goes before the full meter', () => {
    expect(helps(baby({ asleep: true }))).toEqual(all('asleep'));
  });

  it('E06-REQ-08: an egg is an egg before anything else that no rule leaves', () => {
    expect(helps(egg({ asleep: true, ...stats(0, 0, 0, 0) }))).toEqual(all('egg'));
  });
});

describe('each meter by itself', () => {
  const OF_KIND = [
    ['feed', 'food'],
    ['clean', 'hygiene'],
    ['cheer', 'happiness'],
  ] as const;

  it.each(OF_KIND)('E06-REQ-08: «%s» looks at %s, with 4 and with 5 segments', (kind, stat) => {
    const empty = stats(0, 0, 0, 0);
    const full = stats(7200, 7200, 7200, 7200);

    expect(helps(baby({ ...SAD, ...full, [stat]: 5760 }))).toEqual({
      ...all('not_needed'),
      [kind]: 'ok',
    });
    expect(helps(baby({ ...SAD, ...empty, [stat]: 5761 }))).toEqual({
      ...all('ok'),
      [kind]: 'not_needed',
    });
  });

  it('E06-REQ-08: the energy says nothing, neither empty nor full', () => {
    for (const energy of [0, 1, 1440, 5761, 7200]) {
      expect(helps(baby({ ...SAD, ...stats(5000, 5000, 5000, energy) })), `${energy}`).toEqual(
        all('ok'),
      );
      expect(helps(baby(stats(7200, 7200, 7200, energy))), `${energy}`).toEqual(all('not_needed'));
    }
  });
});

describe('any state', () => {
  it.each(SEEDS)('E06-REQ-08: follows the order of the reasons (seed %i)', (seed) => {
    const random = seeded(seed);
    for (let i = 0; i < 200; i += 1) {
      const rules = i % 4 === 3 ? randomCare(random) : care;
      const species = i % 2 ? randomSpecies(random) : musguin;
      const stages = ['egg', 'baby', 'adult'] as const;
      const state = deepFreeze(
        i % 5 === 0 ? randomResting(random, { rules }) : randomState(random, { rules, stages }),
      );
      const now = state.lastUpdatedAt;
      const found = availableHelps(state, now, species, rules);

      const meters = metersOf(state, rules);
      const reason = (meter: number) => {
        if (state.restedAt !== null) return 'resting';
        if (state.stage === 'egg') return 'egg';
        if (state.asleep) return 'asleep';
        return meter === 5 && state.wellbeing !== 'sick' ? 'not_needed' : 'ok';
      };
      expect(found, JSON.stringify(state)).toStrictEqual({
        feed: reason(meters.food),
        clean: reason(meters.hygiene),
        cheer: reason(meters.happiness),
      });

      if (state.wellbeing === 'sick') continue;
      const { feed, clean } = availableActions(state, now, species, rules);
      expect({ feed: found.feed, clean: found.clean }, 'as its owner').toEqual({ feed, clean });
    }
  });
});
