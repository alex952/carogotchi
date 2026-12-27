/** The table «Races» of the contracts of story 2.5: something happens between a read and its batch. */
import { beforeEach, describe, expect, it } from 'vitest';
import { sameBrowser, setRole } from '../support/admin';
import {
  adopted,
  everything,
  factTypes,
  listed,
  stored,
  success,
  usageOf,
} from '../support/adoption';
import type { Browser } from '../support/browser';
import {
  adopt,
  evolve,
  facts,
  hatch,
  listPetsOf,
  renamePet,
  seedBaby,
  seedGrownBaby,
  seedReadyEgg,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW, TestClock } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { retirementsOf } from '../support/families';
import { rowById, rows, update } from '../support/inspect';
import { savingProfile } from '../support/members';
import { reactivateMember, retireMember } from '../support/retirement';
import { AWAY, MINUTE, overtaken, setUp, stats } from './setup';

beforeEach(resetDatabase);

/** The same phone with a clock of its own, `ahead` milliseconds after `TEST_NOW`. */
function ahead(phone: Browser, milliseconds: number) {
  const clock = new TestClock();
  clock.advance(milliseconds);
  return sameBrowser(phone, { clock });
}

const statuses = (...responses: Response[]) => responses.map(({ status }) => status).sort();

/** A command of the kid on one Carogotchi, with what it leaves in the row and in the Activity. */
const WINNERS = [
  {
    what: 'a care',
    seed: (kid: string) => seedBaby(kid, { last_updated_at: TEST_NOW - 3400 * MINUTE }),
    send: (phone: Browser, id: string) => takeCare(phone, id, 'feed'),
    left: { food: 2880, wellbeing: 'sick' },
    facts: ['carogotchi.became_sad', 'carogotchi.became_sick', 'care.performed'],
  },
  {
    what: 'a «hatch»',
    seed: (kid: string) => seedReadyEgg(kid),
    send: (phone: Browser, id: string) => hatch(phone, id),
    left: { stage: 'baby', name: 'Brote' },
    facts: ['carogotchi.hatched'],
  },
  {
    what: 'an «evolve»',
    seed: (kid: string) => seedGrownBaby(kid),
    send: (phone: Browser, id: string) => evolve(phone, id),
    left: { stage: 'adult' },
    facts: ['carogotchi.evolved'],
  },
  {
    what: 'a rename',
    seed: (kid: string) => seedBaby(kid),
    send: (phone: Browser, id: string) => renamePet(phone, id),
    left: { name: 'Musgo' },
    facts: [],
  },
];

describe.each(WINNERS)('$what and the retirement', (winner) => {
  it('E02-REQ-113, E02-REQ-121: it wins: the retirement repeats and saves the new state', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await winner.seed(world.kid.id);
    const own = await phoneOf('kid');
    let answer = 0;
    let left: unknown;
    const slow = overtaken(await phoneOf('admin'), async () => {
      answer = (await winner.send(own, pet.id)).status;
      left = await stored(pet.id);
    });

    await success(await retireMember(slow.phone, world.kid.id));

    expect(answer).toBe(200);
    expect(slow.guardedBatches()).toBe(2);
    const row = await stored(pet.id);
    expect(row).toEqual({ ...(left as object), version: 3 });
    expect(row).toMatchObject(winner.left);
    expect(await factTypes()).toEqual(winner.facts);
    expect(await rowById('members', world.kid.id)).toMatchObject({ status: 'retired' });
  });

  it('E02-REQ-117, E02-REQ-121: the retirement wins: unauthenticated and nothing saved', async () => {
    const { world, retire, phoneOf } = await setUp();
    const pet = await winner.seed(world.kid.id);
    let before: unknown;
    const slow = overtaken(await phoneOf('kid'), async () => {
      await retire();
      before = await everything();
    });

    await expectEnvelope(await winner.send(slow.phone, pet.id), 401, 'unauthenticated');

    expect(before).toBeDefined();
    expect(await everything()).toEqual(before);
  });
});

it('E02-REQ-113, E02-REQ-121: a care saved later than `retired_at` keeps its state', async () => {
  const { world, phoneOf } = await setUp();
  const pet = await seedBaby(world.kid.id, { food: 2000 });
  const own = ahead(await phoneOf('kid'), 2 * MINUTE);
  let left: unknown;
  const slow = overtaken(await phoneOf('admin'), async () => {
    await success(await takeCare(own, pet.id, 'feed'));
    left = await stored(pet.id);
  });

  await success(await retireMember(slow.phone, world.kid.id));

  expect(left).toMatchObject({ last_updated_at: TEST_NOW + 2 * MINUTE });
  expect(await stored(pet.id)).toEqual({ ...(left as object), version: 3 });
});

it('E02-REQ-117, E02-REQ-121: at once, a care and the retirement leave one order', async () => {
  const { world, phoneOf } = await setUp();
  const pet = await seedBaby(world.kid.id, { food: 2000 });
  const [own, admin] = [await phoneOf('kid'), await phoneOf('admin')];

  const [care, retirement] = await Promise.all([
    takeCare(own, pet.id, 'feed'),
    retireMember(admin, world.kid.id),
  ]);

  expect(retirement.status).toBe(200);
  expect([200, 401]).toContain(care.status);
  const won = care.status === 200;
  expect(await stored(pet.id)).toMatchObject({
    food: won ? 4880 : 2000,
    version: won ? 3 : 2,
  });
  expect(await factTypes()).toEqual(won ? ['care.performed'] : []);
});

describe('a care before the attempts of the retirement', () => {
  it('E02-REQ-121, E02-REQ-122: before every one: 200, retired in the third', async () => {
    const { world, clock, phoneOf, reactivate } = await setUp();
    const egg = await seedReadyEgg(world.kid.id, { warmth: 0 });
    const own = await phoneOf('kid');
    let cares = 0;
    let left: unknown;
    const slow = overtaken(
      await phoneOf('admin'),
      async () => {
        await success(await takeCare(own, egg.id, 'warm'));
        cares += 1;
        left = await stored(egg.id);
      },
      false,
    );

    await success(await retireMember(slow.phone, world.kid.id));

    expect(slow.guardedBatches()).toBe(3);
    expect(cares).toBe(3);
    expect(await rowById('members', world.kid.id)).toMatchObject({ status: 'retired' });
    expect(await stored(egg.id), 'as the last care left it').toEqual(left);
    expect(await factTypes()).toEqual(['care.performed', 'care.performed', 'care.performed']);
    clock.advance(AWAY);
    await reactivate();
    expect(await stored(egg.id)).toMatchObject({
      warmth: 3,
      last_warmed_at: TEST_NOW + AWAY,
      version: 5,
    });
  });

  it('E02-REQ-119, E02-REQ-121: what was left unsaved is settled on return', async () => {
    const { world, clock, phoneOf, reactivate } = await setUp();
    const pet = await seedBaby(world.kid.id, { energy: 3000 });
    const own = await phoneOf('kid');
    const admin = await phoneOf('admin');
    clock.advance(5 * MINUTE);
    const actions = ['sleep', 'wake', 'sleep'];
    let cares = 0;
    // The kid's phone is five minutes behind: the cares save the state of `TEST_NOW`.
    const behind = ahead(own, 0);
    const slow = overtaken(
      admin,
      async () => {
        await success(await takeCare(behind, pet.id, actions[cares]));
        cares += 1;
      },
      false,
    );

    await success(await retireMember(slow.phone, world.kid.id));

    expect(await stored(pet.id)).toMatchObject({
      ...stats(7200, 7200, 7200, 3000),
      asleep: 1,
      last_updated_at: TEST_NOW,
      version: 4,
    });
    clock.advance(AWAY);
    await reactivate();
    expect(await stored(pet.id)).toMatchObject({
      ...stats(7195, 7195, 7200, 3050),
      asleep: 1,
      last_updated_at: TEST_NOW + 5 * MINUTE + AWAY,
      version: 5,
    });
  });

  it('E02-REQ-121: before the first two: the third sends nothing of the Carogotchis', async () => {
    const { world, clock, phoneOf } = await setUp();
    const egg = await seedReadyEgg(world.kid.id, { warmth: 0 });
    const own = ahead(await phoneOf('kid'), 0);
    const admin = await phoneOf('admin');
    clock.advance(5 * MINUTE);
    let cares = 0;
    const slow = overtaken(
      admin,
      async () => {
        if (cares === 2) return;
        cares += 1;
        await success(await takeCare(own, egg.id, 'warm'));
      },
      false,
    );

    await success(await retireMember(slow.phone, world.kid.id));

    expect(slow.guardedBatches()).toBe(3);
    expect(await stored(egg.id)).toMatchObject({
      warmth: 2,
      last_updated_at: TEST_NOW,
      version: 3,
    });
  });
});

/**
 * The third attempt leaves the `version` of every Carogotchi alone, so only the guard on the owner
 * stops a command that had read one before.
 */
describe('a retirement that wins in its last attempt', () => {
  async function world() {
    const context = await setUp();
    const spare = await seedReadyEgg(context.world.kid.id, { warmth: 0 });
    const own = await context.phoneOf('kid');

    /** The first two attempts collide with a care of another Carogotchi of the kid. */
    async function retireInTheThird() {
      let cares = 0;
      const slow = overtaken(
        await context.phoneOf('admin'),
        async () => {
          if (cares === 2) return;
          cares += 1;
          await success(await takeCare(own, spare.id, 'warm'));
        },
        false,
      );
      await success(await retireMember(slow.phone, context.world.kid.id));
      expect(slow.guardedBatches()).toBe(3);
      return everything();
    }

    return { ...context, retireInTheThird };
  }

  it.each(WINNERS)('E02-REQ-114, E02-REQ-117: over $what: unauthenticated', async (command) => {
    const { world: people, phoneOf, retireInTheThird } = await world();
    const pet = await command.seed(people.kid.id);
    let before: unknown;
    const slow = overtaken(await phoneOf('kid'), async () => {
      before = await retireInTheThird();
    });

    await expectEnvelope(await command.send(slow.phone, pet.id), 401, 'unauthenticated');

    expect(before).toBeDefined();
    expect(await everything()).toEqual(before);
    expect(await stored(pet.id)).toEqual(pet);
  });

  it('E02-REQ-116, E02-REQ-117: over the rename of an administrator: not_found', async () => {
    const { world: people, phoneOf, retireInTheThird } = await world();
    const pet = await seedBaby(people.kid.id);
    let before: unknown;
    const slow = overtaken(await phoneOf('tutor'), async () => {
      before = await retireInTheThird();
    });

    await expectEnvelope(await renamePet(slow.phone, pet.id), 404, 'not_found');

    expect(before).toBeDefined();
    expect(await everything()).toEqual(before);
    expect(await stored(pet.id)).toEqual(pet);
  });
});

describe('the retirement and the rename of an administrator', () => {
  it.each(['tutor', 'admin'] as const)(
    'E02-REQ-116, E02-REQ-117: it wins over that of the %s: not_found and no event',
    async (who) => {
      const { world, retire, phoneOf } = await setUp();
      const pet = await seedBaby(world.kid.id);
      let before: unknown;
      const slow = overtaken(await phoneOf(who), async () => {
        await retire();
        before = await everything();
      });

      await expectEnvelope(await renamePet(slow.phone, pet.id), 404, 'not_found');

      expect(before).toBeDefined();
      expect(await everything()).toEqual(before);
      const events = await rows('security_events');
      expect(events.map(({ type }) => type)).not.toContain('carogotchi_renamed');
    },
  );

  it('E02-REQ-113: the rename wins over the retirement: both are applied', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.kid.id);
    const tutor = await phoneOf('tutor');
    const slow = overtaken(await phoneOf('admin'), () => renamePet(tutor, pet.id));

    await success(await retireMember(slow.phone, world.kid.id));

    expect(await stored(pet.id)).toMatchObject({ name: 'Musgo', version: 3 });
  });
});

describe('an adoption', () => {
  it('E02-REQ-114, E02-REQ-118: between the read and the batch, its egg is frozen too', async () => {
    const { world, clock, phoneOf, reactivate } = await setUp();
    const own = ahead(await phoneOf('kid'), 5);
    let id = '';
    const slow = overtaken(await phoneOf('admin'), async () => {
      id = (await adopted(await adopt(own))).carogotchi.id;
    });

    await success(await retireMember(slow.phone, world.kid.id));

    const egg = await stored(id);
    expect(await rows('carogotchis')).toHaveLength(1);
    expect(egg).toMatchObject({ stage: 'egg', member_id: world.kid.id });
    expect(await factTypes()).toEqual(['egg.granted', 'carogotchi.adopted']);
    clock.advance(AWAY);
    await expectEnvelope(await listPetsOf(await phoneOf('other'), world.kid.id), 404, 'not_found');
    expect(await stored(id)).toEqual(egg);
    await reactivate();
    expect(await stored(id)).toEqual({
      ...egg,
      last_updated_at: Number(egg.last_updated_at) + AWAY,
      version: Number(egg.version) + 1,
    });
  });

  it('E02-REQ-117: the retirement wins: no egg, grant, fact or use, and canAdopt later', async () => {
    const { world, retire, comeBack, phoneOf } = await setUp();
    const slow = overtaken(await phoneOf('kid'), () => retire());

    await expectEnvelope(await adopt(slow.phone, undefined, world.kid.id), 401, 'unauthenticated');

    expect(await rows('carogotchis')).toEqual([]);
    expect(await rows('grants')).toEqual([]);
    expect(await facts()).toEqual([]);
    expect(await usageOf(world.kid.id)).toEqual([]);
    expect(await rows('command_receipts')).toEqual([]);
    expect((await listed(await comeBack())).canAdopt).toBe(true);
  });
});

describe('two of the same', () => {
  async function neglected() {
    const context = await setUp();
    const pet = await seedBaby(context.world.kid.id, {
      last_updated_at: TEST_NOW - 3400 * MINUTE,
    });
    return { ...context, pet };
  }

  it('E02-REQ-113: two retirements at once: one 200, and it is saved once', async () => {
    const { world, phoneOf, pet } = await neglected();
    const [one, two] = [await phoneOf('admin'), await phoneOf('tutor')];

    const answers = await Promise.all([
      retireMember(one, world.kid.id),
      retireMember(two, world.kid.id),
    ]);

    expect(statuses(...answers)).toEqual([200, 409]);
    expect(await stored(pet.id)).toMatchObject({ version: 2 });
    expect(await facts()).toHaveLength(2);
    expect(await retirementsOf(world.kid.id)).toHaveLength(1);
  });

  it('E02-REQ-113: a retirement that another overtakes is state_changed', async () => {
    const { world, retire, phoneOf, pet } = await neglected();
    const slow = overtaken(await phoneOf('tutor'), () => retire());

    await expectEnvelope(await retireMember(slow.phone, world.kid.id), 409, 'state_changed');

    expect(await stored(pet.id)).toMatchObject({ version: 2 });
    expect(await facts()).toHaveLength(2);
  });

  it('E02-REQ-113: two reactivations at once: one 200, and it is moved once', async () => {
    const { world, clock, retire, phoneOf, pet } = await neglected();
    await retire();
    clock.advance(AWAY);
    const [one, two] = [await phoneOf('admin'), await phoneOf('admin')];

    const answers = await Promise.all([
      reactivateMember(one, world.kid.id),
      reactivateMember(two, world.kid.id),
    ]);

    expect(statuses(...answers)).toEqual([200, 409]);
    expect(await stored(pet.id)).toMatchObject({ last_updated_at: TEST_NOW + AWAY, version: 3 });
  });

  it('E02-REQ-113: a reactivation that another overtakes is state_changed', async () => {
    const { world, clock, retire, reactivate, phoneOf, pet } = await neglected();
    await retire();
    clock.advance(AWAY);
    const slow = overtaken(await phoneOf('admin'), () => reactivate());

    await expectEnvelope(await reactivateMember(slow.phone, world.kid.id), 409, 'state_changed');

    expect(await stored(pet.id)).toMatchObject({ last_updated_at: TEST_NOW + AWAY, version: 3 });
  });
});

describe('the versionIs of each Carogotchi', () => {
  async function retiredWithPet() {
    const context = await setUp();
    const pet = await seedBaby(context.world.kid.id);
    await context.retire();
    context.clock.advance(AWAY);
    return { ...context, pet };
  }

  it('E02-REQ-113: a reactivation that reads an old version repeats', async () => {
    const { world, phoneOf, pet } = await retiredWithPet();
    // No command writes a retired one: the row is changed underneath.
    const slow = overtaken(await phoneOf('admin'), () =>
      update('carogotchis', pet.id, { food: 5000, version: 7 }),
    );

    await success(await reactivateMember(slow.phone, world.kid.id));

    expect(slow.guardedBatches()).toBe(2);
    expect(await stored(pet.id)).toMatchObject({
      food: 5000,
      last_updated_at: TEST_NOW + AWAY,
      version: 8,
    });
  });

  it('E02-REQ-113: if it changes in every attempt: conflict, and they stay retired', async () => {
    const { world, phoneOf, pet } = await retiredWithPet();
    let version = 7;
    const slow = overtaken(
      await phoneOf('admin'),
      () => update('carogotchis', pet.id, { version: version++ }),
      false,
    );

    await expectEnvelope(await reactivateMember(slow.phone, world.kid.id), 409, 'conflict');

    expect(await stored(pet.id)).toMatchObject({ last_updated_at: TEST_NOW, version: 9 });
    expect(await rowById('members', world.kid.id)).toMatchObject({ status: 'retired' });
  });
});

it('E02-REQ-112: the Member saves their profile between every attempt: 200', async () => {
  const { world, phoneOf } = await setUp();
  const pet = await seedBaby(world.kid.id);
  const own = await phoneOf('kid');
  const slow = overtaken(await phoneOf('admin'), savingProfile(own), false);

  await success(await retireMember(slow.phone, world.kid.id));

  expect(await stored(pet.id)).toMatchObject({ version: 2 });
});

describe('whoever retires is gone', () => {
  it.each([
    ['loses their role', (admin: Browser, id: string) => setRole(admin, id, 'member')],
    ['is retired', (admin: Browser, id: string) => retireMember(admin, id)],
  ])('E02-REQ-117: whoever acts %s: unauthenticated and no Carogotchi changes', async (_, undo) => {
    const { world, clock, phoneOf } = await setUp();
    const pet = await seedBaby(world.kid.id, { last_updated_at: TEST_NOW - 3400 * MINUTE });
    const [tutor, admin] = [await phoneOf('tutor'), await phoneOf('admin')];
    clock.advance(MINUTE);
    let answer = 0;
    const slow = overtaken(tutor, async () => {
      answer = (await undo(admin, world.tutor.id)).status;
    });

    await expectEnvelope(await retireMember(slow.phone, world.kid.id), 401, 'unauthenticated');

    expect(answer).toBe(200);
    expect(await stored(pet.id)).toEqual(pet);
    expect(await facts()).toEqual([]);
  });
});

describe('a reactivation and a read of another Member', () => {
  async function away() {
    const context = await setUp();
    const pet = await seedBaby(context.world.kid.id, { food: 5000 });
    await context.retire();
    context.clock.advance(AWAY);
    const admin = await context.phoneOf('admin');
    const other = await context.phoneOf('other');
    return { ...context, pet, admin, other };
  }

  const moved = { stats: stats(5000, 7200, 7200, 7200), wellbeing: 'well', version: 3 };

  it('E02-REQ-114, E02-REQ-116: before the batch not_found, after it the moved state', async () => {
    const { world, admin, other } = await away();
    let during: Response | undefined;
    const slow = overtaken(admin, async () => {
      during = await listPetsOf(other, world.kid.id);
    });

    await success(await reactivateMember(slow.phone, world.kid.id));

    await expectEnvelope(during as Response, 404, 'not_found');
    const after = await success(await listPetsOf(other, world.kid.id));
    expect(after.body.carogotchis).toMatchObject([moved]);
  });

  it('E02-REQ-119: at once, never a state in between', async () => {
    const { world, admin, other } = await away();

    const [reactivation, read] = await Promise.all([
      reactivateMember(admin, world.kid.id),
      listPetsOf(other, world.kid.id),
    ]);

    expect(reactivation.status).toBe(200);
    if (read.status === 404) await expectEnvelope(read, 404, 'not_found');
    else expect((await success(read)).body.carogotchis).toMatchObject([moved]);
  });
});
