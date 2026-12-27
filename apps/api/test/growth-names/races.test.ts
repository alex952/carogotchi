/** The table «Races» of the contracts of story 2.4: something happens between a read and its batch. */
import { beforeEach, describe, expect, it } from 'vitest';
import { setRole } from '../support/admin';
import { answer, expectStateChanged, success, usageOf } from '../support/adoption';
import { factTypes } from '../support/care';
import {
  DAILY_MAX,
  evolve,
  hatch,
  newCommandId,
  renamePet,
  seedBaby,
  seedGrownBaby,
  seedReadyEgg,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { seedRoles } from '../support/families';
import { rows } from '../support/inspect';
import { retiredByAdmin } from '../support/retirement';
import {
  everything,
  other,
  overtaken,
  pet as petOf,
  phoneFor,
  type Roles,
  renamedEvents,
  stored,
} from './setup';

let world: Roles;

beforeEach(async () => {
  await resetDatabase();
  world = await seedRoles();
});

const statuses = (...responses: Response[]) => responses.map(({ status }) => status).sort();

describe('two of the same', () => {
  it('E02-REQ-109, E02-REQ-95: the same «evolve» twice at once: one effect, two equal answers', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedGrownBaby(world.kid.id);
    const commandId = newCommandId();

    const [one, two] = await Promise.all([
      evolve(phone, baby.id, commandId),
      evolve(phone, baby.id, commandId),
    ]);

    const first = await answer(one);
    expect(first.status).toBe(200);
    expect(await answer(two)).toEqual(first);
    expect(await factTypes()).toEqual(['carogotchi.evolved']);
    expect(await rows('command_receipts')).toHaveLength(1);
    expect((await usageOf(world.kid.id))[0]?.count).toBe(1);
  });

  it('E02-REQ-109: an «evolve» overtaken by its twin answers what the twin saved', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedGrownBaby(world.kid.id);
    const commandId = newCommandId();
    let twin: Awaited<ReturnType<typeof answer>> | undefined;
    const slow = overtaken(phone, async () => {
      twin = await answer(await evolve(other(phone), baby.id, commandId));
    });

    const response = await answer(await evolve(slow.phone, baby.id, commandId));

    expect(twin?.status).toBe(200);
    expect(response).toEqual(twin);
    expect(await factTypes()).toEqual(['carogotchi.evolved']);
    expect(await stored(baby.id)).toMatchObject({ version: 2 });
  });

  it('E02-REQ-109, E02-REQ-96: an «evolve» overtaken by another reads not_baby', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedGrownBaby(world.kid.id);
    const slow = overtaken(phone, () => evolve(other(phone), baby.id));

    await expectStateChanged(await evolve(slow.phone, baby.id), 'not_baby');

    expect(await factTypes()).toEqual(['carogotchi.evolved']);
    expect(await stored(baby.id)).toMatchObject({ stage: 'adult', version: 2 });
    expect((await usageOf(world.kid.id))[0]?.count).toBe(1);
  });

  it('E02-REQ-109: two «evolve» at once leave one adult and one fact', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const baby = await seedGrownBaby(world.kid.id);

    const answers = await Promise.all([evolve(phone, baby.id), evolve(phone, baby.id)]);

    expect(statuses(...answers)).toEqual([200, 409]);
    expect(await factTypes()).toEqual(['carogotchi.evolved']);
  });

  it('E02-REQ-109: a «hatch» overtaken by another reads not_egg, with one fact', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const egg = await seedReadyEgg(world.kid.id);
    const slow = overtaken(phone, () => hatch(other(phone), egg.id));

    await expectStateChanged(await hatch(slow.phone, egg.id), 'not_egg');

    expect(await factTypes()).toEqual(['carogotchi.hatched']);
  });
});

describe('a care at the same time', () => {
  async function setUp() {
    const { phone } = await phoneFor(world, 'kid');
    const { phone: admin } = await phoneFor(world, 'admin');
    const baby = await seedGrownBaby(world.kid.id, { food: 2000 });
    return { phone, admin, baby };
  }

  it('E02-REQ-109: a care that a rename by an administrator overtakes: both are applied', async () => {
    const { phone, admin, baby } = await setUp();
    const slow = overtaken(phone, () => renamePet(admin, baby.id));

    await success(await takeCare(slow.phone, baby.id, 'feed'));

    expect(await stored(baby.id)).toMatchObject({ food: 4880, name: 'Musgo', version: 3 });
    expect(await renamedEvents()).toHaveLength(1);
  });

  it('E02-REQ-109: a rename by an administrator that a care overtakes: both are applied', async () => {
    const { phone, admin, baby } = await setUp();
    const slow = overtaken(admin, () => takeCare(phone, baby.id, 'feed'));

    const body = await petOf(await renamePet(slow.phone, baby.id));

    expect(body.carogotchi).toMatchObject({ name: 'Musgo', version: 3 });
    expect(await stored(baby.id)).toMatchObject({ food: 4880, name: 'Musgo', version: 3 });
    expect(await renamedEvents()).toHaveLength(1);
    expect((await usageOf(world.admin.id))[0]?.count).toBe(1);
  });

  it('E02-REQ-109: a care that an «evolve» overtakes is applied to the adult', async () => {
    const { phone, baby } = await setUp();
    const slow = overtaken(phone, () => evolve(other(phone), baby.id));

    await success(await takeCare(slow.phone, baby.id, 'feed'));

    expect(await stored(baby.id)).toMatchObject({ stage: 'adult', food: 4880, version: 3 });
  });

  it('E02-REQ-109: an «evolve» that a care overtakes is applied too', async () => {
    const { phone, baby } = await setUp();
    const slow = overtaken(phone, () => takeCare(other(phone), baby.id, 'feed'));

    await success(await evolve(slow.phone, baby.id));

    expect(await stored(baby.id)).toMatchObject({ stage: 'adult', food: 4880, version: 3 });
    expect(await factTypes()).toEqual(['care.performed', 'carogotchi.evolved']);
  });
});

describe('a rename and an «evolve»', () => {
  it.each(['kid', 'admin'] as const)(
    'E02-REQ-109: an «evolve» that a rename by %s overtakes: an adult with the new name',
    async (who) => {
      const { phone } = await phoneFor(world, 'kid');
      const { phone: renamer } = await phoneFor(world, who);
      const baby = await seedGrownBaby(world.kid.id);
      const slow = overtaken(phone, () => renamePet(renamer, baby.id));

      const body = await petOf(await evolve(slow.phone, baby.id));

      expect(body.carogotchi).toMatchObject({ stage: 'adult', name: 'Musgo', version: 3 });
      expect(await stored(baby.id)).toMatchObject({ stage: 'adult', name: 'Musgo', version: 3 });
    },
  );

  it.each(['kid', 'admin'] as const)(
    'E02-REQ-109: a rename by %s that an «evolve» overtakes: an adult with the new name',
    async (who) => {
      const { phone } = await phoneFor(world, 'kid');
      const { phone: renamer } = await phoneFor(world, who);
      const baby = await seedGrownBaby(world.kid.id);
      const slow = overtaken(renamer, () => evolve(phone, baby.id));

      const body = await petOf(await renamePet(slow.phone, baby.id));

      expect(body.carogotchi).toMatchObject({ stage: 'adult', name: 'Musgo', version: 3 });
      expect(await stored(baby.id)).toMatchObject({ stage: 'adult', name: 'Musgo', version: 3 });
      expect(await renamedEvents()).toHaveLength(who === 'admin' ? 1 : 0);
    },
  );
});

describe('two different names', () => {
  it('E02-REQ-109: the last one saved stays, with `version + 2`', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const { phone: admin } = await phoneFor(world, 'admin');
    const baby = await seedBaby(world.kid.id);
    const slow = overtaken(admin, () => renamePet(phone, baby.id, 'Pelusa'));

    await success(await renamePet(slow.phone, baby.id, 'Musgo'));

    expect(await stored(baby.id)).toMatchObject({ name: 'Musgo', version: 3 });
    expect(await renamedEvents()).toHaveLength(1);
  });
});

describe('who acts or who owns is gone', () => {
  it('E02-REQ-109: the administrator loses their role: unauthenticated and nothing saved', async () => {
    const { phone: tutor } = await phoneFor(world, 'tutor');
    const { phone: admin } = await phoneFor(world, 'admin');
    const baby = await seedBaby(world.kid.id);
    let dismissed = 0;
    const slow = overtaken(tutor, async () => {
      dismissed = (await setRole(admin, world.tutor.id, 'member')).status;
    });

    await expectEnvelope(await renamePet(slow.phone, baby.id), 401, 'unauthenticated');

    expect(dismissed).toBe(200);
    expect(await stored(baby.id)).toEqual(baby);
    expect(await renamedEvents()).toEqual([]);
    expect(await usageOf(world.tutor.id)).toEqual([]);
  });

  it.each(['tutor', 'admin'] as const)(
    'E02-REQ-109: the owner is retired and %s renames: not_found, not even the event',
    async (who) => {
      const { phone } = await phoneFor(world, who);
      const baby = await seedBaby(world.kid.id);
      let before: unknown;
      const slow = overtaken(phone, async () => {
        await retiredByAdmin(world, world.kid.id);
        before = await everything();
      });

      await expectEnvelope(await renamePet(slow.phone, baby.id), 404, 'not_found');

      expect(before).toBeDefined();
      expect(await everything()).toEqual(before);
      expect(await renamedEvents()).toEqual([]);
    },
  );

  it.each([
    ['renames', renamePet],
    ['evolves', evolve],
  ] as const)(
    'E02-REQ-109: the owner is retired and %s: unauthenticated and nothing saved',
    async (_, send) => {
      const { phone } = await phoneFor(world, 'kid');
      const baby = await seedGrownBaby(world.kid.id);
      let before: unknown;
      const slow = overtaken(phone, async () => {
        await retiredByAdmin(world, world.kid.id);
        before = await everything();
      });

      await expectEnvelope(await send(slow.phone, baby.id), 401, 'unauthenticated');

      expect(before).toBeDefined();
      expect(await everything()).toEqual(before);
    },
  );
});

describe('the use of the day goes from 399 to 400 before the batch', () => {
  it.each([
    ['«evolve»', 'kid', evolve],
    ['a rename of one’s own', 'kid', renamePet],
    ['a rename by an administrator', 'admin', renamePet],
  ] as const)(
    'E02-REQ-140: %s reads daily_limit_reached and saves nothing',
    async (_, who, send) => {
      const { phone } = await phoneFor(world, who);
      const baby = await seedGrownBaby(world.kid.id);
      await seedUsage(world[who].id, DAILY_MAX - 1);
      let before: unknown;
      const slow = overtaken(phone, async () => {
        await testEnv.DB.prepare('UPDATE daily_usage SET count = ?').bind(DAILY_MAX).run();
        before = await everything();
      });

      await expectEnvelope(await send(slow.phone, baby.id), 409, 'daily_limit_reached');

      expect(before).toBeDefined();
      expect(await everything()).toEqual(before);
    },
  );
});
