import { describe, expect, it } from 'vitest';
import { pinIncorrectDetailsSchema, unauthenticatedDetailsSchema } from './auth';

describe('the details of pin_incorrect', () => {
  it.each([1, 2])('say that %i attempts are left', (attemptsLeft) => {
    expect(pinIncorrectDetailsSchema.parse({ attemptsLeft })).toEqual({ attemptsLeft });
  });

  it.each([
    {},
    { attemptsLeft: 0 },
    { attemptsLeft: 3 },
    { attemptsLeft: 1.5 },
    { attemptsLeft: '2' },
    { attemptsLeft: 2, memberId: 'x' },
  ])('are never %j', (details) => {
    expect(pinIncorrectDetailsSchema.safeParse(details).success).toBe(false);
  });
});

describe('the details of unauthenticated', () => {
  it('say that the session expired', () => {
    expect(unauthenticatedDetailsSchema.parse({ reason: 'expired' })).toEqual({
      reason: 'expired',
    });
  });

  it.each([{}, { reason: 'closed' }, { reason: 'expired', since: 1 }])(
    'are never %j',
    (details) => {
      expect(unauthenticatedDetailsSchema.safeParse(details).success).toBe(false);
    },
  );
});
