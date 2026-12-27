import { clan } from '@caromagotchi/content/data';

const localTime = new Intl.DateTimeFormat('en-US', {
  timeZone: clan.timeZone,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** The date and time that the clocks of the Clan show at an instant. */
function localPartsOf(instant: number) {
  const parts = localTime.formatToParts(instant).map(({ type, value }) => [type, value]);
  const { year, month, day, hour, minute, second } = Object.fromEntries(parts);
  return { day: `${year}-${month}-${day}`, time: `${hour}:${minute}:${second}` };
}

/** How far the clocks of the Clan are ahead of UTC at an instant that is a whole second. */
function offsetAt(instant: number): number {
  const { day, time } = localPartsOf(instant);
  return Date.parse(`${day}T${time}Z`) - instant;
}

/** The Clan day (`YYYY-MM-DD`) of an instant, in the time zone of `clan.json` (AD-9). */
export function clanDay(now: number): string {
  return localPartsOf(now).day;
}

/** The instant at which a Clan day starts. */
export function startOfClanDay(day: string): number {
  const midnightUtc = Date.parse(`${day}T00:00:00Z`);
  const estimate = midnightUtc - offsetAt(midnightUtc);
  // The clocks may change between midnight UTC and local midnight: the offset at the start decides.
  return midnightUtc - offsetAt(estimate);
}
