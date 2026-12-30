/**
 * An item that somebody else gives (story 6.3): R65 to R69 of `apps/api/test/CONTRACTS-6.3.md` and
 * example F of the design. The toy, which goes to its owner, is in `apps/api/test/social/gift.test.ts`.
 */
import { items } from '@caromagotchi/content/data';
import { describe, expect, it } from 'vitest';
import {
  advance,
  applyCare,
  availableHelps,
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
  MINUTE,
  musguin,
  stats,
} from './support/fixtures';
import { randomCare, randomResting, randomSpecies, randomState } from './support/generate';
import { SEEDS, seeded } from './support/random';
import {
  HELPS,
  referenceAdvance,
  referenceApply,
  referenceGift,
  relativeCap,
} from './support/reference';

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
  return { kind: found.kind, effect: found.effect } as ItemUse;
}
const FOOD = NINE.filter((id) => use(id).kind === 'food');
const MEDICINES = NINE.filter((id) => use(id).kind === 'medicine');
const TOYS = NINE.filter((id) => use(id).kind === 'toy');

type GiftAction = 'feed' | 'heal';
const actionFor = (item: ItemUse): GiftAction => (item.kind === 'medicine' ? 'heal' : 'feed');

const giveWith = (state: CareState, action: GiftAction, item: ItemUse, now = L): CareResult =>
  applyCare(
    deepFreeze(state),
    action,
    deepFreeze({ by: 'relative' as const, now, item }),
    musguin,
    care,
  );
const give = (state: CareState, id: Id, now = L) =>
  giveWith(state, actionFor(use(id)), use(id), now);

const refused = (reason: string) => ({ ok: false, reason });
const recovered = (occurredAt = L) => [{ type: 'carogotchi.recovered', occurredAt, by: 'gift' }];

const EMPTY = stats(0, 0, 0, 0);
const sick = (changes: Partial<CareState> = {}) =>
  baby({ ...EMPTY, wellbeing: 'sick', ...changes });
const sad = (changes: Partial<CareState> = {}) =>
  baby({ wellbeing: 'sad', sadSince: at(-60), ...changes });

it('the nine of the content, three of each kind', () => {
  expect(items.map(({ id }) => id)).toEqual(NINE);
  expect([FOOD, TOYS, MEDICINES].map(({ length }) => length)).toEqual([3, 3, 3]);
});

describe('example F of the design', () => {
  it('E06-REQ-64: 1, a `tirita` raises only what is below 4320, and forgets the helps', () => {
    const start = sick({ hygiene: 5000, sickHelpCount: 2 });
    expect(give(start, 'tirita')).toStrictEqual({
      ok: true,
      state: { ...start, ...stats(4320, 5000, 4320, 4320), wellbeing: 'well', sickHelpCount: 0 },
      transitions: recovered(),
    });
  });

  it('E06-REQ-64: 2, asleep it is healed too, and goes on sleeping', () => {
    const start = sick({ asleep: true });
    expect(give(start, 'tirita')).toStrictEqual({
      ok: true,
      state: { ...start, ...stats(4320, 4320, 4320, 4320), wellbeing: 'well' },
      transitions: recovered(),
    });
  });

  it('E06-REQ-66: 3, that same one takes no food', () => {
    expect(give(sick({ asleep: true }), 'baya')).toStrictEqual(refused('asleep'));
  });

  it('E06-REQ-63: 4, a `baya` to one that is sick: still sick, and with the same count', () => {
    const start = sick({ sickHelpCount: 1 });
    expect(give(start, 'baya')).toStrictEqual({
      ok: true,
      state: { ...start, food: 4320 },
      transitions: [],
    });
  });

  it('E06-REQ-63 (R127): 5, a `galleta` stops at 5760, and lowers nothing that is over it', () => {
    const start = sick({ ...stats(5759, 0, 6000, 0), sickHelpCount: 2 });
    expect(give(start, 'galleta')).toStrictEqual({
      ok: true,
      state: { ...start, ...stats(5760, 0, 6000, 0) },
      transitions: [],
    });
  });

  it('E06-REQ-66: 6, a `baya` with five segments is not needed', () => {
    expect(give(sad(stats(7000, 1000, 5000, 5000)), 'baya')).toStrictEqual(refused('not_needed'));
  });

  it('E06-REQ-66: 7, a `tirita` to one that is well', () => {
    expect(give(baby(), 'tirita')).toStrictEqual(refused('not_sick'));
  });

  it('E06-REQ-66: 8, an egg takes neither food nor medicine', () => {
    for (const id of [...FOOD, ...MEDICINES]) {
      expect(give(egg(), id), id).toStrictEqual(refused('egg'));
    }
  });

  it('E06-REQ-66: 9, nor does one that is sick need food with five segments (D-E06-11)', () => {
    expect(give(sick({ food: 7000 }), 'baya')).toStrictEqual(refused('not_needed'));
  });
});

describe('food (R66, R67)', () => {
  it.each([
    ['baya', 4320, 0],
    ['galleta', 2880, 1440],
    ['sopa', 7200, 0],
  ] as const)(
    'E06-REQ-63: `%s` adds %i of food and %i of happiness, and nothing else',
    (id, food, happiness) => {
      for (const make of [baby, adult]) {
        const start = make({ ...stats(1500, 1500, 1500, 1500), growthMinutes: 77 });
        expect(give(start, id), start.stage).toStrictEqual({
          ok: true,
          state: { ...start, food: Math.min(5760, 1500 + food), happiness: 1500 + happiness },
          transitions: [],
        });
      }
    },
  );

  it.each(FOOD)(
    'E06-REQ-63, E06-REQ-66 (R127): `%s` fits with 5759 and not with 5760, sick or not',
    (id) => {
      for (const make of [baby, adult, sick]) {
        const start = make(stats(5759, 5000, 5000, 5000));
        const result = give(start, id);
        expect(result).toMatchObject({ ok: true, state: { food: 5760 } });
        for (const food of [5760, 5761, 7199, 7200]) {
          expect(give({ ...start, food }, id), String(food)).toStrictEqual(refused('not_needed'));
        }
      }
    },
  );

  it.each([0, 1, 2])(
    'E06-REQ-63 (R67): with %i helps it neither counts as one nor heals',
    (sickHelpCount) => {
      for (const id of FOOD) {
        let state = sick({ sickHelpCount });
        for (let given = 0; given < 4; given += 1) {
          const result = give({ ...state, food: 0 }, id);
          if (!result.ok) throw new Error(result.reason);
          expect(result.transitions).toEqual([]);
          expect(result.state).toMatchObject({ wellbeing: 'sick', sickHelpCount });
          state = result.state;
        }
      }
    },
  );

  it('E06-REQ-63 (R67): without any low stat it is well at once, and that is no recovery', () => {
    const start = sad(stats(1000, 1441, 5000, 5000));
    expect(give(start, 'baya')).toStrictEqual({
      ok: true,
      state: { ...start, food: 5320, wellbeing: 'well', sadSince: null },
      transitions: [],
    });
    // The happiness of a `galleta` counts too.
    expect(give(sad(stats(1000, 5000, 1, 5000)), 'galleta')).toMatchObject({
      state: { happiness: 1441, wellbeing: 'well', sadSince: null },
    });
  });

  it('E06-REQ-63 (R67): with another one low it goes on sad since the same instant', () => {
    const start = sad(stats(1000, 1440, 5000, 5000));
    expect(give(start, 'baya')).toStrictEqual({
      ok: true,
      state: { ...start, food: 5320 },
      transitions: [],
    });
  });

  it('E06-REQ-66 (R66): the first of its reasons, in order', () => {
    const cases = [
      ['resting', adult({ restedAt: L, asleep: true })],
      ['resting', adult({ ...EMPTY, wellbeing: 'sick', restedAt: L })],
      ['egg', egg({ asleep: true })],
      ['egg', egg(EMPTY)],
      ['asleep', baby({ asleep: true })],
      ['asleep', sick({ asleep: true, food: 7200 })],
      ['asleep', sad({ ...EMPTY, asleep: true })],
      ['not_needed', baby()],
    ] as const;
    for (const id of FOOD) {
      for (const [reason, state] of cases) {
        expect(give(state, id), `${id}: ${reason}`).toStrictEqual(refused(reason));
      }
    }
  });
});

describe('medicine (R68)', () => {
  it.each([
    ['tirita', 4320],
    ['jarabe', 5760],
    ['infusion', 7200],
  ] as const)(
    'E06-REQ-64: `%s` raises to %i what is below, and leaves what is over',
    (id, floor) => {
      for (const asleep of [false, true]) {
        for (const sickHelpCount of [0, 1, 2]) {
          const over = Math.min(floor + 1, 7200);
          const start = sick({ ...stats(0, floor - 1, floor, over), asleep, sickHelpCount });
          expect(give(start, id)).toStrictEqual({
            ok: true,
            state: {
              ...start,
              ...stats(floor, floor, floor, over),
              wellbeing: 'well',
              sadSince: null,
              sickHelpCount: 0,
            },
            transitions: recovered(),
          });
        }
      }
    },
  );

  it('E06-REQ-64: with every meter full it heals all the same', () => {
    const start = sick(stats(7200, 7200, 7200, 7200));
    for (const id of MEDICINES) {
      expect(give(start, id)).toMatchObject({ ok: true, transitions: recovered() });
    }
  });

  it.each([
    ['later', at(5, 321), at(5, 321)],
    ['the same instant', L, L],
    ['a clock that is behind', at(-3), L],
  ])('E06-REQ-64 (R68): happens at the later of both instants: %s', (_, now, occurredAt) => {
    const result = give(sick(), 'jarabe', now);
    expect(result).toMatchObject({ ok: true, transitions: recovered(occurredAt) });
    expect(result).toMatchObject({ state: { lastUpdatedAt: L } });
  });

  it('E06-REQ-66 (R68): the first of its reasons, in order; sleep is none of them', () => {
    const cases = [
      ['resting', adult({ ...EMPTY, wellbeing: 'sick', restedAt: L })],
      ['resting', adult({ restedAt: L })],
      ['egg', egg()],
      ['not_sick', baby({ asleep: true })],
      ['not_sick', sad(EMPTY)],
      ['not_sick', sad({ ...EMPTY, asleep: true })],
    ] as const;
    for (const id of MEDICINES) {
      for (const [reason, state] of cases) {
        expect(give(state, id), `${id}: ${reason}`).toStrictEqual(refused(reason));
      }
    }
  });
});

describe('the item is not for that action (R65)', () => {
  const PAIRS = NINE.flatMap((id) =>
    (['feed', 'heal'] as const)
      .filter((action) => use(id).kind === 'toy' || actionFor(use(id)) !== action)
      .map((action) => [id, action] as const),
  );

  it.each(PAIRS)(
    'E06-REQ-63 to E06-REQ-65: `%s` with «%s» is wrong_item before any other reason',
    (id, action) => {
      for (const state of [
        baby(),
        baby(stats(3000, 3000, 3000, 3000)),
        baby({ asleep: true }),
        sick(),
        sick({ asleep: true }),
        egg(),
        adult({ restedAt: L }),
        adult({ ...EMPTY, wellbeing: 'sick', restedAt: L }),
      ]) {
        expect(giveWith(state, action, use(id))).toStrictEqual(refused('wrong_item'));
      }
    },
  );
});

it('E06-REQ-65 (R65): a toy does not go with «play» either', () => {
  // Deliberate: the types already refuse it.
  const play = 'play' as unknown as GiftAction;
  for (const id of TOYS) {
    for (const state of [
      baby(stats(3000, 3000, 3000, 7000)),
      sick(),
      egg(),
      adult({ restedAt: L }),
    ]) {
      expect(giveWith(state, play, use(id)), id).toStrictEqual(refused('wrong_item'));
    }
  }
});

it('E06-REQ-63, E06-REQ-64: the figures are those of the item, whatever they are', () => {
  const food: ItemUse = { kind: 'food', effect: { food: 11 } };
  expect(giveWith(baby(stats(2000, 2000, 2000, 2000)), 'feed', food)).toMatchObject({
    state: stats(2011, 2000, 2000, 2000),
  });
  const medicine: ItemUse = { kind: 'medicine', effect: { healFloor: 9000 } };
  expect(giveWith(sick(), 'heal', medicine)).toMatchObject({
    state: stats(7200, 7200, 7200, 7200),
  });
});

it('E06-REQ-64: healed by a gift, it falls sick again from 0 and needs three helps', () => {
  const healed = give(sick({ sickHelpCount: 2 }), 'tirita');
  if (!healed.ok) throw new Error(healed.reason);
  const again = advance(deepFreeze(healed.state), at(20_000), musguin, care);
  expect(again.state).toMatchObject({ wellbeing: 'sick', sickHelpCount: 0 });
});

describe.each(SEEDS)('any state (seed %i)', (seed) => {
  it('E06-REQ-63, E06-REQ-64, E06-REQ-66 (R69, R127): a gift is what the documents say, and what its owner would get up to the cap', () => {
    const random = seeded(seed + 63);
    const outcomes = new Set<string>();
    for (let i = 0; i < 700; i += 1) {
      const rules = i % 4 === 3 ? randomCare(random) : care;
      const species = i % 2 ? randomSpecies(random) : musguin;
      const stages = ['egg', 'baby', 'adult', 'baby'] as const;
      const saved =
        i % 6 === 0 ? randomResting(random, { rules }) : randomState(random, { rules, stages });
      // As the API calls it: always after `advance`, and here after a minute at least.
      const now = saved.lastUpdatedAt + random.int(1, 4000) * MINUTE + random.int(0, 59_999);
      const state = deepFreeze(referenceAdvance(saved, now, species, rules).state);
      for (const id of NINE) {
        for (const action of ['feed', 'heal'] as const) {
          const item = use(id);
          const context = JSON.stringify({ id, action, now, state, rules });
          const found = applyCare(state, action, { by: 'relative', now, item }, species, rules);
          expect(found, context).toStrictEqual(referenceGift(state, action, item, now, rules));

          const own = applyCare(state, action, { by: 'owner', now, item }, species, rules);
          const cap = relativeCap(rules);
          outcomes.add(found.ok ? 'ok' : found.reason);
          if (item.kind === 'food' && own.ok && state.food === cap) {
            expect(found, context).toEqual(refused('not_needed'));
            continue;
          }
          expect(found.ok ? 'ok' : found.reason, context).toBe(own.ok ? 'ok' : own.reason);
          if (!found.ok || !own.ok) continue;
          if (item.kind === 'food') {
            const held = (stat: 'food' | 'happiness') =>
              Math.min(own.state[stat], Math.max(state[stat], cap));
            expect(found.state, context).toMatchObject({
              food: held('food'),
              hygiene: own.state.hygiene,
              happiness: held('happiness'),
              energy: own.state.energy,
            });
            continue;
          }
          expect(found.state, context).toStrictEqual(own.state);
          expect(
            found.transitions.map((one) => ('by' in one ? { ...one, by: 'owner' } : one)),
            context,
          ).toStrictEqual(own.transitions);
        }
      }
    }
    expect([...outcomes].sort()).toEqual(
      ['asleep', 'egg', 'not_needed', 'not_sick', 'ok', 'resting', 'wrong_item'].sort(),
    );
  });

  it('R69: with it, neither the basic care of an owner nor what a help would get has changed', () => {
    const random = seeded(seed + 64);
    for (let i = 0; i < 400; i += 1) {
      const state = deepFreeze(randomState(random, { stages: ['egg', 'baby', 'adult'] }));
      const now = state.lastUpdatedAt + random.int(0, 1000);
      for (const action of ['feed', 'heal'] as const) {
        expect(applyCare(state, action, { by: 'owner', now }, musguin, care)).toEqual(
          referenceApply(state, action, now, musguin, care),
        );
      }
      const can = availableHelps(state, now, musguin, care);
      for (const help of HELPS) {
        const given = applyCare(state, help, { by: 'relative', now, help }, musguin, care);
        expect(given.ok ? 'ok' : given.reason).toBe(can[help]);
      }
    }
  });
});
