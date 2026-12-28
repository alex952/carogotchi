/** A closed week does not change: not while somebody plays, nor with what happens afterwards. */
import { beforeEach, describe, expect, it } from 'vitest';
import { cared } from '../support/adoption';
import { seedBaby, takeCare } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import {
  answered,
  clanOf,
  during,
  endOf,
  LONG_SICKNESS,
  MINUTE,
  phoneAt,
  readMetrics,
  readWeek,
  seedCareOn,
  seedNeglectedPet,
  seedSettledPet,
  seedSickness,
  startOf,
} from '../support/metrics';
import { reactivateMember, retired } from '../support/retirement';
import { seedMember } from '../support/seed';
import { hookedStore } from '../support/store-hooks';

beforeEach(resetDatabase);

const END = endOf(2);
const NOW = during(3, 0);

async function setUp() {
  const world = await clanOf(3);
  const [, kid, other] = world.members;
  if (!kid || !other) throw new Error('two Members are needed');
  // Sick for long enough only in memory: no command has saved it yet.
  const pet = await seedNeglectedPet(kid.id, END - LONG_SICKNESS - MINUTE);
  const heal = async (at: number) => {
    const phone = await phoneAt(at, kid, world.codeId);
    await cared(await takeCare(phone, pet.id, 'heal'));
  };
  return { world, kid, other, pet, heal };
}

describe('a care while the figures are read', () => {
  it.each([
    ['before any read', 'renewed'],
    ['between the Carogotchis and their facts', 'read'],
  ] as const)('E02-REQ-129: %s, does not hide the sickness', async (_, moment) => {
    const { world, heal } = await setUp();
    let healed = false;
    const hooked = hookedStore({
      [moment]: async () => {
        await heal(NOW);
        healed = true;
      },
    });
    const admin = await world.adminAt(NOW, { store: hooked.store });

    const body = await answered(await readMetrics(admin, '?week=2'));

    expect(healed, 'the care happened during the read').toBe(true);
    expect(body).toMatchObject({
      counters: { okr2LongSick: { count: 1, carogotchis: 1, alarm: true } },
    });
  });
});

describe('a closed week', () => {
  it('E02-REQ-125, E02-REQ-129, E02-REQ-131: reads the same after whatever happens later', async () => {
    const { world, kid, other, heal } = await setUp();
    await seedCareOn(kid, 2, [0, 1, 2]);
    const settled = await seedSettledPet(other.id, END);
    await seedSickness(settled.id, other, startOf(2), startOf(2) + LONG_SICKNESS + MINUTE);
    const first = await readWeek(world, 2, END);
    expect(first).toMatchObject({
      okr1: { activeFamilies: 1, families: 1 },
      okr2: { constantMembers: 1, members: 3 },
      counters: { okr2LongSick: { count: 2, carogotchis: 2 } },
    });

    await heal(NOW);
    await retired(await world.adminAt(NOW + MINUTE), kid.id);
    await retired(await world.adminAt(NOW + 2 * MINUTE), other.id);
    const back = await reactivateMember(await world.adminAt(during(4, 2)), kid.id);
    expect(back.status, await back.clone().text()).toBe(200);
    await seedMember(kid.family_id, { name: 'Vera', createdAt: during(4, 3) });
    const newcomer = during(4, 3);
    await seedBaby(world.admin.id, { hatched_at: newcomer, last_updated_at: newcomer });
    await seedCareOn(world.admin, 3, [0, 1, 2]);

    const later = await readWeek(world, 2, during(20, 0));

    expect(later).toEqual({ ...first, latestClosedWeek: 19 });
  });
});
