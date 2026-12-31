import { describe, expect, it } from 'vitest';
import { metricsQuerySchema, metricsResponseSchema } from './metrics';

const WEEK = {
  week: 1,
  latestClosedWeek: 2,
  firstDay: '2027-01-04',
  lastDay: '2027-01-10',
  okr1: { activeFamilies: 2, families: 2 },
  okr2: { constantMembers: 3, members: 5 },
  counters: {
    okr1SingleMemberFamilies: { count: 1, activeFamilies: 2, alarm: false },
    okr2LongSick: { count: 0, carogotchis: 4, alarm: false },
    okr3TopMember: { topCount: 3, total: 5, alarm: true },
    okr4TopFamilyPair: { topCount: 4, total: 6, alarm: true },
  },
  okr3: { crossFamilyInteractions: 5, members: 5 },
  okr4: { friendshipEggsHatched: 0 },
};

describe('the query', () => {
  it('takes a week as a number, or none', () => {
    expect(metricsQuerySchema.parse({ week: '12' })).toEqual({ week: 12 });
    expect(metricsQuerySchema.parse({})).toEqual({});
  });

  it.each(['', '0', '-1', '+1', '01', '1.0', '1e1', ' 1', 'abc', ['1', '2']])(
    'refuses %j',
    (week) => {
      expect(metricsQuerySchema.safeParse({ week }).success).toBe(false);
    },
  );

  it('refuses a parameter that it does not know', () => {
    expect(metricsQuerySchema.safeParse({ week: '1', family: 'x' }).success).toBe(false);
  });
});

describe('the answer', () => {
  it('is a week, whose unknown fields are ignored, or that none has closed', () => {
    expect(metricsResponseSchema.parse({ ...WEEK, okr9: {} })).toEqual(WEEK);
    const none = { week: null, latestClosedWeek: null };
    expect(metricsResponseSchema.parse(none)).toEqual(none);
  });

  it('has whole figures only', () => {
    const okr1 = { activeFamilies: 0.5, families: 2 };
    expect(metricsResponseSchema.safeParse({ ...WEEK, okr1 }).success).toBe(false);
  });
});
