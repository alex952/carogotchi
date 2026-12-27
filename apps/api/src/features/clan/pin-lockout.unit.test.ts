import { describe, expect, it } from 'vitest';
import { pinLockOf, pinWarningOf } from './pin-lockout';

const NOW = Date.UTC(2026, 0, 15, 12);

describe('the details of a lock', () => {
  it.each([
    [900_000, 900],
    [899_001, 900],
    [899_000, 899],
    [1, 1],
  ])('with %i ms left asks to wait %i seconds', (left, retryAfterSeconds) => {
    const state = { role: 'member', failedCount: 5, lockedUntil: NOW + left } as const;
    expect(pinLockOf(state, NOW)).toEqual({ reason: 'wait', retryAfterSeconds });
  });

  it('is over at the very instant in which the wait ends', () => {
    expect(pinLockOf({ role: 'member', failedCount: 5, lockedUntil: NOW }, NOW)).toBeNull();
  });

  it.each([
    ['member', 'family'],
    ['family_admin', 'clan'],
  ] as const)('a blocked %s depends on the %s', (role, resetBy) => {
    const at = (failedCount: number) => pinLockOf({ role, failedCount, lockedUntil: null }, NOW);
    expect(at(9)).toBeNull();
    expect(at(10)).toEqual({ reason: 'reset', resetBy });
  });

  it('the clan admin waits after ten failures and is never blocked', () => {
    const at = (lockedUntil: number) =>
      pinLockOf({ role: 'clan_admin', failedCount: 10, lockedUntil }, NOW);
    expect(at(NOW + 86_400_000)).toEqual({ reason: 'wait', retryAfterSeconds: 86_400 });
    expect(at(NOW)).toBeNull();
  });
});

it.each([
  [1, undefined],
  [2, undefined],
  [3, { attemptsLeft: 2 }],
  [4, { attemptsLeft: 1 }],
  // Each of these starts a wait or a block, also once the wait before it is over.
  [5, undefined],
  [6, undefined],
  [9, undefined],
  [10, undefined],
  [11, undefined],
])('failure %i in a row warns with %j', (failedCount, details) => {
  expect(pinWarningOf({ failedCount })).toEqual(details);
});
