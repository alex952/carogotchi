import { describe, expect, it } from 'vitest';
import {
  constancyFigures,
  crossFamilyFigures,
  familyFigures,
  familyPairFigures,
  isActiveAt,
  isInWeek,
  restedSince,
  sicknessFigures,
} from './figures';
import {
  CARE,
  type Deed,
  FELL_SICK,
  type HealthChange,
  type MemberInWeek,
  RECOVERED,
} from './queries';
import { weekOf } from './weeks';

const MINUTE = 60_000;
const LIMIT = 4320 * MINUTE;
const week = weekOf(2, '2027-01-04');
const { start, end } = week;

const member = (
  id: string,
  familyId = 'family',
  retirements: MemberInWeek['retirements'] = [],
): MemberInWeek => ({ id, familyId, retirements });

const deed = (memberId: string, familyId = 'family', day = 0, type = CARE): Deed => ({
  memberId,
  familyId,
  type,
  day: week.days[day] as string,
});

describe('an active Member', () => {
  it.each([
    ['never retired', [], true],
    ['retired at the last instant', [{ retiredAt: end - 1, reactivatedAt: null }], false],
    ['retired when it ends', [{ retiredAt: end, reactivatedAt: null }], true],
    ['back at the last instant', [{ retiredAt: start, reactivatedAt: end - 1 }], true],
    ['back when it ends', [{ retiredAt: start, reactivatedAt: end }], false],
  ])('E02-REQ-125: %s', (_name, retirements, expected) => {
    expect(isActiveAt(member('a', 'family', retirements), end)).toBe(expected);
  });
});

describe('the figures of the Families', () => {
  const families = (...ids: string[]) => ids.map((id) => member(`of ${id}`, id));

  it('E02-REQ-126: counts the active ones of those with an active Member', () => {
    const deeds = [deed('of a', 'a'), deed('of b', 'b', 1, 'interaction.gift'), deed('x', 'gone')];

    expect(familyFigures(families('a', 'b', 'c'), deeds).okr1).toEqual({
      activeFamilies: 2,
      families: 3,
    });
  });

  it('E02-REQ-128: half of them moved by one Member is no alarm, and one more is', () => {
    const active = families('a', 'b', 'c');
    const half = [deed('1', 'a'), deed('1', 'a', 1), deed('2', 'b'), deed('3', 'b')];

    expect(familyFigures(active, half).okr1SingleMemberFamilies).toEqual({
      count: 1,
      activeFamilies: 2,
      alarm: false,
    });
    expect(familyFigures(active, [...half, deed('4', 'c')]).okr1SingleMemberFamilies).toEqual({
      count: 2,
      activeFamilies: 3,
      alarm: true,
    });
    expect(familyFigures(active, []).okr1SingleMemberFamilies).toEqual({
      count: 0,
      activeFamilies: 0,
      alarm: false,
    });
  });
});

it('E02-REQ-127: constancy is care on 3 different days, by an active Member', () => {
  const on = (id: string, days: number[], type?: string) =>
    days.map((day) => deed(id, 'family', day, type));
  const deeds = [
    ...on('three', [0, 3, 6]),
    ...on('two', [0, 0, 1]),
    ...on('two', [2], 'interaction.help'),
    ...on('retired', [0, 1, 2]),
  ];

  expect(constancyFigures([member('three'), member('two'), member('none')], deeds)).toEqual({
    constantMembers: 1,
    members: 3,
  });
});

describe('a Carogotchi in the week', () => {
  it.each([
    ['an egg', null, null, false],
    ['hatched at the last instant', end - 1, null, true],
    ['hatched when it ends', end, null, false],
    ['at rest since before', start - 2, start - 1, false],
    ['at rest since the first instant', start - 2, start, false],
    ['at rest since 1 ms later', start - 2, start + 1, true],
    ['at rest since after the week', start - 2, end + 1, true],
  ])('E05-REQ-58: %s', (_name, hatchedAt, restedAt, expected) => {
    expect(isInWeek({ hatchedAt, restedAt }, week)).toBe(expected);
  });
});

describe('since when one rests, once its owner has been retired', () => {
  const first = { retiredAt: 100, reactivatedAt: 130 };
  const second = { retiredAt: 200, reactivatedAt: 250 };

  it.each([
    ['at home', null, [first], null],
    ['never retired', 90, [], 90],
    ['retired now: nothing has moved it yet', 90, [{ retiredAt: 100, reactivatedAt: null }], 90],
    ['before the only one', 120, [first], 90],
    ['at the instant of the retirement', 130, [first], 100],
    ['after the only one', 131, [first], 131],
    ['before both', 170, [first, second], 90],
    ['between both', 210, [first, second], 160],
    ['after both', 251, [first, second], 251],
    ['before both, in another order', 170, [second, first], 90],
    [
      'before one that is over and one that is not',
      120,
      [first, { ...second, reactivatedAt: null }],
      90,
    ],
  ])('E05-REQ-58: %s', (_name, savedAt, retirements, expected) => {
    expect(restedSince(savedAt, retirements)).toBe(expected);
  });
});

describe('a long sickness', () => {
  const change = (type: string, occurredAt: number, carogotchiId = 'pet'): HealthChange => ({
    id: `${type}:${carogotchiId}:${occurredAt}`,
    carogotchiId,
    type,
    occurredAt,
  });
  const sick = (from: number, to?: number) => [
    change(FELL_SICK, from),
    ...(to === undefined ? [] : [change(RECOVERED, to)]),
  ];
  const countOf = (
    changes: HealthChange[],
    retirements: MemberInWeek['retirements'] = [],
    restedAt: number | null = null,
  ) =>
    sicknessFigures(
      [member('owner', 'family', retirements)],
      [{ id: 'pet', ownerId: 'owner', restedAt }],
      changes,
      week,
    ).count;

  it.each([
    ['exactly 4320 minutes', sick(start, start + LIMIT), 0],
    ['1 ms more', sick(start, start + LIMIT + 1), 1],
    ['exactly 4320 minutes at the end of the week', sick(end - LIMIT), 0],
    ['1 ms more at the end of the week', sick(end - LIMIT - 1), 1],
    ['healed after the week, when it was not long yet', sick(end - LIMIT, end + LIMIT), 0],
    ['since long before', sick(start - 9 * LIMIT, start + 1), 1],
    ['healed when the week starts', sick(start - 9 * LIMIT, start), 0],
    ['since the end of the week', sick(end), 0],
    ['two short ones', [...sick(start, start + LIMIT), ...sick(end - LIMIT)], 0],
    ['told twice', [...sick(start), ...sick(start)], 1],
    ['a recovery without a sickness', [change(RECOVERED, end - 1)], 0],
  ])('E02-REQ-129: %s', (_name, changes, expected) => {
    expect(countOf(changes)).toBe(expected);
  });

  it('E02-REQ-129: does not count what its owner was retired in it, and is not split by it', () => {
    const away = { retiredAt: start + LIMIT / 2, reactivatedAt: start + LIMIT };

    expect(countOf(sick(start, start + 1.5 * LIMIT), [away])).toBe(0);
    expect(countOf(sick(start, start + 1.5 * LIMIT + 1), [away])).toBe(1);
  });

  it('E02-REQ-129: only the part of a retirement that is in the sickness is taken off', () => {
    const before = { retiredAt: start - LIMIT, reactivatedAt: start + MINUTE };
    const later = { retiredAt: end, reactivatedAt: null };

    expect(countOf(sick(start, start + LIMIT + MINUTE), [before, later])).toBe(0);
    expect(countOf(sick(start, start + LIMIT + MINUTE + 1), [before, later])).toBe(1);
  });

  it.each([
    ['ends when it goes to rest', start, start + LIMIT, 0],
    ['is long by then', start, start + LIMIT + 1, 1],
    ['of one that rests since after the week ends with the week', end - LIMIT, end + LIMIT, 0],
    ['long at the end of the week, before it rests', end - LIMIT - 1, end + LIMIT, 1],
  ])('E05-REQ-58: one that is open %s', (_name, from, restedAt, expected) => {
    expect(countOf(sick(from), [], restedAt)).toBe(expected);
  });

  it('E05-REQ-58: one that was healed before going to rest ends when it was healed', () => {
    expect(countOf(sick(start, start + LIMIT), [], start + 2 * LIMIT)).toBe(0);
  });

  it('E02-REQ-129: 20 % of the Carogotchis is no alarm, and more is', () => {
    const pets = (total: number) =>
      Array.from({ length: total }, (_, index) => ({
        id: `${index}`,
        ownerId: 'owner',
        restedAt: null,
      }));
    const figures = (total: number) =>
      sicknessFigures([member('owner')], pets(total), [change(FELL_SICK, start, '0')], week);

    expect(figures(5)).toEqual({ count: 1, carogotchis: 5, alarm: false });
    expect(figures(4)).toEqual({ count: 1, carogotchis: 4, alarm: true });
    expect(figures(0)).toEqual({ count: 0, carogotchis: 0, alarm: false });
  });
});

describe('what is done for other Families', () => {
  const figures = (...counts: number[]) =>
    crossFamilyFigures(
      [member('a'), member('b')],
      counts.map((interactions, index) => ({ memberId: `${index}`, interactions })),
    );

  it('E06-REQ-50: adds up that of everybody, active or not, over the active ones', () => {
    expect(figures(1, 4, 2)).toEqual({
      okr3: { crossFamilyInteractions: 7, members: 2 },
      okr3TopMember: { topCount: 4, total: 7, alarm: true },
    });
    expect(figures()).toEqual({
      okr3: { crossFamilyInteractions: 0, members: 2 },
      okr3TopMember: { topCount: 0, total: 0, alarm: false },
    });
  });

  it.each([
    ['2 of 4', [2, 1, 1], false],
    ['4 of 4', [4], false],
    ['2 of 5', [2, 2, 1], false],
    ['3 of 5', [1, 3, 1], true],
    ['3 of 6', [1, 1, 1, 3], true],
    ['4 of 10', [4, 3, 3], false],
  ])('E06-REQ-51: %s', (_name, counts, alarm) => {
    expect(figures(...counts).okr3TopMember.alarm).toBe(alarm);
  });
});

describe('the eggs of friendship of a pair of Families (R231)', () => {
  /** One pair of Families for each number, half of its eggs in each direction. */
  const figures = (...eggs: number[]) =>
    familyPairFigures(
      eggs.flatMap((count, index) => {
        const [one, other] = [`a${index}`, `b${index}`];
        return [
          { actorFamilyId: one, ownerFamilyId: other, eggs: count / 2 },
          { actorFamilyId: other, ownerFamilyId: one, eggs: count / 2 },
        ];
      }),
    );

  it.each([
    [[], 0, 0, false],
    [[2], 2, 2, false],
    [[2, 2], 2, 4, false],
    [[6], 6, 6, true],
    [[4, 2], 4, 6, true],
    [[2, 2, 2], 2, 6, false],
    [[4, 4], 4, 8, false],
  ])('%j', (eggs, topCount, total, alarm) => {
    expect(figures(...eggs)).toEqual({ topCount, total, alarm });
  });

  it('tells apart two pairs that share a Family', () => {
    const between = (actorFamilyId: string, ownerFamilyId: string) => ({
      actorFamilyId,
      ownerFamilyId,
      eggs: 1,
    });
    expect(
      familyPairFigures([between('a', 'b'), between('b', 'a'), between('a', 'c')]),
    ).toMatchObject({ topCount: 2, total: 3 });
  });
});
