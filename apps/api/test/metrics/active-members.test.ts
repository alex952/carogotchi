/** Who counts in a week: how they were at its end, and not how they are now (E02-REQ-125). */
import { beforeEach, describe, expect, it } from 'vitest';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { clanOf, during, endOf, readWeek, seedCareOn } from '../support/metrics';
import { type MemberSeed, seedMember, seedRetirement } from '../support/seed';

beforeEach(resetDatabase);

const END = endOf(1);
const EARLIER = during(1, 1);

type Period = [retiredAt: number, reactivatedAt: number | null];

interface Case {
  readonly who: string;
  readonly active: boolean;
  readonly seed?: MemberSeed;
  readonly periods?: Period[];
}

const CASES: Case[] = [
  { who: 'created just before the end', active: true, seed: { createdAt: END - 1 } },
  { who: 'created at the end', active: false, seed: { createdAt: END } },
  { who: 'created just after the end', active: false, seed: { createdAt: END + 1 } },
  { who: 'retired just before the end', active: false, periods: [[END - 1, null]] },
  { who: 'retired at the end', active: true, periods: [[END, null]] },
  { who: 'retired just after the end', active: true, periods: [[END + 1, null]] },
  { who: 'back just before the end', active: true, periods: [[EARLIER, END - 1]] },
  { who: 'back at the end', active: false, periods: [[EARLIER, END]] },
  { who: 'back just after the end', active: false, periods: [[EARLIER, END + 1]] },
  { who: 'away only around the end', active: false, periods: [[END - 1, END + 1]] },
  {
    who: 'back and retired again after the end',
    active: true,
    periods: [
      [EARLIER, during(1, 2)],
      [END + 1, null],
    ],
  },
  {
    who: 'back and retired again before the end',
    active: false,
    periods: [
      [EARLIER, during(1, 2)],
      [during(1, 3), null],
    ],
  },
];

describe('a Member', () => {
  it.each(CASES)('E02-REQ-125: $who counts: $active', async ({ seed, periods = [], active }) => {
    const world = await clanOf(1, 0);
    const family = world.families[1]?.id as string;
    const open = periods.at(-1)?.[1] === null;
    const member = await seedMember(family, { name: 'Vera', ...seed });
    if (open) {
      await seedRetirement(member.id, ...(periods.at(-1) as Period));
      await markRetired(member.id);
    }
    for (const period of open ? periods.slice(0, -1) : periods) {
      await seedRetirement(member.id, ...period);
    }
    await seedCareOn(member, 1, [0, 2, 4]);

    const found = await readWeek(world, 1);

    const one = active ? 1 : 0;
    expect(found.okr2).toEqual({ constantMembers: one, members: 1 + one });
    expect(found.okr1).toEqual({ activeFamilies: one, families: 1 + one });
  });

  it('E02-REQ-125, E02-REQ-127: with a temporary PIN, without a Carogotchi or new on Sunday, counts', async () => {
    const world = await clanOf(1);
    const family = world.families[0]?.id as string;
    await seedMember(family, { name: 'Vera', temporaryPin: true });
    await seedMember(family, { name: 'Lalo', createdAt: during(1, 6) });

    expect((await readWeek(world, 1)).okr2).toEqual({ constantMembers: 0, members: 3 });
  });
});

/** As the route of retirement leaves the row: the week does not look at it. */
async function markRetired(memberId: string) {
  await testEnv.DB.prepare(
    "UPDATE members SET status = 'retired', pin_salt = NULL, pin_hmac = NULL WHERE id = ?",
  )
    .bind(memberId)
    .run();
}
