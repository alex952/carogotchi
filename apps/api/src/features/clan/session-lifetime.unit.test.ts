import { expect, it } from 'vitest';
import { isSessionAlive } from './session-lifetime';

const DAY = 86_400_000;
const HALF_HOUR = 1_800_000;
const NOW = Date.UTC(2026, 0, 15, 12);

it.each([
  ['personal, unused for 90 days minus 1 ms', 1, 90 * DAY - 1, 100 * DAY, true],
  ['personal, unused for 90 days', 1, 90 * DAY, 100 * DAY, false],
  ['without any recorded entry, unused for 31 minutes', 0, 31 * 60_000, DAY, true],
  ['shared by two, unused for 30 minutes minus 1 ms', 2, HALF_HOUR - 1, DAY, true],
  ['shared by two, unused for 30 minutes', 2, HALF_HOUR, DAY, false],
  ['personal, 365 days old minus 1 ms', 1, 0, 365 * DAY - 1, true],
  ['personal, 365 days old', 1, 0, 365 * DAY, false],
  ['shared, 365 days old', 2, 0, 365 * DAY, false],
])('%s', (_, deviceMembers, unused, age, alive) => {
  const life = { createdAt: NOW - age, lastUsedAt: NOW - unused, deviceMembers };
  expect(isSessionAlive(life, NOW)).toBe(alive);
});
