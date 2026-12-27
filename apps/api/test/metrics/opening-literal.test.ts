/**
 * The provisional opening day of the documents, as they write it. The content is replaced, so that
 * the person who fixes the real one does not break this. The only test with the dates of a week.
 */
import { expect, it, vi } from 'vitest';

vi.mock('@caromagotchi/content/data', async (original) => {
  const content = await original<typeof import('@caromagotchi/content/data')>();
  return { ...content, clan: { ...content.clan, openingDay: '2027-01-04' } };
});

// The Worker entry point has already loaded the content.
vi.resetModules();
const { resetDatabase } = await import('../support/database');
const { answered, clanOf, readMetrics, readWeek, seedFact } = await import('../support/metrics');
const { startOfClanDay } = await import('../support/seams');

it('E02-REQ-123, E02-REQ-124, E02-REQ-134: week 1 is from 4 to 10 January 2027', async () => {
  await resetDatabase();
  const world = await clanOf(2);
  const member = world.members[1];
  if (!member) throw new Error('a Member is needed');
  const [start, end] = [startOfClanDay('2027-01-04'), startOfClanDay('2027-01-11')];
  for (const at of [start, startOfClanDay('2027-01-07'), end - 1]) {
    await seedFact({ type: 'care.performed', at, actor: member });
  }

  const early = await world.adminAt(end - 1);
  expect(await answered(await readMetrics(early))).toStrictEqual({
    week: null,
    latestClosedWeek: null,
  });
  expect((await readMetrics(early, '?week=1')).status).toBe(422);

  expect(await readWeek(world, 1, end)).toMatchObject({
    week: 1,
    latestClosedWeek: 1,
    firstDay: '2027-01-04',
    lastDay: '2027-01-10',
    okr2: { constantMembers: 1, members: 2 },
  });
  expect(await readWeek(world, 2, startOfClanDay('2027-01-18'))).toMatchObject({
    firstDay: '2027-01-11',
    lastDay: '2027-01-17',
    okr2: { constantMembers: 0, members: 2 },
  });
});
