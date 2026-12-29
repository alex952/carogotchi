/** What each item does in the place of the basic care, and when it cannot be used (story 4.2). */
import { items } from '@caromagotchi/content/data';
import type { Item } from '@caromagotchi/content/items-schema';
import { describe, expect, it } from 'vitest';
import {
  applyCare,
  availableActions,
  type CareAction,
  type CareResult,
  type CareState,
  type ItemUse,
} from '../src/care';
import {
  adult,
  at,
  baby,
  care,
  deepFreeze,
  egg,
  L,
  musguin,
  stats,
  statsOf,
} from './support/fixtures';
import { randomState } from './support/generate';
import { SEEDS, seeded } from './support/random';
import { ACTIONS, referenceAnswer, referenceApply, STAT_NAMES } from './support/reference';

/** The action of each kind, as E04-REQ-31 writes it. */
const ACTION_OF = { food: 'feed', toy: 'play', medicine: 'heal' } as const;

const NINE = [
  'baya',
  'galleta',
  'sopa',
  'pelota',
  'peonza',
  'cometa',
  'tirita',
  'jarabe',
  'infusion',
] as const;
type Id = (typeof NINE)[number];

/** From the content, so that its figures and the rule are tested together. */
function use(id: Id): ItemUse {
  const found = items.find((item) => item.id === id);
  if (!found) throw new Error(`no item «${id}» in the content`);
  return useOf(found);
}

function useOf(item: Item): ItemUse {
  const { kind, effect } = item;
  return { kind, effect } as ItemUse;
}

const actionFor = (id: Id) => ACTION_OF[use(id).kind];

const apply = (state: CareState, action: CareAction, item?: ItemUse, now = L): CareResult =>
  applyCare(
    deepFreeze(state),
    action,
    deepFreeze({ by: 'owner' as const, now, ...(item ? { item } : {}) }),
    musguin,
    care,
  );

const refused = (reason: string) => ({ ok: false, reason });

const recovered = (occurredAt = L) => ({ type: 'carogotchi.recovered', occurredAt, by: 'owner' });

const sad = (changes: Partial<CareState>): CareState =>
  baby({ wellbeing: 'sad', sadSince: at(-100), ...changes });
const sick = (changes: Partial<CareState>): CareState => baby({ wellbeing: 'sick', ...changes });

describe('the numeric examples of the design (E04-REQ-53)', () => {
  it('E04-REQ-33, example 1: `galleta` with food 1000 and happiness 6000 gives 3880 and 7200', () => {
    const start = sad(stats(1000, 5000, 6000, 5000));
    expect(apply(start, 'feed', use('galleta'))).toEqual({
      ok: true,
      state: { ...start, ...stats(3880, 5000, 7200, 5000), wellbeing: 'well', sadSince: null },
      transitions: [],
    });
  });

  it('E04-REQ-36, example 2: `jarabe` takes a sick one from 0 in all four to 5760', () => {
    const start = sick(stats(0, 0, 0, 0));
    expect(apply(start, 'heal', use('jarabe'))).toEqual({
      ok: true,
      state: { ...start, ...stats(5760, 5760, 5760, 5760), wellbeing: 'well' },
      transitions: [recovered()],
    });
  });

  it.each([
    [3, 'pelota'],
    [4, 'peonza'],
  ] as const)('E04-REQ-35, example %i: `%s` with energy 1500 is too_tired', (_, id) => {
    const start = baby(stats(5000, 5000, 3000, 1500));
    expect(apply(start, 'play', use(id))).toEqual(refused('too_tired'));
  });

  it('E04-REQ-34, example 5: `peonza` with energy 2161 costs nothing', () => {
    const start = baby(stats(5000, 5000, 3000, 2161));
    expect(apply(start, 'play', use('peonza'))).toEqual({
      ok: true,
      state: { ...start, ...stats(5000, 5000, 5880, 2161) },
      transitions: [],
    });
  });

  it('E04-REQ-33, example 6: `baya` with food 5760 stops at 7200', () => {
    const start = baby(stats(5760, 5000, 5000, 5000));
    expect(apply(start, 'feed', use('baya'))).toEqual({
      ok: true,
      state: { ...start, food: 7200 },
      transitions: [],
    });
  });

  it('E04-REQ-32, example 7: `galleta` with food 5761 is not_needed, though happiness is low', () => {
    const start = sad(stats(5761, 5000, 1000, 5000));
    expect(apply(start, 'feed', use('galleta'))).toEqual(refused('not_needed'));
  });

  it('E04-REQ-34, example 8: `cometa` takes happiness from 100 to 7200, for 720 of energy', () => {
    const start = sad(stats(5000, 5000, 100, 7200));
    expect(apply(start, 'play', use('cometa'))).toEqual({
      ok: true,
      state: { ...start, ...stats(5000, 5000, 7200, 6480), wellbeing: 'well', sadSince: null },
      transitions: [],
    });
  });

  it('E04-REQ-36, example 9: `tirita` raises only what is under 4320', () => {
    const start = sick(stats(0, 5000, 0, 0));
    expect(apply(start, 'heal', use('tirita'))).toEqual({
      ok: true,
      state: { ...start, ...stats(4320, 5000, 4320, 4320), wellbeing: 'well' },
      transitions: [recovered()],
    });
  });

  it('E04-REQ-31, example 10: `pelota` with `feed` is wrong_item', () => {
    expect(apply(baby(stats(1000, 5000, 5000, 5000)), 'feed', use('pelota'))).toEqual(
      refused('wrong_item'),
    );
  });
});

describe('each of the nine items', () => {
  /** From 1500 in all four, and energy enough to play. */
  const LITTLE = stats(1500, 1500, 1500, 3000);

  it('the table names the nine of the content', () => {
    expect(items.map(({ id }) => id)).toEqual(NINE);
  });

  it.each<[Id, ReturnType<typeof stats>]>([
    ['baya', stats(5820, 1500, 1500, 3000)],
    ['galleta', stats(4380, 1500, 2940, 3000)],
    ['sopa', stats(7200, 1500, 1500, 3000)],
    ['pelota', stats(1500, 1500, 5820, 2280)],
    ['peonza', stats(1500, 1500, 4380, 3000)],
    ['cometa', stats(1500, 1500, 7200, 2280)],
  ])('E04-REQ-33, E04-REQ-34: `%s` takes the place of the basic effect', (id, expected) => {
    for (const make of [baby, adult]) {
      const start = make(LITTLE);
      expect(apply(start, actionFor(id), use(id)), start.stage).toEqual({
        ok: true,
        state: { ...start, ...expected },
        transitions: [],
      });
    }
  });

  it.each([
    ['tirita', 4320],
    ['jarabe', 5760],
    ['infusion', 7200],
  ] as const)('E04-REQ-36: `%s` raises to %i, and what is over it stays', (id, floor) => {
    const start = sick(stats(0, floor - 1, floor, Math.min(floor + 1, 7200)));
    expect(apply(start, 'heal', use(id))).toEqual({
      ok: true,
      state: {
        ...start,
        ...stats(floor, floor, floor, Math.min(floor + 1, 7200)),
        wellbeing: 'well',
      },
      transitions: [recovered()],
    });
  });

  it.each(NINE)('E04-REQ-33, E04-REQ-34, E04-REQ-36: `%s` never goes over 7200', (id) => {
    const action = actionFor(id);
    const start =
      action === 'heal' ? sick(stats(7200, 0, 7200, 0)) : baby(stats(5760, 7200, 5760, 7200));
    const result = apply(start, action, use(id));
    if (!result.ok) throw new Error(`refused: ${result.reason}`);
    for (const value of Object.values(statsOf(result.state))) {
      expect(value).toBeLessThanOrEqual(7200);
    }
  });
});

describe('any figure, and not only those of the content', () => {
  it('E04-REQ-33: a food without `happiness` leaves it as it was', () => {
    const start = baby(stats(1500, 3000, 3000, 3000));
    expect(apply(start, 'feed', { kind: 'food', effect: { food: 3001 } })).toMatchObject({
      ok: true,
      state: stats(4501, 3000, 3000, 3000),
    });
  });

  it('E04-REQ-34: the cost is that of the toy, and the condition that of the basic play', () => {
    const toy = (energyCost: number): ItemUse => ({
      kind: 'toy',
      effect: { happiness: 3000, energyCost },
    });
    const start = baby(stats(3000, 3000, 3000, 2161));
    expect(apply(start, 'play', toy(100))).toMatchObject({
      ok: true,
      state: stats(3000, 3000, 6000, 2061),
    });
    // 2160 − 100 would be enough: the basic cost is what counts.
    expect(apply(baby(stats(3000, 3000, 3000, 2160)), 'play', toy(100))).toEqual(
      refused('too_tired'),
    );
  });

  it('E04-REQ-36: a floor over the scale stops at 7200', () => {
    const item: ItemUse = { kind: 'medicine', effect: { healFloor: 9000 } };
    expect(apply(sick(stats(0, 0, 0, 0)), 'heal', item)).toMatchObject({
      ok: true,
      state: stats(7200, 7200, 7200, 7200),
    });
  });
});

describe('the wellbeing after an item', () => {
  it('E04-REQ-33: a `galleta` that takes food and happiness out of low leaves it well', () => {
    const start = sad(stats(1440, 3000, 1, 3000));
    expect(apply(start, 'feed', use('galleta'))).toMatchObject({
      ok: true,
      state: { ...stats(4320, 3000, 1441, 3000), wellbeing: 'well', sadSince: null },
      transitions: [],
    });
  });

  it('E04-REQ-33: it is settled once, with both already raised', () => {
    // A `well` state with low stats is one no rule leaves: settling twice would say it got sad.
    const start = baby(stats(100, 3000, 100, 3000));
    expect(apply(start, 'feed', use('galleta'))).toMatchObject({
      ok: true,
      state: { wellbeing: 'well', sadSince: null },
      transitions: [],
    });
  });

  it.each(['baya', 'pelota'] as const)(
    'E04-REQ-33, E04-REQ-34: with another stat low, `%s` leaves it sad since the same instant',
    (id) => {
      const start = sad(stats(1000, 100, 1000, 3000));
      expect(apply(start, actionFor(id), use(id))).toMatchObject({
        ok: true,
        state: { wellbeing: 'sad', sadSince: at(-100) },
        transitions: [],
      });
    },
  );

  it.each(['baya', 'galleta', 'sopa'] as const)(
    'E04-REQ-32: a sick one takes `%s`, its stats go up and it is still sick',
    (id) => {
      const start = sick(stats(0, 0, 0, 0));
      const { food, happiness = 0 } = use(id).effect as { food: number; happiness?: number };
      expect(apply(start, 'feed', use(id))).toEqual({
        ok: true,
        state: { ...start, food, happiness },
        transitions: [],
      });
    },
  );

  it.each(['tirita', 'jarabe', 'infusion'] as const)(
    'E04-REQ-36: `%s` heals one that is asleep, and it goes on sleeping',
    (id) => {
      const start = sick({ ...stats(0, 0, 0, 0), asleep: true });
      expect(apply(start, 'heal', use(id))).toMatchObject({
        ok: true,
        state: { asleep: true, wellbeing: 'well', sadSince: null },
        transitions: [recovered()],
      });
    },
  );

  it.each([
    ['now after lastUpdatedAt', at(0, 30_000), at(0, 30_000)],
    ['now before lastUpdatedAt', at(-10), L],
  ])('E04-REQ-36: `recovered` is at the later instant, %s', (_name, now, occurredAt) => {
    const result = apply(sick(stats(0, 0, 0, 0)), 'heal', use('jarabe'), now);
    expect(result).toMatchObject({ transitions: [recovered(occurredAt)] });
    expect(result).toMatchObject({ state: { lastUpdatedAt: L } });
  });
});

describe('the item is not for that action', () => {
  const pairs = NINE.flatMap((id) =>
    ACTIONS.filter((action) => action !== actionFor(id)).map((action) => [id, action] as const),
  );

  it.each(pairs)('E04-REQ-31: `%s` with `%s` is wrong_item, before every other reason', (...of) => {
    const [id, action] = of;
    for (const state of [
      baby(stats(3000, 3000, 3000, 3000)),
      baby(),
      egg(),
      egg({ warmth: 5 }),
      baby({ asleep: true }),
      sick(stats(0, 0, 0, 0)),
      sick({ asleep: true }),
      baby(stats(3000, 3000, 3000, 0)),
    ]) {
      expect(apply(state, action, use(id)), JSON.stringify(state)).toEqual(refused('wrong_item'));
    }
  });
});

describe('with one that rests (D-E05-14)', () => {
  const resting = (changes: Partial<CareState> = {}): CareState =>
    adult({ ...stats(1000, 3000, 1000, 3000), restedAt: L, ...changes });

  it.each(NINE)('E05-REQ-06: `%s` with its own action is refused with `resting`', (id) => {
    for (const state of [
      resting(),
      resting({ asleep: true }),
      resting({ food: 0, wellbeing: 'sick' }),
      resting(stats(7200, 7200, 7200, 7200)),
    ]) {
      expect(apply(state, actionFor(id), use(id))).toEqual(refused('resting'));
    }
  });

  it.each(NINE)('E05-REQ-06: `%s` with any other action is wrong_item before `resting`', (id) => {
    for (const action of ACTIONS.filter((one) => one !== actionFor(id))) {
      expect(apply(resting(), action, use(id)), action).toEqual(refused('wrong_item'));
    }
  });
});

describe('the table of cases', () => {
  const each = (kind: ItemUse['kind']) => NINE.filter((id) => use(id).kind === kind);
  const FOOD = each('food');
  const TOYS = each('toy');
  const MEDICINES = each('medicine');

  it.each<[string, readonly Id[], CareState, string]>([
    ['a medicine when it is well', MEDICINES, baby(stats(3000, 3000, 3000, 3000)), 'not_sick'],
    ['a medicine when it is sad', MEDICINES, sad(stats(0, 3000, 3000, 3000)), 'not_sick'],
    ['a medicine when asleep and well', MEDICINES, baby({ asleep: true }), 'not_sick'],
    ['a food when it is asleep', FOOD, baby({ food: 0, asleep: true }), 'asleep'],
    ['a toy when it is asleep', TOYS, baby({ happiness: 0, asleep: true }), 'asleep'],
    ['a toy when asleep and sick', TOYS, sick({ happiness: 0, asleep: true }), 'asleep'],
    ['a toy when it is sick', TOYS, sick(stats(0, 0, 0, 7200)), 'sick'],
    ['a food with food at 5761', FOOD, baby(stats(5761, 0, 0, 0)), 'not_needed'],
    ['a toy with happiness at 5761', TOYS, baby(stats(0, 0, 5761, 7200)), 'not_needed'],
    ['a toy, happy and tired', TOYS, baby(stats(0, 0, 5761, 0)), 'not_needed'],
    ['a toy with energy at 2160', TOYS, baby(stats(3000, 3000, 3000, 2160)), 'too_tired'],
    ['any on an egg', NINE, egg(), 'egg'],
    ['any on an egg about to hatch', NINE, egg({ warmth: 5 }), 'egg'],
  ])('E04-REQ-32, E04-REQ-35: %s is refused', (_name, ids, state, reason) => {
    for (const id of ids) {
      expect(apply(state, actionFor(id), use(id)), id).toEqual(refused(reason));
    }
  });
});

describe.each(SEEDS)('seed %i', (seed) => {
  it('E04-REQ-32: an item never changes whether the care can be done, nor the reason', () => {
    const random = seeded(seed);
    for (let i = 0; i < 1500; i += 1) {
      const state = randomState(random, { stages: ['baby', 'adult', 'baby', 'egg'] });
      const now = state.lastUpdatedAt + random.int(-1000, 1000);
      const id = random.pick(NINE);
      const action = actionFor(id);
      const answer = referenceAnswer(state, action, now, musguin, care);

      const result = apply(state, action, use(id), now);

      expect(result.ok ? 'ok' : result.reason, JSON.stringify({ state, id })).toBe(answer);
    }
  });

  it('E04-REQ-33, E04-REQ-34, E04-REQ-36: it is the basic care with the figures of the item', () => {
    const random = seeded(seed);
    for (let i = 0; i < 1500; i += 1) {
      const state = randomState(random);
      const now = state.lastUpdatedAt + random.int(-1000, 1000);
      const item = use(random.pick(NINE));
      const action = ACTION_OF[item.kind];
      const basic = referenceApply(state, action, now, musguin, care);

      const result = apply(state, action, item, now);

      if (!basic.ok || !result.ok) {
        expect(result).toEqual(basic);
        continue;
      }
      const expected = { ...statsOf(state) };
      if (item.kind === 'food') {
        expected.food += item.effect.food;
        expected.happiness += item.effect.happiness ?? 0;
      }
      if (item.kind === 'toy') {
        expected.happiness += item.effect.happiness;
        expected.energy -= item.effect.energyCost;
      }
      for (const name of STAT_NAMES) {
        if (item.kind === 'medicine') {
          expected[name] = Math.max(expected[name], item.effect.healFloor);
        }
        expected[name] = Math.min(expected[name], care.statMax);
      }
      expect(statsOf(result.state), JSON.stringify({ state, item })).toEqual(expected);
      const { asleep, stage, warmth, lastWarmedAt, growthMinutes, lastUpdatedAt } = state;
      expect(result.state).toMatchObject({
        asleep,
        stage,
        warmth,
        lastWarmedAt,
        growthMinutes,
        lastUpdatedAt,
      });
    }
  });

  it('E04-REQ-47, E04-REQ-53: without an item, or with it `undefined`, every care is as before', () => {
    const random = seeded(seed);
    for (let i = 0; i < 1500; i += 1) {
      const state = deepFreeze(
        randomState(random, { stages: ['baby', 'adult', 'baby', 'adult', 'egg'] }),
      );
      const now = state.lastUpdatedAt + random.int(-1000, 1000);
      const action = random.pick(ACTIONS);
      const expected = referenceApply(state, action, now, musguin, care);

      expect(applyCare(state, action, { by: 'owner', now }, musguin, care)).toEqual(expected);
      // Deliberate: the type may not allow a key that is there and `undefined`.
      const ctx = { by: 'owner', now, item: undefined } as unknown as { by: 'owner'; now: number };
      expect(applyCare(state, action, ctx, musguin, care)).toEqual(expected);
    }
  });
});

describe('what an item leaves alone', () => {
  it('E04-REQ-32: `availableActions` says the same, whatever the figures of the items', () => {
    const state = baby(stats(3000, 7000, 3000, 2000));
    expect(availableActions(deepFreeze(state), L, musguin, care)).toMatchObject({
      feed: 'ok',
      play: 'too_tired',
      heal: 'not_sick',
    });
  });

  it('E04-REQ-37: a refusal says only its reason: no state and no transition', () => {
    for (const id of NINE) {
      const result = apply(egg(), actionFor(id), use(id));
      expect(Object.keys(result).sort(), id).toEqual(['ok', 'reason']);
    }
  });
});
