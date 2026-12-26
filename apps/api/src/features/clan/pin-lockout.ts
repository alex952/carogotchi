import type { PinIncorrectDetails, PinLockedDetails } from '@caromagotchi/contracts/auth';
import type { Role } from '@caromagotchi/contracts/clan';

const MINUTE_MS = 60 * 1000;

/** The wait that a failure starts, by its number in a row (AD-13). The first four start none. */
export const PIN_WAIT_MS = {
  fifth: 15 * MINUTE_MS,
  sixthToNinth: 60 * MINUTE_MS,
  /** For the clan admin only: anybody else is blocked. */
  fromTenth: 24 * 60 * MINUTE_MS,
} as const;

/** Failures in a row that start the first wait. From here on, each one starts a wait or a block. */
export const WAITING_FAILURES = 5;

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

/**
 * The `details` of `pin_incorrect` for a failure that is already counted: how many attempts are left
 * before the first wait, once there are two or fewer. A profile that waits or is blocked has at
 * least `WAITING_FAILURES`, so nothing is left to warn about.
 */
export function pinWarningOf({
  failedCount,
}: Pick<PinLockState, 'failedCount'>): PinIncorrectDetails | undefined {
  const attemptsLeft = WAITING_FAILURES - failedCount;
  return attemptsLeft === 1 || attemptsLeft === 2 ? { attemptsLeft } : undefined;
}
