/** What decides whether a session is still worth something (AD-14, AD-24). */
export interface SessionLife {
  readonly createdAt: number;
  readonly lastUsedAt: number;
  /** Members who entered with its pass in the 30 days before `lastUsedAt`; two make it shared. */
  readonly deviceMembers: number;
}

/** Story 1.4 fills it in; until then no session expires. */
export function isSessionAlive(_life: SessionLife, _now: number): boolean {
  return true;
}
