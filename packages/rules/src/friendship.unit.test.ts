import { care, friendship } from '@caromagotchi/content/data';
import { describe, expect, it } from 'vitest';
import type { CareRules, CareState } from './care';
import { applyDate, datePoints, levelOf, milestonesReached, nextEggAt } from './friendship';

const L = 1_800_000_012_345;

const stateOf = (changes: Partial<CareState> = {}): CareState => ({
  stage: 'baby',
  warmth: 5,
  lastWarmedAt: null,
  food: 5000,
  hygiene: 5000,
  happiness: 5000,
  energy: 5000,
  asleep: false,
  wellbeing: 'well',
  sadSince: null,
  growthMinutes: 7,
  lastUpdatedAt: L,
  restedAt: null,
  sickHelpCount: 0,
  ...changes,
});
const ill: Partial<CareState> = { wellbeing: 'sick', happiness: 0, sickHelpCount: 2 };

const meet = (own: CareState, partner: CareState, rules: CareRules = care) => {
  const result = applyDate(own, partner, rules, friendship);
  if (!result.ok) throw new Error(result.reason);
  return result;
};

describe('the points of a pair', () => {
  it('R133: a date is worth 2 with one that is well, and 1 otherwise', () => {
    expect((['well', 'sad', 'sick'] as const).map((how) => datePoints(how, friendship))).toEqual([
      2, 1, 1,
    ]);
  });

  it.each([
    [0, 0, 0, 20],
    [3, 0, 0, 20],
    [4, 1, 0, 20],
    [19, 4, 0, 20],
    [20, 5, 1, 50],
    [21, 5, 1, 50],
    [49, 5, 1, 50],
    [50, 5, 2, 80],
    [79, 5, 2, 80],
    [80, 5, 3, 110],
    [110, 5, 4, 140],
  ])('R134: %i points are %i hearts, %i milestones and the next egg at %i', (points, ...told) => {
    expect([
      levelOf(points, friendship),
      milestonesReached(points, friendship),
      nextEggAt(points, friendship),
    ]).toEqual(told);
  });

  it('R135: no date goes past two hearts or two milestones', () => {
    for (let points = 0; points < 1000; points += 1) {
      for (const added of [1, 2]) {
        for (const count of [levelOf, milestonesReached]) {
          const gained = count(points + added, friendship) - count(points, friendship);
          expect([0, 1]).toContain(gained);
        }
      }
      expect(nextEggAt(points, friendship)).toBeGreaterThan(points);
    }
  });
});

describe('applyDate', () => {
  it.each<[string, Partial<CareState>]>([
    ['rests', { stage: 'adult', restedAt: L }],
    ['is an egg', { stage: 'egg' }],
    ['is asleep', { asleep: true }],
    ['is sick', ill],
  ])('R136: own that %s cannot go, and that is said first', (_name, own) => {
    for (const partner of [{}, { stage: 'egg' }, { asleep: true }] as const) {
      expect(applyDate(stateOf(own), stateOf(partner), care, friendship)).toEqual({
        ok: false,
        reason: 'own_unavailable',
      });
    }
  });

  it('R136: then, whether the one that is visited is an egg, and then whether it sleeps', () => {
    const reasonWith = (partner: Partial<CareState>) =>
      applyDate(stateOf(), stateOf(partner), care, friendship);
    expect(reasonWith({ stage: 'egg', asleep: true })).toEqual({ ok: false, reason: 'egg' });
    expect(reasonWith({ ...ill, asleep: true })).toEqual({ ok: false, reason: 'asleep' });
  });

  it.each([
    [0, 1440],
    [1, 1441],
    [4319, 5759],
    [4320, 5760],
    [4321, 5760],
    [5760, 5760],
    [5761, 5761],
    [7200, 7200],
  ])(
    'R138, R139, R141: happiness of %i is left at %i in both, and nothing else changes',
    (happiness, after) => {
      const low = happiness <= care.low;
      const before = stateOf({
        happiness,
        ...(low && { wellbeing: 'sad', sadSince: L - 5 }),
      });
      const copy = structuredClone(before);
      const stillLow = after <= care.low;
      const expected = {
        ...before,
        happiness: after,
        ...(!stillLow && { wellbeing: 'well', sadSince: null }),
      };

      const met = meet(before, before);

      expect(met).toEqual({ ok: true, own: expected, partner: expected, points: low ? 1 : 2 });
      expect(before).toEqual(copy);
    },
  );

  it('R138: the cap comes from the meter, whatever its size', () => {
    const { own, partner } = meet(stateOf(), stateOf(), { ...care, statMax: 9000, segment: 3000 });
    expect([own.happiness, partner.happiness]).toEqual([6000, 6000]);
  });

  it('R137, R140: one that was sad is worth 1 although the date cheers it, and one sad for its food stays so', () => {
    const sad = stateOf({ happiness: 1000, wellbeing: 'sad', sadSince: L - 5 });
    const hungry = stateOf({ food: 0, wellbeing: 'sad', sadSince: L - 5 });

    expect(meet(hungry, sad)).toMatchObject({
      points: 1,
      own: { wellbeing: 'sad', sadSince: L - 5 },
      partner: { wellbeing: 'well', sadSince: null },
    });
    // How own is does not count.
    expect(meet(sad, stateOf()).points).toBe(2);
  });

  it('R140: heals nobody and counts as no help', () => {
    expect(meet(stateOf(), stateOf(ill))).toMatchObject({
      points: 1,
      partner: { ...stateOf(ill), happiness: 1440 },
    });
  });
});
