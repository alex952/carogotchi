/** The Clan day (`YYYY-MM-DD`) of an instant, in the time zone of `clan.json` (AD-9). */
export function clanDay(_now: number): string {
  throw new Error('not implemented');
}

/** The instant at which a Clan day starts. */
export function startOfClanDay(_day: string): number {
  throw new Error('not implemented');
}
