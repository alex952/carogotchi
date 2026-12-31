/**
 * The rules of a date and of the friendship that it feeds (story 7.1): R133 to R141 of
 * `apps/api/test/CONTRACTS-7.1.md` and the examples of the design of E07. At the end, when an egg is
 * due (story 7.2): R203 and R204 of `CONTRACTS-7.2.md`.
 */
import { friendship } from '@caromagotchi/content/data';
import { describe, expect, it } from 'vitest';
import {
  advance,
  applyCare,
  availableActions,
  type CareRules,
  type CareState,
  type Wellbeing,
} from '../src/care';
import {
  applyDate,
  type DateResult,
  datePoints,
  type FriendshipRules,
  levelOf,
  milestonesReached,
  nextEggAt,
} from '../src/friendship';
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
import { randomCare, randomSpecies, randomState } from './support/generate';
import { SEEDS, seeded } from './support/random';
import { referenceAdvance, relativeCap, STAT_NAMES } from './support/reference';

const rules: FriendshipRules = deepFreeze({ ...friendship });

/** Neither state may be changed: writing on a frozen one throws. */
const go = (own: CareState, partner: CareState, figures = rules, of: CareRules = care) =>
  applyDate(deepFreeze(own), deepFreeze(partner), of, figures);

function accepted(result: DateResult) {
  if (!result.ok) throw new Error(`refused: ${result.reason}`);
  return result;
}
const refused = (reason: string) => ({ ok: false, reason });

const EMPTY = stats(0, 0, 0, 0);
const HALF = stats(5000, 5000, 5000, 5000);
const sick = (changes: Partial<CareState> = {}) =>
  baby({ ...EMPTY, wellbeing: 'sick', ...changes });
const sad = (changes: Partial<CareState> = {}) =>
  baby({ ...HALF, food: 0, wellbeing: 'sad', sadSince: at(-60), ...changes });

/** How many segments of the meter are seen: 0 to 5. */
const segments = (value: number) => Math.ceil(value / care.segment);

describe('the points of a date (R133)', () => {
  it.each<[Wellbeing, number]>([
    ['well', 2],
    ['sad', 1],
    ['sick', 1],
  ])('E07-REQ-02: one that is `%s` gives %i', (wellbeing, points) => {
    expect(datePoints(wellbeing, rules)).toBe(points);
  });

  it('E07-REQ-02: they are figures of the content', () => {
    const others = { ...rules, pointsWell: 4, pointsUnwell: 3 };
    expect((['well', 'sad', 'sick'] as const).map((one) => datePoints(one, others))).toEqual([
      4, 3, 3,
    ]);
  });
});

describe('hearts, milestones and the next egg (R134)', () => {
  it.each([
    // points, levelOf, milestonesReached, nextEggAt
    [0, 0, 0, 20],
    [3, 0, 0, 20],
    [4, 1, 0, 20],
    [7, 1, 0, 20],
    [8, 2, 0, 20],
    [11, 2, 0, 20],
    [12, 3, 0, 20],
    [15, 3, 0, 20],
    [16, 4, 0, 20],
    [19, 4, 0, 20],
    [20, 5, 1, 50],
    [21, 5, 1, 50],
    [49, 5, 1, 50],
    [50, 5, 2, 80],
    [57, 5, 2, 80],
    [79, 5, 2, 80],
    [80, 5, 3, 110],
    [109, 5, 3, 110],
    [110, 5, 4, 140],
  ])('E07-REQ-03 to E07-REQ-05: with %i points', (points, level, milestones, next) => {
    expect(levelOf(points, rules)).toBe(level);
    expect(milestonesReached(points, rules)).toBe(milestones);
    expect(nextEggAt(points, rules)).toBe(next);
  });

  const OTHERS: FriendshipRules = {
    ...rules,
    pointsPerLevel: 7,
    maxLevel: 3,
    firstEggAt: 10,
    eggEvery: 13,
  };
  it.each([
    ['of the content', rules],
    ['others', OTHERS],
  ])(
    'E07-REQ-03 to E07-REQ-05: as their formulas, for every total, with the figures %s',
    (_, of) => {
      for (let points = 0; points <= 400; points += 1) {
        const milestones =
          points < of.firstEggAt ? 0 : 1 + Math.floor((points - of.firstEggAt) / of.eggEvery);
        const text = `${points} points`;
        expect(levelOf(points, of), text).toBe(
          Math.min(of.maxLevel, Math.floor(points / of.pointsPerLevel)),
        );
        expect(milestonesReached(points, of), text).toBe(milestones);
        expect(nextEggAt(points, of), text).toBe(of.firstEggAt + of.eggEvery * milestones);
        expect(nextEggAt(points, of), text).toBeGreaterThan(points);
        // The next one is where one more is reached, and not a point before.
        expect(milestonesReached(nextEggAt(points, of), of), text).toBe(milestones + 1);
        expect(milestonesReached(nextEggAt(points, of) - 1, of), text).toBe(milestones);
      }
    },
  );

  it('E07-REQ-03, E07-REQ-04 (R135): no date goes past two hearts or two milestones at once', () => {
    for (let points = 0; points <= 400; points += 1) {
      for (const wellbeing of ['well', 'sad', 'sick'] as const) {
        const after = points + datePoints(wellbeing, rules);
        for (const count of [levelOf, milestonesReached]) {
          const more = count(after, rules) - count(points, rules);
          expect([0, 1], `${count.name} from ${points} to ${after}`).toContain(more);
        }
      }
    }
  });
});

/**
 * One date after another, as the server counts them (R203, R204): the points that each leaves and the
 * milestone that it gives, which is the next one and never more than one.
 */
function datesOf(points: number, granted: number, visited: readonly Wellbeing[], of = rules) {
  let [total, milestones] = [points, granted];
  return visited.map((wellbeing) => {
    total += datePoints(wellbeing, of);
    const reached = milestonesReached(total, of);
    const isDue = reached > milestones;
    if (isDue) milestones += 1;
    return { points: total, reached, milestone: isDue ? milestones : null };
  });
}

describe('when an egg is due (R203, R204)', () => {
  it.each<[number, number, Wellbeing, number, number, number, number]>([
    // points, milestones granted, the visited one; points, level, milestones reached and the next egg
    [18, 0, 'sad', 19, 4, 0, 20],
    [18, 0, 'sick', 19, 4, 0, 20],
    [18, 0, 'well', 20, 5, 1, 50],
    [19, 0, 'sad', 20, 5, 1, 50],
    [19, 0, 'well', 21, 5, 1, 50],
    [21, 1, 'well', 23, 5, 1, 50],
    [48, 1, 'well', 50, 5, 2, 80],
    [49, 1, 'sick', 50, 5, 2, 80],
    [30, 0, 'well', 32, 5, 1, 50],
    [56, 0, 'well', 58, 5, 2, 80],
  ])(
    'E07-REQ-53: from %i with %i given, and one that is `%s`: %i points',
    (before, granted, visited, points, level, reached, next) => {
      const [date] = datesOf(before, granted, [visited]);

      expect(date).toEqual({
        points,
        reached,
        milestone: reached > granted ? granted + 1 : null,
      });
      expect(levelOf(points, rules)).toBe(level);
      expect(milestonesReached(points, rules)).toBe(reached);
      expect(nextEggAt(points, rules)).toBe(next);
    },
  );

  it('E07-REQ-53: the example of the design: 18, a sad one, and a day later one that is well', () => {
    expect(datesOf(18, 0, ['sad', 'well', 'well'])).toEqual([
      { points: 19, reached: 0, milestone: null },
      { points: 21, reached: 1, milestone: 1 },
      { points: 23, reached: 1, milestone: null },
    ]);
  });

  it('E07-REQ-53: with the content of today no date passes two milestones, from any points', () => {
    for (let points = 0; points <= 5000; points += 1) {
      const before = milestonesReached(points, rules);
      for (const visited of ['well', 'sad', 'sick'] as const) {
        const [date] = datesOf(points, before, [visited]);
        // So nothing is ever overdue: what has been given is what has been reached.
        expect(date?.milestone ?? before, `from ${points}`).toBe(date?.reached);
      }
    }
  });

  it('E07-REQ-54 (R204): with both thresholds at 10, what is overdue comes one by one', () => {
    const tens = { ...rules, firstEggAt: 10, eggEvery: 10 };
    expect(milestonesReached(48, tens)).toBe(4);

    expect(datesOf(48, 1, Array(6).fill('well'), tens)).toEqual([
      { points: 50, reached: 5, milestone: 2 },
      { points: 52, reached: 5, milestone: 3 },
      { points: 54, reached: 5, milestone: 4 },
      { points: 56, reached: 5, milestone: 5 },
      { points: 58, reached: 5, milestone: null },
      { points: 60, reached: 6, milestone: 6 },
    ]);
  });
});

describe('why there is no date (R136)', () => {
  const OWN: readonly [string, CareState][] = [
    ['rests', adult({ restedAt: L })],
    ['is an egg', egg()],
    ['sleeps', baby({ asleep: true })],
    ['is sick', sick()],
    ['is sick and sleeps', sick({ asleep: true })],
    ['is sick with its meters full', baby({ wellbeing: 'sick' })],
  ];
  const VISITED: readonly [string, CareState, string][] = [
    ['an egg', egg(), 'egg'],
    ['an egg that says that it sleeps', egg({ asleep: true }), 'egg'],
    ['one that sleeps', baby({ asleep: true }), 'asleep'],
    ['one that is sick and sleeps', sick({ asleep: true }), 'asleep'],
  ];

  it.each(OWN)(
    'E07-REQ-06 (R136): own %s: `own_unavailable`, whatever the visited one',
    (_, own) => {
      for (const partner of [baby(), sick(), ...VISITED.map(([, state]) => state)]) {
        expect(go(own, partner)).toStrictEqual(refused('own_unavailable'));
      }
    },
  );

  it.each(VISITED)('E07-REQ-06 (R136): the visited one is %s', (_, partner, reason) => {
    for (const own of [baby(), adult(), sad()]) {
      expect(go(own, partner)).toStrictEqual(refused(reason));
    }
  });

  it('E07-REQ-06 (R136): own that is sad can go, and the visited one can be sad or sick', () => {
    for (const own of [baby(), adult(), sad()]) {
      for (const partner of [baby(), adult(), sad(), sick()])
        expect(go(own, partner).ok).toBe(true);
    }
  });

  it('E07-REQ-06 (R136, R139): no meter is a reason, of either', () => {
    for (const value of [0, 1, 1440, 4320, 5760, 5761, 7200]) {
      for (const stat of STAT_NAMES) {
        const low = value <= care.low;
        const changes: Partial<CareState> = {
          ...HALF,
          [stat]: value,
          wellbeing: low ? 'sad' : 'well',
          sadSince: low ? L : null,
        };
        expect(go(baby(changes), baby()).ok, `own, ${stat} ${value}`).toBe(true);
        expect(go(baby(), baby(changes)).ok, `visited, ${stat} ${value}`).toBe(true);
      }
    }
  });
});

describe('the Alegría (R138)', () => {
  /** Before, after, and the segments that are seen before and after. */
  const TABLE = [
    [0, 1440, 0, 1],
    [1, 1441, 1, 2],
    [1000, 2440, 1, 2],
    [1440, 2880, 1, 2],
    [4319, 5759, 3, 4],
    [4320, 5760, 3, 4],
    [4321, 5760, 4, 4],
    [5000, 5760, 4, 4],
    [5760, 5760, 4, 4],
    [5761, 5761, 5, 5],
    [7200, 7200, 5, 5],
  ] as const;

  /** As `advance` leaves one with that Alegría and the rest at 5000. */
  const withHappiness = (happiness: number) =>
    baby({
      ...HALF,
      happiness,
      ...(happiness <= care.low && { wellbeing: 'sad' as const, sadSince: at(-60) }),
    });

  it('E07-REQ-06: the cap of the table is the last value that is not full', () => {
    // The literal of the table is only here: the rule is that of the full meter (R138).
    expect(relativeCap(care)).toBe(5760);
    expect(segments(relativeCap(care))).toBe(segments(care.statMax) - 1);
    expect(segments(relativeCap(care) + 1)).toBe(segments(care.statMax));
  });

  it.each(TABLE)(
    'E07-REQ-06 (R138): from %i to %i, the same for both',
    (before, after, seenBefore, seenAfter) => {
      const start = withHappiness(before);
      const other = baby(HALF);
      const left = { ...start, happiness: after };
      if (after > care.low) Object.assign(left, { wellbeing: 'well', sadSince: null });

      expect(accepted(go(start, other)).own, 'own').toStrictEqual(left);
      expect(accepted(go(other, start)).partner, 'visited').toStrictEqual(left);
      expect([segments(before), segments(after)]).toEqual([seenBefore, seenAfter]);
    },
  );

  it('E07-REQ-06 (R138): each has its own, whatever that of the other', () => {
    for (const [mine, mineAfter] of TABLE) {
      for (const [theirs, theirsAfter] of TABLE) {
        const { own, partner } = accepted(go(withHappiness(mine), withHappiness(theirs)));
        expect([own.happiness, partner.happiness]).toEqual([mineAfter, theirsAfter]);
      }
    }
  });

  it('E07-REQ-06 (R138): the cap comes from the figures of care, and how much, from the content', () => {
    const others: CareRules = { ...care, segment: 1000, statMax: 5000, low: 1000 };
    const start = baby(stats(2000, 2000, 3500, 2000));
    const figures = { ...rules, dateHappiness: 700 };

    // 3500 + 700 = 4200, over the four segments of 1000 that a date can fill.
    expect(accepted(go(start, start, figures, others))).toMatchObject({
      own: { happiness: 4000 },
      partner: { happiness: 4000 },
    });
    const lower = { ...start, happiness: 3000 };
    expect(accepted(go(lower, lower, figures, others))).toMatchObject({
      own: { happiness: 3700 },
      partner: { happiness: 3700 },
    });
  });

  it('E07-REQ-06 (R139): the owner of either can still play: no date fills the meter', () => {
    for (let happiness = 0; happiness <= relativeCap(care); happiness += 48) {
      const { own, partner } = accepted(go(withHappiness(happiness), withHappiness(happiness)));
      for (const [who, state] of Object.entries({ own, partner })) {
        expect(availableActions(state, L, musguin, care).play, `${who} from ${happiness}`).toBe(
          'ok',
        );
        expect(applyCare(state, 'play', { by: 'owner', now: L }, musguin, care).ok).toBe(true);
      }
    }
  });
});

describe('the points come before the Alegría (R137)', () => {
  it('E07-REQ-06: one that stops being sad with it gives 1', () => {
    const start = baby({ ...HALF, happiness: 1000, wellbeing: 'sad', sadSince: at(-60) });
    expect(go(baby(HALF), start)).toStrictEqual({
      ok: true,
      own: { ...baby(HALF), happiness: 5760 },
      partner: { ...start, happiness: 2440, wellbeing: 'well', sadSince: null },
      points: 1,
    });
  });

  it('E07-REQ-06: how own is does not count', () => {
    for (const own of [baby(), sad(), baby({ ...HALF, happiness: 7200 })]) {
      expect(accepted(go(own, baby(HALF))).points).toBe(2);
      expect(accepted(go(own, sad())).points).toBe(1);
      expect(accepted(go(own, sick())).points).toBe(1);
    }
  });

  it('E07-REQ-06 (R139): nor how full either is', () => {
    for (const happiness of [5000, 5760, 5761, 7200]) {
      expect(accepted(go(baby({ happiness }), baby({ happiness }))).points).toBe(2);
      expect(accepted(go(baby({ happiness }), sick({ happiness }))).points).toBe(1);
    }
  });
});

describe('the wellbeing that is left (R140)', () => {
  it('E07-REQ-06: one that is sick stays sick, with the helps that it had', () => {
    for (const sickHelpCount of [0, 1, 2]) {
      for (const start of [sick({ sickHelpCount }), sick({ ...HALF, sickHelpCount })]) {
        expect(accepted(go(baby(), start)).partner).toStrictEqual({
          ...start,
          happiness: Math.min(5760, start.happiness + 1440),
        });
      }
    }
  });

  it('E07-REQ-06: with another one low it goes on sad since the same instant', () => {
    const start = sad({ happiness: 100 });
    const { own, partner } = accepted(go(start, start));
    for (const state of [own, partner]) {
      expect(state).toStrictEqual({ ...start, happiness: 1540 });
      expect(state.sadSince).toBe(at(-60));
    }
  });

  it('E07-REQ-06: with 0 it is still low, and with 1 it is not any more', () => {
    for (const [happiness, wellbeing] of [
      [0, 'sad'],
      [1, 'well'],
    ] as const) {
      const start = baby({ ...HALF, happiness, wellbeing: 'sad', sadSince: at(-60) });
      const { own, partner } = accepted(go(start, start));
      expect([own.wellbeing, partner.wellbeing]).toEqual([wellbeing, wellbeing]);
    }
  });
});

describe('after `advance` (design, «Ejemplos de `applyDate`»)', () => {
  const lived = (minutes: number) => advance(deepFreeze(baby()), at(minutes), musguin, care);

  it('E07-REQ-06, E07-REQ-07: a minute before it gets sad it is worth 2', () => {
    const { state, transitions } = lived(1919);
    expect(state).toMatchObject({ ...stats(1443, 3362, 1443, 3362), wellbeing: 'well' });
    expect(transitions).toEqual([]);

    const left = { ...state, ...stats(1443, 3362, 2883, 3362) };
    expect(go(state, state)).toStrictEqual({ ok: true, own: left, partner: left, points: 2 });
  });

  it('E07-REQ-06, E07-REQ-07: in that minute it is worth 1, and is still sad because of its food', () => {
    const { state, transitions } = lived(1920);
    expect(state).toMatchObject({ ...stats(1440, 3360, 1440, 3360), wellbeing: 'sad' });
    expect(transitions).toMatchObject([{ type: 'carogotchi.became_sad', occurredAt: at(1920) }]);

    const left = { ...state, ...stats(1440, 3360, 2880, 3360) };
    expect(left.sadSince).toBe(at(1920));
    expect(go(state, state)).toStrictEqual({ ok: true, own: left, partner: left, points: 1 });
  });

  it('E07-REQ-06, E07-REQ-07: sick, it can be visited and cannot go', () => {
    const { state, transitions } = lived(3360);
    expect(state).toMatchObject({ ...stats(0, 480, 0, 480), wellbeing: 'sick' });
    expect(transitions.map(({ type }) => type)).toEqual([
      'carogotchi.became_sad',
      'carogotchi.became_sick',
    ]);

    expect(go(baby(), state)).toMatchObject({
      ok: true,
      partner: { ...state, happiness: 1440 },
      points: 1,
    });
    expect(go(state, baby())).toStrictEqual(refused('own_unavailable'));
  });
});

/** R136 to R141, written again as naively as the contract states them. */
function reference(
  own: CareState,
  partner: CareState,
  of: CareRules,
  figures: FriendshipRules,
): DateResult {
  const cannotGo =
    own.restedAt !== null || own.stage === 'egg' || own.asleep || own.wellbeing === 'sick';
  if (cannotGo) return { ok: false, reason: 'own_unavailable' };
  if (partner.stage === 'egg') return { ok: false, reason: 'egg' };
  if (partner.asleep) return { ok: false, reason: 'asleep' };
  const cap = relativeCap(of);
  const happier = (before: CareState): CareState => {
    const raised = Math.min(before.happiness + figures.dateHappiness, cap);
    const after = { ...before, happiness: before.happiness > cap ? before.happiness : raised };
    if (before.wellbeing === 'sick') return after;
    const low = STAT_NAMES.some((name) => after[name] <= of.low);
    return low ? after : { ...after, wellbeing: 'well', sadSince: null };
  };
  const points = partner.wellbeing === 'well' ? figures.pointsWell : figures.pointsUnwell;
  return { ok: true, own: happier(own), partner: happier(partner), points };
}

describe.each(SEEDS)('any two states (seed %i)', (seed) => {
  it('E07-REQ-06, E07-REQ-07 (R136 to R141): a date is what the contract says', () => {
    const random = seeded(seed + 71);
    const outcomes = new Map<string, number>();
    for (let i = 0; i < 2000; i += 1) {
      const of = i % 4 === 3 ? randomCare(random) : care;
      const figures = i % 5 === 4 ? { ...rules, dateHappiness: random.int(1, of.statMax) } : rules;
      const species = i % 2 ? randomSpecies(random) : musguin;
      // As the API calls it: both after `advance` to the same instant, and here a minute at least.
      const stages = ['baby', 'adult', 'baby', 'adult', 'egg'] as const;
      const saved = [
        randomState(random, { rules: of, stages }),
        randomState(random, { rules: of, stages }),
      ];
      const now = Math.max(...saved.map((one) => one.lastUpdatedAt)) + random.int(1, 300) * MINUTE;
      const [own, partner] = saved.map((one) =>
        deepFreeze(
          referenceAdvance(
            { ...one, lastUpdatedAt: now - random.int(1, 1500) * MINUTE },
            now,
            species,
            of,
          ).state,
        ),
      ) as [CareState, CareState];
      const context = JSON.stringify({ own, partner, of, figures });

      const found = applyDate(own, partner, of, figures);

      expect(found, context).toStrictEqual(reference(own, partner, of, figures));
      const outcome = found.ok ? `ok, ${partner.wellbeing}` : found.reason;
      outcomes.set(outcome, (outcomes.get(outcome) ?? 0) + 1);
      if (!found.ok) continue;
      for (const [before, after] of [
        [own, found.own],
        [partner, found.partner],
      ] as const) {
        // No date lowers a stat, fills a meter that was not full, nor changes a stat that is not
        // Alegría (R138, R141).
        expect(after.happiness, context).toBeGreaterThanOrEqual(before.happiness);
        const full = of.statMax - of.segment;
        if (before.happiness <= full) expect(after.happiness, context).toBeLessThanOrEqual(full);
        const { happiness: _, wellbeing: __, sadSince: ___, ...rest } = before;
        expect(after, context).toMatchObject(rest);
        if (before.wellbeing === 'sick') expect(after.wellbeing, context).toBe('sick');
      }
    }
    // All of them have come out, so that nothing is proved in vain.
    expect([...outcomes.keys()].sort()).toEqual(
      ['asleep', 'egg', 'ok, sad', 'ok, sick', 'ok, well', 'own_unavailable'].sort(),
    );
  });
});
