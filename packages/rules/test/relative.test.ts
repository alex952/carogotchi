/**
 * The help of somebody else (story 6.2): R1 to R8 of `apps/api/test/CONTRACTS-6.2.md` and the examples
 * A to E and H of the design, with the cap of R127 of `CONTRACTS-6.3.md`. What a help would get, without giving it, is in `helps.test.ts`.
 */
import { items } from '@caromagotchi/content/data';
import { describe, expect, it } from 'vitest';
import {
  advance,
  applyCare,
  availableActions,
  availableHelps,
  type CareAction,
  type CareResult,
  type CareState,
  comeHome,
  evolve,
  type HelpKind,
  type ItemUse,
  rebase,
  rest,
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
import { randomCare, randomResting, randomSpecies, randomState } from './support/generate';
import { SEEDS, seeded } from './support/random';
import {
  HELPS,
  referenceAdvance,
  referenceHelp,
  relativeCap,
  STAT_NAMES,
} from './support/reference';

const helpWith = (state: CareState, help: HelpKind, now = L): CareResult =>
  applyCare(deepFreeze(state), help, { by: 'relative', now, help }, musguin, care);

const asOwner = (state: CareState, action: CareAction, item?: ItemUse, now = L): CareResult =>
  applyCare(deepFreeze(state), action, { by: 'owner', now, item }, musguin, care);

function accepted(result: CareResult) {
  if (!result.ok) throw new Error(`refused: ${result.reason}`);
  return result;
}

/** The same one with what time has done to it until `now`. */
const later = (state: CareState, now: number) => advance(deepFreeze(state), now, musguin, care);

const EMPTY = stats(0, 0, 0, 0);
const sick = (changes: Partial<CareState> = {}) =>
  baby({ ...EMPTY, wellbeing: 'sick', ...changes });
const sad = (changes: Partial<CareState> = {}) =>
  baby({ wellbeing: 'sad', sadSince: at(-60), ...changes });
const healedAt = (occurredAt: number) => [
  { type: 'carogotchi.recovered', occurredAt, by: 'help' as const },
];

const OF_KIND = [
  ['feed', 'food', 2880],
  ['clean', 'hygiene', 4320],
  ['cheer', 'happiness', 2880],
] as const;

describe('the examples of the design', () => {
  it('E06-REQ-33, E06-REQ-58: A, three helps heal one with nothing left', () => {
    const start = sick();

    const first = accepted(helpWith(start, 'feed'));
    expect(first).toStrictEqual({
      ok: true,
      state: { ...start, ...stats(2880, 0, 0, 0), sickHelpCount: 1 },
      transitions: [],
    });
    const second = accepted(helpWith(first.state, 'clean'));
    expect(second).toStrictEqual({
      ok: true,
      state: { ...start, ...stats(2880, 4320, 0, 0), sickHelpCount: 2 },
      transitions: [],
    });
    expect(helpWith(second.state, 'cheer')).toStrictEqual({
      ok: true,
      state: {
        ...start,
        ...stats(2880, 4320, 2880, 2880),
        wellbeing: 'well',
        sadSince: null,
        sickHelpCount: 0,
      },
      transitions: healedAt(L),
    });
  });

  it('E06-REQ-30, E06-REQ-58: B 1, one that is sick is fed with its meter full, and it counts (R127)', () => {
    const start = sick(stats(7000, 5000, 5000, 5000));
    expect(helpWith(start, 'feed')).toStrictEqual({
      ok: true,
      state: { ...start, sickHelpCount: 1 },
      transitions: [],
    });
  });

  it('E06-REQ-29, E06-REQ-58: B 2, and one that is sad is not', () => {
    const start = sad(stats(7000, 1000, 5000, 5000));
    expect(helpWith(start, 'feed')).toStrictEqual({ ok: false, reason: 'not_needed' });
  });

  it('E06-REQ-35: B 3, without any low stat it is well at once, and that is no recovery', () => {
    const start = sad(stats(1000, 5000, 6000, 5000));
    expect(helpWith(start, 'feed')).toStrictEqual({
      ok: true,
      state: { ...start, food: 3880, wellbeing: 'well', sadSince: null },
      transitions: [],
    });
  });

  it('E06-REQ-27: B 4, one that is sick is cheered, and its energy is not spent', () => {
    const start = sick(stats(100, 100, 100, 500));
    expect(helpWith(start, 'cheer')).toStrictEqual({
      ok: true,
      state: { ...start, happiness: 2980, sickHelpCount: 1 },
      transitions: [],
    });
  });

  it('E06-REQ-32: C, the count does not expire from one day to another', () => {
    const first = accepted(helpWith(sick(), 'feed')).state;
    expect(first).toMatchObject({ ...stats(2880, 0, 0, 0), sickHelpCount: 1 });

    const day2 = later(first, at(1440));
    expect(day2).toMatchObject({
      state: { ...EMPTY, wellbeing: 'sick', sickHelpCount: 1 },
      transitions: [],
    });
    const second = accepted(helpWith(day2.state, 'clean', at(1440))).state;
    expect(second).toMatchObject({ ...stats(0, 4320, 0, 0), sickHelpCount: 2 });

    const day3 = later(second, at(2880)).state;
    expect(day3).toMatchObject({ ...stats(0, 1440, 0, 0), wellbeing: 'sick', sickHelpCount: 2 });
    expect(helpWith(day3, 'cheer', at(2880))).toMatchObject({
      state: { ...stats(2880, 2880, 2880, 2880), wellbeing: 'well', sickHelpCount: 0 },
      transitions: healedAt(at(2880)),
    });
  });

  it('E06-REQ-34: D, healed by its owner with two helps, it falls sick again from 0', () => {
    const healed = accepted(asOwner(sick({ sickHelpCount: 2 }), 'heal'));
    expect(healed.state).toMatchObject({
      ...stats(2880, 2880, 2880, 2880),
      wellbeing: 'well',
      sickHelpCount: 0,
    });
    expect(healed.transitions).toEqual([
      { type: 'carogotchi.recovered', occurredAt: L, by: 'owner' },
    ]);

    const again = later(healed.state, at(1920));
    expect(again.transitions).toMatchObject([
      { type: 'carogotchi.became_sad', occurredAt: at(480) },
      { type: 'carogotchi.became_sick', occurredAt: at(1920) },
    ]);
    expect(again.state).toMatchObject({ wellbeing: 'sick', sickHelpCount: 0 });
    expect(accepted(helpWith(again.state, 'feed', at(1920))).state).toMatchObject({
      food: 2880,
      wellbeing: 'sick',
      sickHelpCount: 1,
    });
  });

  it('E06-REQ-32, E06-REQ-35: E, the one who comes second feeds one that is well', () => {
    const healed = accepted(helpWith(sick({ sickHelpCount: 2 }), 'feed'));
    expect(healed.state).toMatchObject({ ...stats(2880, 2880, 2880, 2880), sickHelpCount: 0 });

    expect(helpWith(healed.state, 'feed')).toStrictEqual({
      ok: true,
      state: { ...healed.state, food: 5760 },
      transitions: [],
    });
    // A third one no longer fits, but its owner does (R127).
    const capped = { ...healed.state, food: 5760 };
    expect(helpWith(capped, 'feed')).toStrictEqual({ ok: false, reason: 'not_needed' });
    expect(accepted(asOwner(capped, 'feed')).state.food).toBe(7200);
  });

  it('E06-REQ-32, E06-REQ-35: H, a help one minute before it falls sick, and in that minute', () => {
    const start = baby();
    const before = later(start, at(3359)).state;
    expect(before).toMatchObject({ hygiene: 482, wellbeing: 'sad' });
    const helped = accepted(helpWith(before, 'clean', at(3359)));
    expect(helped.state).toMatchObject({
      ...stats(0, 4802, 0, 482),
      wellbeing: 'sad',
      sadSince: at(1920),
      sickHelpCount: 0,
    });
    expect(helped.transitions).toEqual([]);
    const next = later(helped.state, at(3360));
    expect(next.state).toMatchObject({
      ...stats(0, 4800, 0, 480),
      wellbeing: 'sick',
      sickHelpCount: 0,
    });
    expect(next.transitions).toEqual([{ type: 'carogotchi.became_sick', occurredAt: at(3360) }]);

    const without = later(start, at(3360)).state;
    expect(accepted(helpWith(without, 'feed', at(3360))).state).toMatchObject({
      ...stats(2880, 480, 0, 480),
      wellbeing: 'sick',
      sickHelpCount: 1,
    });
  });
});

describe.each(OF_KIND)('«%s»', (help, stat, points) => {
  it(`E06-REQ-27: adds ${points} to ${stat}, up to 5760, and touches nothing else`, () => {
    const start = baby({ ...stats(2000, 2000, 2000, 2000), growthMinutes: 77 });
    expect(helpWith(start, help)).toStrictEqual({
      ok: true,
      state: { ...start, [stat]: Math.min(5760, 2000 + points) },
      transitions: [],
    });
  });

  it('E06-REQ-29 (R127): fits below 5760, up to there, and not from there on', () => {
    const start = baby(stats(7200, 7200, 7200, 7200));
    expect(accepted(helpWith({ ...start, [stat]: 5759 }, help)).state[stat]).toBe(5760);
    for (const value of [5760, 5761, 7199, 7200]) {
      expect(helpWith({ ...start, [stat]: value }, help), `${value}`).toStrictEqual({
        ok: false,
        reason: 'not_needed',
      });
    }
  });

  it.each([5759, 5760, 5761, 7199, 7200])(
    'E06-REQ-30 (R127): one that is sick takes it with %i, it counts and lowers nothing',
    (value) => {
      const start = sick({ ...stats(5000, 5000, 5000, 5000), [stat]: value });
      expect(accepted(helpWith(start, help)).state).toStrictEqual({
        ...start,
        [stat]: Math.max(5760, value),
        sickHelpCount: 1,
      });
    },
  );

  it.each<[string, CareState, string]>([
    ['an egg', egg(), 'egg'],
    ['an egg with nothing', egg({ ...EMPTY, asleep: true }), 'egg'],
    ['one that sleeps', baby({ ...EMPTY, wellbeing: 'sad', sadSince: L, asleep: true }), 'asleep'],
    ['one that sleeps with all full', baby({ asleep: true }), 'asleep'],
    ['one that is sick and sleeps', sick({ asleep: true, sickHelpCount: 2 }), 'asleep'],
    ['one that rests', adult({ ...EMPTY, wellbeing: 'sick', restedAt: L }), 'resting'],
    ['one that rests asleep', adult({ asleep: true, restedAt: L }), 'resting'],
    ['one that is well and full', baby(), 'not_needed'],
  ])('E06-REQ-28, E06-REQ-29: is refused by %s', (_, state, reason) => {
    expect(helpWith(state, help)).toStrictEqual({ ok: false, reason });
  });

  it.each([0, 1, 720, 2160, 2161, 7200])(
    'E06-REQ-27: neither needs nor spends energy, with %i',
    (energy) => {
      for (const start of [sick({ energy }), sad({ ...stats(3000, 3000, 3000, energy) })]) {
        expect(accepted(helpWith(start, help)).state.energy).toBe(energy);
      }
    },
  );

  it('E06-REQ-32, E06-REQ-33: alone, given three times, it heals the third time', () => {
    let state = sick();
    for (const count of [1, 2]) {
      const result = accepted(helpWith(state, help));
      expect(result.transitions).toEqual([]);
      expect(result.state).toMatchObject({ wellbeing: 'sick', sickHelpCount: count });
      state = result.state;
    }
    const healed = accepted(helpWith(state, help));
    expect(healed.transitions).toEqual(healedAt(L));
    expect(healed.state).toStrictEqual({
      ...sick(stats(2880, 2880, 2880, 2880)),
      [stat]: 5760,
      wellbeing: 'well',
    });
  });

  it('E06-REQ-35: one that stays low goes on sad since the same instant', () => {
    const other = stat === 'food' ? 'hygiene' : 'food';
    const start = sad({ ...stats(3000, 3000, 3000, 3000), [stat]: 0, [other]: 1440 });
    expect(helpWith(start, help)).toStrictEqual({
      ok: true,
      state: { ...start, [stat]: points },
      transitions: [],
    });
    // One more point and it is not low any longer.
    expect(accepted(helpWith({ ...start, [other]: 1441 }, help)).state).toMatchObject({
      wellbeing: 'well',
      sadSince: null,
    });
  });
});

describe('the help that heals', () => {
  it('E06-REQ-33: raises to 2880 only what is below, after adding its effect', () => {
    const start = sick({ ...stats(2879, 100, 2880, 6000), sickHelpCount: 2 });
    expect(statsOf(accepted(helpWith(start, 'feed')).state)).toEqual(stats(5759, 2880, 2880, 6000));
    expect(statsOf(accepted(helpWith(start, 'clean')).state)).toEqual(
      stats(2880, 4420, 2880, 6000),
    );
  });

  it.each([
    ['later', at(5, 321), at(5, 321)],
    ['the same instant', L, L],
    ['a clock that is behind', at(-3), L],
  ])('E06-REQ-33 (R6): happens at the later of both instants: %s', (_, now, occurredAt) => {
    const result = accepted(helpWith(sick({ sickHelpCount: 2 }), 'cheer', now));
    expect(result.transitions).toEqual(healedAt(occurredAt));
    expect(result.state.lastUpdatedAt, 'the minutes that are not whole still count').toBe(L);
  });

  it('E06-REQ-33: an adult heals too, and neither stage loses its growth', () => {
    for (const start of [sick({ growthMinutes: 4000 }), adult({ ...sick(), stage: 'adult' })]) {
      const { state } = accepted(helpWith({ ...start, sickHelpCount: 2 }, 'clean'));
      expect(state).toStrictEqual({
        ...start,
        ...stats(2880, 4320, 2880, 2880),
        wellbeing: 'well',
        sickHelpCount: 0,
      });
    }
  });

  it('E06-REQ-33: how many heal is a figure of the content', () => {
    for (const sickHelpsToRecover of [1, 2, 5]) {
      const rules = { ...care, help: { ...care.help, sickHelpsToRecover } };
      let state = sick();
      for (let given = 1; given <= sickHelpsToRecover; given += 1) {
        const ctx = { by: 'relative', now: L, help: 'cheer' } as const;
        state = accepted(applyCare(deepFreeze(state), 'cheer', ctx, musguin, rules)).state;
        expect(state.wellbeing).toBe(given === sickHelpsToRecover ? 'well' : 'sick');
      }
      expect(state.sickHelpCount).toBe(0);
    }
  });
});

describe('what its owner does', () => {
  const MEDICINES = items.filter(({ kind }) => kind === 'medicine');

  it.each([undefined, ...MEDICINES])(
    'E06-REQ-34 (R7): heals with $id and the count is 0',
    (medicine) => {
      const item = medicine && ({ kind: medicine.kind, effect: medicine.effect } as ItemUse);
      for (const sickHelpCount of [0, 1, 2]) {
        for (const asleep of [false, true]) {
          const { state } = accepted(asOwner(sick({ sickHelpCount, asleep }), 'heal', item));
          expect(state).toMatchObject({ wellbeing: 'well', sickHelpCount: 0, asleep });
        }
      }
    },
  );

  it('E06-REQ-34 (R7): there are medicines to heal with', () => {
    expect(MEDICINES.length).toBeGreaterThan(0);
  });

  it.each<[CareAction, Partial<CareState>]>([
    ['feed', {}],
    ['clean', {}],
    ['sleep', {}],
    ['wake', { asleep: true }],
  ])('E06-REQ-34 (R7): «%s» to one that is sick leaves the count', (action, changes) => {
    for (const sickHelpCount of [1, 2]) {
      const { state } = accepted(asOwner(sick({ ...changes, sickHelpCount }), action));
      expect(state).toMatchObject({ wellbeing: 'sick', sickHelpCount });
    }
  });

  it('E06-REQ-34 (R7): food of the backpack leaves the count too', () => {
    const food = items.find(({ kind }) => kind === 'food');
    if (!food) throw new Error('no food in the content');
    const item = { kind: food.kind, effect: food.effect } as ItemUse;
    const { state } = accepted(asOwner(sick({ sickHelpCount: 2 }), 'feed', item));
    expect(state).toMatchObject({ wellbeing: 'sick', sickHelpCount: 2 });
  });

  it('AD-91: cannot cheer, nor does a relative do what is of an owner', () => {
    for (const action of ['play', 'heal', 'sleep', 'wake', 'warm'] as const) {
      expect(() =>
        // Deliberate: the types already refuse it.
        applyCare(
          sick(),
          action as unknown as HelpKind,
          { by: 'relative', now: L, help: 'feed' },
          musguin,
          care,
        ),
      ).toThrow();
    }
  });
});

describe('the count through time', () => {
  it('E06-REQ-31 (R8): time, a rest, coming home and a return keep it', () => {
    const start = adult({ ...sick(), stage: 'adult', sickHelpCount: 2 });
    expect(later(start, at(100_000)).state.sickHelpCount).toBe(2);
    expect(rebase(deepFreeze(start), 7 * MINUTE).sickHelpCount).toBe(2);

    const resting = rest(deepFreeze(start), at(500), musguin, care);
    if (!resting.ok) throw new Error(resting.reason);
    expect(resting.state).toMatchObject({ wellbeing: 'sick', sickHelpCount: 2 });
    const home = comeHome(deepFreeze(resting.state), at(9000));
    if (!home.ok) throw new Error(home.reason);
    expect(home.state).toMatchObject({ wellbeing: 'sick', sickHelpCount: 2 });
    // The next help is the third one.
    expect(accepted(helpWith(home.state, 'feed', at(9000))).state.wellbeing).toBe('well');
  });

  it('E06-REQ-34 (R60): falling sick does not touch it: only a cure does', () => {
    // No rule leaves a count on one that is not sick: the state is written by hand.
    const start = sad({ sickHelpCount: 1 });
    const { state, transitions } = later(start, at(100_000));
    expect(transitions).toContainEqual(expect.objectContaining({ type: 'carogotchi.became_sick' }));
    expect(state).toMatchObject({ wellbeing: 'sick', sickHelpCount: 1 });
    expect(accepted(asOwner(state, 'heal')).state.sickHelpCount).toBe(0);
  });

  it('E06-REQ-31: growing keeps it', () => {
    const { minutesWellToEvolve } = musguin.stages.baby;
    const grown = evolve(
      deepFreeze(sick({ growthMinutes: minutesWellToEvolve, sickHelpCount: 1 })),
      L,
      musguin,
      care,
    );
    if (!grown.ok) throw new Error(grown.reason);
    expect(grown.state).toMatchObject({ stage: 'adult', wellbeing: 'sick', sickHelpCount: 1 });
  });
});

it('R1 (PINNED): the action and the help are the same, or it is a fault of the program', () => {
  for (const action of HELPS) {
    for (const help of HELPS.filter((one) => one !== action)) {
      for (const state of [sick(), baby(), egg()]) {
        expect(() =>
          applyCare(state, action, { by: 'relative', now: L, help }, musguin, care),
        ).toThrow();
      }
    }
  }
});

describe.each(SEEDS)('any state (seed %i)', (seed) => {
  it('E06-REQ-27 to E06-REQ-35 (R2): a help is what the documents say, and `availableHelps` tells it', () => {
    const random = seeded(seed + 62);
    const reasons = new Set<string>();
    for (let i = 0; i < 600; i += 1) {
      const rules = i % 4 === 3 ? randomCare(random) : care;
      const species = i % 2 ? randomSpecies(random) : musguin;
      const stages = ['egg', 'baby', 'adult', 'baby'] as const;
      const saved =
        i % 6 === 0 ? randomResting(random, { rules }) : randomState(random, { rules, stages });
      // As the API calls it: always after `advance`.
      const now = saved.lastUpdatedAt + random.int(0, 4000) * MINUTE + random.int(0, MINUTE - 1);
      const state = deepFreeze(referenceAdvance(saved, now, species, rules).state);
      const can = availableHelps(state, now, species, rules);
      for (const help of HELPS) {
        const found = applyCare(state, help, { by: 'relative', now, help }, species, rules);

        const context = JSON.stringify({ help, now, state, rules });
        expect(found, context).toStrictEqual(referenceHelp(state, help, now, rules));
        expect(found.ok ? 'ok' : found.reason, context).toBe(can[help]);
        reasons.add(can[help]);
        if (!found.ok) continue;
        for (const name of STAT_NAMES) {
          expect(found.state[name], context).toBeGreaterThanOrEqual(state[name]);
          expect(found.state[name], context).toBeLessThanOrEqual(
            Math.max(
              state[name],
              relativeCap(rules),
              found.transitions.length ? rules.actions.heal.floor : 0,
            ),
          );
        }
        if (found.state.wellbeing !== 'sick') expect(found.state.sickHelpCount, context).toBe(0);
      }
    }
    // All of them have come out, so that nothing is proved in vain.
    expect([...reasons].sort()).toEqual(['asleep', 'egg', 'not_needed', 'ok', 'resting']);
  });

  it('R127: whatever helps, gifted food and time come, only its owner fills a meter', () => {
    const OWNED = [
      ['food', 'feed'],
      ['hygiene', 'clean'],
      ['happiness', 'play'],
    ] as const;
    const FOOD = items.filter(({ kind }) => kind === 'food');
    const random = seeded(seed + 127);
    let reached = 0;
    expect(care.actions.heal.floor).toBeLessThanOrEqual(relativeCap(care));
    for (let i = 0; i < 150; i += 1) {
      const rules = structuredClone(i % 4 === 3 ? randomCare(random) : care);
      const species = i % 2 ? randomSpecies(random) : musguin;
      const cap = relativeCap(rules);
      // Healing is not held to the cap (R6), and with the content it stays under it.
      rules.actions.heal.floor = Math.min(rules.actions.heal.floor, cap);
      let state: CareState = { ...randomState(random, { rules }), asleep: false };
      /** Those that nobody but its owner, or the state it started from, has filled. */
      const filled = new Set(OWNED.filter(([stat]) => state[stat] > cap).map(([stat]) => stat));
      for (let step = 0; step < 25; step += 1) {
        const now = state.lastUpdatedAt;
        const what = random.int(0, 9);
        if (what < 6) {
          const help = random.pick(HELPS);
          const ctx = { by: 'relative', now, help } as const;
          const result = applyCare(deepFreeze(state), help, ctx, species, rules);
          if (result.ok) state = result.state;
        } else if (what < 8) {
          const { kind, effect } = random.pick(FOOD);
          const item = { kind, effect } as ItemUse;
          const ctx = { by: 'relative', now, item } as const;
          const result = applyCare(deepFreeze(state), 'feed', ctx, species, rules);
          if (result.ok) state = result.state;
        } else if (what === 8) {
          const [stat, action] = random.pick(OWNED);
          const ctx = { by: 'owner', now } as const;
          const result = applyCare(deepFreeze(state), action, ctx, species, rules);
          if (result.ok) {
            state = result.state;
            if (state[stat] > cap) filled.add(stat);
          }
        } else {
          state = advance(
            deepFreeze(state),
            now + random.int(1, 60) * MINUTE,
            species,
            rules,
          ).state;
        }
        const can = availableActions(state, state.lastUpdatedAt, species, rules);
        for (const [stat, action] of OWNED) {
          if (state[stat] <= cap) filled.delete(stat);
          if (filled.has(stat)) continue;
          if (state[stat] === cap) reached += 1;
          const context = JSON.stringify({ i, step, stat, state, rules });
          expect(can[action], context).not.toBe('not_needed');
          // Playing also needs energy, and one that is not sick: neither is the doing of a relative.
          if (action !== 'play') expect(can[action], context).toBe('ok');
        }
      }
    }
    expect(reached, 'the cap was reached').toBeGreaterThan(100);
  });
});
