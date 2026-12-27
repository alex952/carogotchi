/** The zone is the one of the content, whatever it is (E02-REQ-25, E02-REQ-26). */
import { expect, it, vi } from 'vitest';

vi.mock('@caromagotchi/content/data', async (original) => {
  const content = await original<typeof import('@caromagotchi/content/data')>();
  return { ...content, clan: { ...content.clan, timeZone: 'Pacific/Auckland' } };
});

// The Worker entry point has already loaded the Clan day with the zone of the content.
vi.resetModules();
const { clanDay, startOfClanDay } = await import('../support/seams');

it('starts the day by the clocks at its start, though they change before midnight UTC', () => {
  // On 26 September 2027 the clocks of Auckland go from UTC+12 to UTC+13 at 02:00.
  const start = Date.parse('2027-09-25T12:00:00Z');
  expect(startOfClanDay('2027-09-26')).toBe(start);
  expect(clanDay(start)).toBe('2027-09-26');
  expect(clanDay(start - 1)).toBe('2027-09-25');
  expect(startOfClanDay('2027-09-27')).toBe(Date.parse('2027-09-26T11:00:00Z'));
});
