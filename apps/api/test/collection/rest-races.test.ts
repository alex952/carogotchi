/** «Two commands at once»: something happens between the read of a command and its batch. */
import { items } from '@caromagotchi/content/data';
import { beforeEach, describe, expect, it } from 'vitest';
import { answerOf } from '../support/admin';
import {
  answer,
  expectStateChanged,
  factTypes,
  stored,
  success,
  usageOf,
} from '../support/adoption';
import type { Browser } from '../support/browser';
import {
  bringHome,
  DAILY_MAX,
  newCommandId,
  renamePet,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedResting,
  seedUsage,
  sendToRest,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { rows, update } from '../support/inspect';
import { seedStack, stacksOf, takeCareWith } from '../support/items';
import { retireMember } from '../support/retirement';
import {
  COMMANDS,
  clockOf,
  DAY,
  FIVE_THOUSAND,
  kept,
  NOW as L,
  MINUTE,
  member,
  overtaken,
  setUp,
  stats,
} from './setup';

beforeEach(resetDatabase);

const atHome = async (memberId: string) =>
  (await rows('carogotchis')).filter((row) => row.member_id === memberId && row.resting === 0);

const codes = async (responses: Response[]) =>
  Promise.all(
    responses.map(async (response) => {
      if (response.status === 200) return '200';
      const { error } = (await response.json()) as {
        error: { code: string; details?: { reason?: string } };
      };
      return error.details?.reason ?? error.code;
    }),
  );

const versionOf = async (memberId: string) => Number((await member(memberId)).version);

describe('the last place at home', () => {
  it('E05-REQ-13: of 10 that come home at once, one does and nine read home_full', async () => {
    const { world, phoneOf } = await setUp();
    const kid = world.kid.id;
    await seedAdult(kid);
    await seedCarogotchi(kid);
    const resting = await Promise.all(Array.from({ length: 10 }, () => seedResting(kid)));
    const phone = await phoneOf('kid');
    const before = await versionOf(kid);

    const answers = await codes(await Promise.all(resting.map(({ id }) => bringHome(phone, id))));

    expect(answers.sort()).toEqual(['200', ...Array<string>(9).fill('home_full')]);
    expect(await atHome(kid)).toHaveLength(3);
    expect(await versionOf(kid)).toBe(before + 1);
    expect(await rows('command_receipts')).toHaveLength(1);
    expect(await usageOf(kid)).toMatchObject([{ count: 1 }]);
  });

  it.each([
    ['another one that comes home', (phone: Browser, id: string) => bringHome(phone, id)],
    // As the eggs of story 5.2 will.
    ['an egg', async (_: Browser, __: string, kid: string) => seedCarogotchi(kid)],
  ])('E05-REQ-13: overtaken by %s, it reads home_full and saves nothing', async (_, takes) => {
    const { world, phoneOf } = await setUp();
    const kid = world.kid.id;
    await seedAdult(kid);
    await seedBaby(kid);
    const [slowOne, quick] = [await seedResting(kid), await seedResting(kid)];
    const own = await phoneOf('kid');
    let before: unknown;
    const slow = overtaken(own, async () => {
      await takes(own, quick.id, kid);
      before = await kept();
    });

    await expectStateChanged(await bringHome(slow.phone, slowOne.id), 'home_full');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
    expect(await atHome(kid)).toHaveLength(3);
  });
});

describe('the one that has to stay', () => {
  it('E05-REQ-77: of two that go to rest at once, one does and the other is last_at_home', async () => {
    const { world, phoneOf } = await setUp();
    const kid = world.kid.id;
    // An egg does not count as the one that stays.
    await seedCarogotchi(kid);
    const pets = [await seedAdult(kid), await seedAdult(kid)];
    const phone = await phoneOf('kid');
    const before = await versionOf(kid);

    const answers = await codes(await Promise.all(pets.map(({ id }) => sendToRest(phone, id))));

    expect(answers.sort()).toEqual(['200', 'last_at_home']);
    expect((await atHome(kid)).map(({ stage }) => stage).sort()).toEqual(['adult', 'egg']);
    expect(await versionOf(kid)).toBe(before + 1);
  });

  it('E05-REQ-77: overtaken by the other, it is last_at_home and stays as it was', async () => {
    const { world, phoneOf } = await setUp();
    const kid = world.kid.id;
    const [one, two] = [await seedAdult(kid), await seedAdult(kid)];
    const own = await phoneOf('kid');
    let before: unknown;
    const slow = overtaken(own, async () => {
      await success(await sendToRest(own, two.id));
      before = await kept();
    });

    await expectStateChanged(await sendToRest(slow.phone, one.id), 'last_at_home');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
    expect(await stored(one.id)).toEqual(one);
  });

  it('E05-REQ-14: a rest that another coming home overtakes: both are applied', async () => {
    const { world, phoneOf } = await setUp();
    const kid = world.kid.id;
    await seedBaby(kid);
    const [goes, comes] = [await seedAdult(kid), await seedResting(kid)];
    const own = await phoneOf('kid');
    const before = await versionOf(kid);
    const slow = overtaken(own, async () => success(await bringHome(own, comes.id)));

    await success(await sendToRest(slow.phone, goes.id));

    expect(await stored(goes.id)).toMatchObject({ resting: 1 });
    expect(await stored(comes.id)).toMatchObject({ resting: 0 });
    expect(await versionOf(kid)).toBe(before + 2);
  });
});

describe('with a care of the same one', () => {
  const HUNGRY = { ...FIVE_THOUSAND, food: 2000 };

  it('E05-REQ-14: a rest that a care overtakes repeats, and keeps what the care did', async () => {
    const { world, clock, phoneOf } = await setUp();
    await seedBaby(world.kid.id);
    const pet = await seedAdult(world.kid.id, HUNGRY);
    clock.advance(10 * MINUTE);
    const own = await phoneOf('kid');
    const slow = overtaken(own, async () => success(await takeCare(own, pet.id, 'feed')));

    await success(await sendToRest(slow.phone, pet.id));

    expect(slow.guardedBatches()).toBe(2);
    expect(await stored(pet.id)).toMatchObject({
      ...stats(1980 + 2880, 4980, 4980, 4980),
      resting: 1,
      rested_at: clock.now(),
      version: 3,
    });
    expect(await factTypes()).toEqual(['care.performed']);
  });

  it('E05-REQ-14: a care that the rest overtakes repeats, and reads `resting`', async () => {
    const { world, phoneOf } = await setUp();
    await seedBaby(world.kid.id);
    const pet = await seedAdult(world.kid.id, HUNGRY);
    const own = await phoneOf('kid');
    let before: unknown;
    const slow = overtaken(own, async () => {
      await success(await sendToRest(own, pet.id));
      before = await kept();
    });

    await expectStateChanged(await takeCare(slow.phone, pet.id, 'feed'), 'resting');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
  });

  it('E05-REQ-06, E05-REQ-14: and one with an item does not spend it', async () => {
    const { world, phoneOf } = await setUp();
    const kid = world.kid.id;
    await seedBaby(kid);
    const pet = await seedAdult(kid, HUNGRY);
    const food = String(items.find(({ kind }) => kind === 'food')?.id);
    await seedStack(kid, food, 1);
    const own = await phoneOf('kid');
    const slow = overtaken(own, async () => success(await sendToRest(own, pet.id)));

    await expectStateChanged(await takeCareWith(slow.phone, pet.id, 'feed', food), 'resting');

    expect(await stacksOf(kid)).toMatchObject([{ item_id: food, quantity: 1, version: 1 }]);
  });

  it('E05-REQ-14: at once, they leave one of the two orders', async () => {
    const { world, phoneOf } = await setUp();
    await seedBaby(world.kid.id);
    const pet = await seedAdult(world.kid.id, HUNGRY);
    const phone = await phoneOf('kid');

    const [care, rest] = await codes(
      await Promise.all([takeCare(phone, pet.id, 'feed'), sendToRest(phone, pet.id)]),
    );

    expect(rest).toBe('200');
    expect(['200', 'resting']).toContain(care);
    expect(await stored(pet.id)).toMatchObject({
      food: care === '200' ? 4880 : 2000,
      resting: 1,
      version: care === '200' ? 3 : 2,
    });
  });
});

describe.each(COMMANDS)('«$name» twice', ({ name, send, ready, after }) => {
  it('E05-REQ-22: with the same commandId, overtaken by its twin, answers what the twin saved', async () => {
    const { world, clock, phoneOf } = await setUp();
    const pet = await ready(world.kid.id);
    const own = await phoneOf('kid');
    const commandId = newCommandId();
    let twin: Awaited<ReturnType<typeof answer>> | undefined;
    const slow = overtaken(own, async () => {
      twin = await answer(await send(own, pet.id, commandId));
      clock.advance(1000);
    });

    const late = await answer(await send(slow.phone, pet.id, commandId));

    expect(twin?.status).toBe(200);
    expect(late).toEqual(twin);
    expect(await stored(pet.id)).toMatchObject({ ...after, version: 2 });
    expect(await rows('command_receipts')).toHaveLength(1);
    expect(await usageOf(world.kid.id)).toMatchObject([{ count: 1 }]);
  });

  it('E05-REQ-22: with the same commandId at once, one effect and two equal answers', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await ready(world.kid.id);
    const phone = await phoneOf('kid');
    const before = await versionOf(world.kid.id);
    const commandId = newCommandId();

    const [one, two] = await Promise.all([
      send(phone, pet.id, commandId),
      send(phone, pet.id, commandId),
    ]);

    const first = await answer(one);
    expect(first.status).toBe(200);
    expect(await answer(two)).toEqual(first);
    expect(await versionOf(world.kid.id)).toBe(before + 1);
  });

  it('E05-REQ-22: with another commandId, there is nothing left to do', async () => {
    const { world, phoneOf } = await setUp();
    // Another two, so that nothing else refuses it.
    await seedAdult(world.kid.id);
    const pet = await ready(world.kid.id);
    const own = await phoneOf('kid');
    let before: unknown;
    const slow = overtaken(own, async () => {
      await success(await send(own, pet.id));
      before = await kept();
    });

    await expectStateChanged(
      await send(slow.phone, pet.id),
      name === 'rest' ? 'resting' : 'not_resting',
    );

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
  });

  it('D-E05-21: the use of the day goes from 399 to 400 before the batch: nothing is saved', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await ready(world.kid.id);
    await seedUsage(world.kid.id, DAILY_MAX - 1);
    let before: unknown;
    const slow = overtaken(await phoneOf('kid'), async () => {
      await testEnv.DB.prepare('UPDATE daily_usage SET count = ?').bind(DAILY_MAX).run();
      before = await kept();
    });

    await expectEnvelope(await send(slow.phone, pet.id), 409, 'daily_limit_reached');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
  });
});

describe.each(COMMANDS)('«$name» and the retirement of its owner', ({ send, ready }) => {
  it('E05-REQ-14: the retirement wins: unauthenticated, and nothing saved', async () => {
    const { world, retire, phoneOf } = await setUp();
    const pet = await ready(world.kid.id);
    let before: unknown;
    const slow = overtaken(await phoneOf('kid'), async () => {
      await retire();
      before = await kept();
    });

    await expectEnvelope(await send(slow.phone, pet.id), 401, 'unauthenticated');

    expect(before).toBeDefined();
    expect(await kept()).toEqual(before);
  });

  it('E05-REQ-14: also one that leaves the Carogotchis alone, as in its third attempt', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await ready(world.kid.id);
    const slow = overtaken(await phoneOf('kid'), () =>
      update('members', world.kid.id, { status: 'retired', pin_hmac: null, pin_salt: null }),
    );

    await expectEnvelope(await send(slow.phone, pet.id), 401, 'unauthenticated');

    expect(await stored(pet.id)).toEqual(pet);
    expect(await rows('command_receipts')).toEqual([]);
  });
});

describe('before the batch of the retirement', () => {
  const [A_DAY_AWAY, AN_HOUR] = [DAY, 60 * MINUTE];

  it('E05-REQ-14, E05-REQ-24: a rest: the retirement goes through, and it comes home as it was', async () => {
    const { world, clock, phoneOf, comeBack } = await setUp();
    await seedBaby(world.kid.id);
    const pet = await seedAdult(world.kid.id, FIVE_THOUSAND);
    clock.advance(600 * MINUTE);
    const own = await phoneOf('kid');
    let rested: unknown;
    const slow = overtaken(await phoneOf('admin'), async () => {
      await success(await sendToRest(own, pet.id));
      rested = await stored(pet.id);
    });

    await success(await retireMember(slow.phone, world.kid.id));

    expect(await member(world.kid.id)).toMatchObject({ status: 'retired' });
    expect(await stored(pet.id), 'nothing else is done to it').toEqual(rested);
    clock.advance(A_DAY_AWAY);
    const back = await comeBack();
    await success(await bringHome(back, pet.id));
    clock.advance(AN_HOUR);
    await success(await sendToRest(back, pet.id));
    expect(await stored(pet.id)).toMatchObject(stats(3680, 3680, 3680, 3680));
  });

  it('E05-REQ-14, E05-REQ-24: a coming home: the same, with the time until it was retired', async () => {
    const { world, clock, phoneOf, comeBack } = await setUp();
    await seedBaby(world.kid.id);
    const pet = await seedResting(world.kid.id, L, FIVE_THOUSAND);
    // The phone of the kid is five minutes behind: it is saved as of `L`.
    const own = clockOf(await phoneOf('kid'), 0);
    clock.advance(5 * MINUTE);
    const slow = overtaken(await phoneOf('admin'), async () =>
      success(await bringHome(own, pet.id)),
    );

    await success(await retireMember(slow.phone, world.kid.id));

    expect(await member(world.kid.id)).toMatchObject({ status: 'retired' });
    expect(await stored(pet.id)).toMatchObject({ resting: 0, rested_at: null });
    clock.advance(A_DAY_AWAY);
    const back = await comeBack();
    clock.advance(AN_HOUR);
    await success(await sendToRest(back, pet.id));
    expect(await stored(pet.id)).toMatchObject(stats(4870, 4870, 4870, 4870));
    expect(await factTypes()).toEqual([]);
  });
});

describe('with a rename', () => {
  it.each(['tutor', 'admin'] as const)(
    'E05-REQ-07: that of the %s, overtaken by the rest, is not_found and changes no name',
    async (who) => {
      const { world, phoneOf } = await setUp();
      await seedBaby(world.kid.id);
      const pet = await seedAdult(world.kid.id);
      const own = await phoneOf('kid');
      let before: unknown;
      const slow = overtaken(await phoneOf(who), async () => {
        await success(await sendToRest(own, pet.id));
        before = await kept();
      });

      expect(await answerOf(await renamePet(slow.phone, pet.id))).toBe('404 not_found');

      expect(before).toBeDefined();
      expect(await kept()).toEqual(before);
      expect(await stored(pet.id)).toMatchObject({ name: 'Brote', resting: 1 });
    },
  );

  it('E05-REQ-79: that of its owner, overtaken by the rest, is applied and it goes on resting', async () => {
    const { world, clock, phoneOf } = await setUp();
    await seedBaby(world.kid.id);
    const pet = await seedAdult(world.kid.id, FIVE_THOUSAND);
    clock.advance(600 * MINUTE);
    const own = await phoneOf('kid');
    let rested: Record<string, unknown> = {};
    const slow = overtaken(own, async () => {
      await success(await sendToRest(own, pet.id));
      rested = await stored(pet.id);
    });

    await success(await renamePet(slow.phone, pet.id, 'Musgo'));

    expect(await stored(pet.id)).toEqual({ ...rested, name: 'Musgo', version: 3 });
  });

  it('E05-REQ-14, E05-REQ-79: a rest overtaken by one keeps the new name', async () => {
    const { world, phoneOf } = await setUp();
    await seedBaby(world.kid.id);
    const pet = await seedAdult(world.kid.id);
    const own = await phoneOf('kid');
    const slow = overtaken(own, async () => success(await renamePet(own, pet.id, 'Musgo')));

    await success(await sendToRest(slow.phone, pet.id));

    expect(await stored(pet.id)).toMatchObject({ name: 'Musgo', resting: 1, version: 3 });
  });
});
