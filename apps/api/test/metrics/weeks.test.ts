/** Which days a week has, also when the clocks change. Every date comes from the content. */
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '../support/database';
import {
  answered,
  clanOf,
  dayOf,
  during,
  endOf,
  readMetrics,
  readWeek,
  seedFact,
  startOf,
} from '../support/metrics';
import { seedMember } from '../support/seed';

beforeEach(resetDatabase);

const HOUR = 3_600_000;
const WEEK = 7 * 24 * HOUR;

/** The first two weeks that do not last 168 hours, whenever the content opens the game. */
const CHANGES = Array.from({ length: 60 }, (_, index) => index + 1)
  .filter((week) => endOf(week) - startOf(week) !== WEEK)
  .slice(0, 2);

const AROUND = CHANGES.flatMap((week) => [week - 1, week, week + 1]).filter((week) => week >= 1);

it('E02-REQ-123: the zone of the content has a week of 167 hours and one of 169', () => {
  const hours = CHANGES.map((week) => (endOf(week) - startOf(week)) / HOUR);
  expect(hours.sort()).toEqual([167, 169]);
});

describe.each(AROUND)('week %i, at or beside a clock change', (week) => {
  it('E02-REQ-123, E02-REQ-127: has the facts from its first instant to the last one before the next', async () => {
    const world = await clanOf(3);
    const [, inside, outside] = world.members;
    if (!inside || !outside) throw new Error('two Members are needed');
    for (const at of [startOf(week), during(week, 3), endOf(week) - 1]) {
      await seedFact({ type: 'care.performed', at, actor: inside });
    }
    // Two of its three days are of the weeks around it.
    for (const at of [startOf(week) - 1, during(week, 3), endOf(week)]) {
      await seedFact({ type: 'care.performed', at, actor: outside });
    }

    const found = await readWeek(world, week);

    expect(found).toMatchObject({
      week,
      firstDay: dayOf(week, 0),
      lastDay: dayOf(week, 6),
      okr2: { constantMembers: 1, members: 3 },
    });
    expect(new Date(`${found.firstDay}T00:00:00Z`).getUTCDay(), 'a Monday').toBe(1);
  });

  it('E02-REQ-123, E02-REQ-125: has the Members created up to its last instant', async () => {
    const world = await clanOf(1);
    const family = world.families[0]?.id as string;
    await seedMember(family, { name: 'Vera', createdAt: endOf(week) - 1 });
    await seedMember(family, { name: 'Lalo', createdAt: endOf(week) });

    expect((await readWeek(world, week)).okr2.members).toBe(2);
  });

  it('E02-REQ-123, E02-REQ-124: closes at the first instant of the next Monday and not before', async () => {
    const world = await clanOf(1);
    const before = await world.adminAt(endOf(week) - 1);
    const refused = await readMetrics(before, `?week=${week}`);
    expect(refused.status, await refused.clone().text()).toBe(422);

    const after = await world.adminAt(endOf(week));
    const body = await answered(await readMetrics(after, `?week=${week}`));

    expect(body).toMatchObject({ week, latestClosedWeek: week });
  });
});
