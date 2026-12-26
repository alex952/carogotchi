import type { PinLockedDetails } from '@caromagotchi/contracts/auth';
import type { Role } from '@caromagotchi/contracts/clan';

const MINUTE_MS = 60 * 1000;

/** The wait that a failure starts, by its number in a row (AD-13). The first four start none. */
export const PIN_WAIT_MS = {
  fifth: 15 * MINUTE_MS,
  sixthToNinth: 60 * MINUTE_MS,
  /** For the clan admin only: anybody else is blocked. */
  fromTenth: 24 * 60 * MINUTE_MS,
} as const;

/** Failures in a row that block a profile until its PIN is reset. The clan admin only waits. */
export const BLOCKING_FAILURES = 10;

/** What the row of a Member says about its PIN. */
export interface PinLockState {
  readonly role: Role;
  /** Failures in a row, with the attempt that is being checked. */
  readonly failedCount: number;
  readonly lockedUntil: number | null;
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
