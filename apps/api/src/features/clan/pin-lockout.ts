import type { PinLockedDetails } from '@caromagotchi/contracts/auth';
import type { Role } from '@caromagotchi/contracts/clan';

const MINUTE_MS = 60 * 1000;

/** Failures in a row that block a profile until its PIN is reset. The clan admin only waits. */
const BLOCKING_FAILURES = 10;

/** What a reservation leaves in the row of the Member (AD-23). */
export interface PinLockState {
  readonly role: Role;
  /** Failures in a row, the reserved attempt included. */
  readonly failedCount: number;
  readonly lockedUntil: number | null;
}

/** The wait that the failure number `failedCount` starts, in milliseconds; `null` if it starts none. */
export function waitAfterFailure(role: Role, failedCount: number): number | null {
  if (failedCount < 5) return null;
  if (failedCount === 5) return 15 * MINUTE_MS;
  if (failedCount < BLOCKING_FAILURES) return 60 * MINUTE_MS;
  return role === 'clan_admin' ? 24 * 60 * MINUTE_MS : null;
}

/** The `details` of `pin_locked`, or `null` when the profile accepts an attempt. */
export function pinLockOf(
  { role, failedCount, lockedUntil }: PinLockState,
  now: number,
): PinLockedDetails | null {
  if (lockedUntil !== null && lockedUntil > now) {
    return { reason: 'wait', retryAfterSeconds: Math.ceil((lockedUntil - now) / 1000) };
  }
  if (failedCount < BLOCKING_FAILURES || role === 'clan_admin') return null;
  return { reason: 'reset', resetBy: role === 'family_admin' ? 'clan' : 'family' };
}
