/** What decides whether a session is still worth something (AD-14, AD-24). */
export interface SessionLife {
  readonly createdAt: number;
  readonly lastUsedAt: number;
  /** Members who entered with its pass in `SHARED_DEVICE_WINDOW_MS` before `lastUsedAt`; two make it shared. */
  readonly deviceMembers: number;
}

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

const MAX_AGE_MS = 365 * DAY_MS;
const UNUSED_PERSONAL_MS = 90 * DAY_MS;
const UNUSED_SHARED_MS = 30 * MINUTE_MS;
/** Counted back from the last use of the session, not from now (AD-24). */
export const SHARED_DEVICE_WINDOW_MS = 30 * DAY_MS;

export function isSessionAlive(
  { createdAt, lastUsedAt, deviceMembers }: SessionLife,
  now: number,
): boolean {
  const unused = deviceMembers >= 2 ? UNUSED_SHARED_MS : UNUSED_PERSONAL_MS;
  return now - createdAt < MAX_AGE_MS && now - lastUsedAt < unused;
}
