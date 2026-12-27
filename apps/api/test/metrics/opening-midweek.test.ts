/** Week 1 starts on the Monday of the week of the opening day, whatever day that is. */
import { expect, it, vi } from 'vitest';

vi.mock('@caromagotchi/content/data', async (original) => {
  const content = await original<typeof import('@caromagotchi/content/data')>();
  // The Thursday of the week of the opening day, so that no date is written here.
  const day = new Date(`${content.clan.openingDay}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7) + 3);
  const openingDay = day.toISOString().slice(0, 10);
  return { ...content, clan: { ...content.clan, openingDay } };
});

// The Worker entry point has already loaded the content.
vi.resetModules();
const { clan } = await import('@caromagotchi/content/data');
const { resetDatabase } = await import('../support/database');
const { answered, clanOf, dayOf, endOf, readMetrics, readWeek, seedFact, startOf } = await import(
  '../support/metrics'
);

it('E02-REQ-123, E02-REQ-134: with an opening day in the middle of a week, week 1 starts before it', async () => {
  await resetDatabase();
  expect(new Date(`${clan.openingDay}T00:00:00Z`).getUTCDay(), 'a Thursday').toBe(4);
  const world = await clanOf(2);
  const member = world.members[1];
  if (!member) throw new Error('a Member is needed');
  // Monday, Tuesday and Wednesday: all before the opening day.
  for (const index of [0, 1, 2]) {
    await seedFact({ type: 'care.performed', at: startOf(1) + index * 86_400_000, actor: member });
  }

  const early = await world.adminAt(endOf(1) - 1);
  expect(await answered(await readMetrics(early))).toStrictEqual({
    week: null,
    latestClosedWeek: null,
  });
  const found = await readWeek(world, 1, endOf(1));

  expect(found).toMatchObject({
    firstDay: dayOf(1, 0),
    lastDay: dayOf(1, 6),
    okr2: { constantMembers: 1, members: 2 },
  });
  expect(found.firstDay < clan.openingDay).toBe(true);
  expect(clan.openingDay < found.lastDay).toBe(true);
});
