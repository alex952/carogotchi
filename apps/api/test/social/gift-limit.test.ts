/** One gift and five Emotes for each Member and Clan day, and in what order they are refused (R77 to R84). */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  clockOf,
  DAY,
  expectRefusal,
  FIVE_THOUSAND,
  kept,
  MINUTE,
  NOW,
  setUp,
} from '../collection/setup';
import { answerOf } from '../support/admin';
import { expectStateChanged, success } from '../support/adoption';
import type { Browser } from '../support/browser';
import {
  adopt,
  DAILY_MAX,
  FULL,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedReadyEgg,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { rowById, rows, update } from '../support/inspect';
import { seedStack } from '../support/items';
import { clanDay } from '../support/seams';
import {
  emoted,
  gifted,
  held,
  helped,
  KINDS,
  LIMITS,
  NINE,
  pageOf,
  seedAllItems,
  seedNeedy,
  seedSick,
  sendEmote,
  sendGift,
  sendHelp,
  TOYS,
  told,
  usesOf,
  visited,
} from '../support/social';

beforeEach(resetDatabase);

const HOUR = 60 * MINUTE;

/** The kid, with two of each item, and one of the other Family that takes any of them. */
async function neighbours() {
  const context = await setUp();
  const pet = await seedSick(context.world.other.id);
  await seedAllItems(context.world.kid.id, 2);
  return { ...context, pet, phone: await context.phoneOf('kid') };
}

/** `daily_limit_reached` without `details`, and nothing at all has been saved. */
async function expectSpent(send: () => Promise<Response>) {
  const before = await kept();
  const { error } = await expectEnvelope(await send(), 409, 'daily_limit_reached');
  expect(Object.keys(error).sort()).toEqual(['code', 'requestId']);
  expect(await kept()).toEqual(before);
}

const INVALID_ITEM = {
  status: 422,
  code: 'validation_failed',
  details: { fields: ['itemId'] },
};

describe('the second gift of the day', () => {
  it('E06-REQ-70, E06-REQ-87 (R79, R81): is refused with a `baya` that fits, and with anything, to anybody', async () => {
    const { world, pet, phone } = await neighbours();
    expect(LIMITS.gift).toBe(1);

    expect((await gifted(await sendGift(phone, pet.id, 'galleta'))).interactions.gift).toEqual({
      used: 1,
      max: 1,
    });

    const others = [pet, await seedSick(world.tutor.id), await seedSick(world.admin.id)];
    for (const { id } of others) {
      for (const itemId of NINE) await expectSpent(() => sendGift(phone, id, itemId));
    }
    expect(await usesOf(world.kid.id)).toEqual({ gift: 1 });
    expect(await held(world.kid.id)).toMatchObject({ galleta: 1, baya: 2 });
  });

  it.each(['tirita', 'pelota'])(
    'E06-REQ-70 (R81): nor does a `%s` leave room for another',
    async (first) => {
      const { pet, phone } = await neighbours();
      await gifted(await sendGift(phone, pet.id, first));

      for (const itemId of ['baya', TOYS[1]]) {
        await expectSpent(() => sendGift(phone, pet.id, itemId));
      }
    },
  );

  it('E06-REQ-70 (R81): is of each Member, and not of the Carogotchi nor of its owner', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    for (const { id } of [world.tutor, world.other]) await seedUsage(id, LIMITS.gift, NOW, 'gift');
    await seedStack(world.tutor.id, 'baya', 1);

    await gifted(await sendGift(phone, pet.id, 'baya'));

    const tutor = await phoneOf('tutor');
    await expectSpent(() => sendGift(tutor, pet.id, 'baya'));
  });
});

describe('the sixth Emote of the day', () => {
  it('E06-REQ-76 (R79, R81): is refused, whichever it is and whoever it is for', async () => {
    const { world, pet, phone } = await neighbours();
    expect(LIMITS.emote).toBe(5);
    const egg = await seedReadyEgg(world.tutor.id);
    // Of any kind and to any of them: they share the five.
    const used = [];
    for (const [id, emoteId] of [
      [pet.id, 'hola'],
      [egg.id, 'corazon'],
      [pet.id, 'hola'],
      [pet.id, 'risa'],
      [egg.id, 'bien'],
    ] as const) {
      used.push((await emoted(await sendEmote(phone, id, emoteId))).interactions.emote.used);
    }
    expect(used).toEqual([1, 2, 3, 4, 5]);

    for (const id of [pet.id, egg.id]) {
      for (const emoteId of ['hola', 'animo', 'te-echo-de-menos']) {
        await expectSpent(() => sendEmote(phone, id, emoteId));
      }
    }
    expect(await usesOf(world.kid.id)).toEqual({ emote: 5 });
  });

  it('E06-REQ-76 (R81): is of each Member', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    for (const { id } of [world.tutor, world.other]) {
      await seedUsage(id, LIMITS.emote, NOW, 'emote');
    }

    await emoted(await sendEmote(phone, pet.id));

    const tutor = await phoneOf('tutor');
    await expectSpent(() => sendEmote(tutor, pet.id));
  });
});

describe('none counts for another (R82)', () => {
  const SPENT = { visit: LIMITS.visit, help: LIMITS.help, gift: LIMITS.gift, emote: LIMITS.emote };
  const DOES = {
    help: async (phone: Browser, id: string) => helped(await sendHelp(phone, id)),
    gift: async (phone: Browser, id: string) => gifted(await sendGift(phone, id, 'baya')),
    emote: async (phone: Browser, id: string) => emoted(await sendEmote(phone, id)),
  } as const;

  it.each(['help', 'gift', 'emote'] as const)(
    'E06-REQ-70, E06-REQ-76: with all the others and the 400 commands spent, one «%s» is accepted',
    async (kind) => {
      const { world, pet, phone } = await neighbours();
      const { [kind]: _, ...others } = SPENT;
      const before: Record<string, number> = { ...others, command: DAILY_MAX };
      for (const [type, count] of Object.entries(before)) {
        await seedUsage(world.kid.id, count, NOW, type);
      }

      const { interactions } = await DOES[kind](phone, pet.id);

      expect(interactions[kind].used).toBe(1);
      expect(await usesOf(world.kid.id)).toEqual({ ...before, [kind]: 1 });
    },
  );

  it('E06-REQ-70, E06-REQ-76: with the gift and the Emotes spent, all the rest is still done', async () => {
    const { world, pet, phone } = await neighbours();
    await seedUsage(world.kid.id, LIMITS.gift, NOW, 'gift');
    await seedUsage(world.kid.id, LIMITS.emote, NOW, 'emote');
    const own = await seedNeedy(world.kid.id);

    for (const kind of KINDS) await helped(await sendHelp(phone, pet.id, kind));
    await visited(phone, pet.id);
    await success(await takeCare(phone, own.id, 'feed'));

    expect(await usesOf(world.kid.id)).toEqual({
      gift: 1,
      emote: 5,
      help: 3,
      visit: 1,
      command: 1,
    });
  });

  it('E06-REQ-70, E06-REQ-76: of the owner, neither spends anything', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    await seedUsage(world.other.id, DAILY_MAX - 1);

    await gifted(await sendGift(phone, pet.id, 'baya'));
    await emoted(await sendEmote(phone, pet.id));
    await success(await takeCare(await phoneOf('other'), pet.id, 'clean'));

    expect(await usesOf(world.other.id)).toEqual({ command: DAILY_MAX });
  });
});

describe('the Clan day', () => {
  /** Example G of the design: the night in which Madrid changes its clocks. */
  const LAST = Date.parse('2027-03-27T22:59:59Z');
  const FIRST = Date.parse('2027-03-27T23:00:00Z');

  it.each(['gift', 'emote'] as const)(
    'E06-REQ-70, E06-REQ-76 (R82): example G, for a %s',
    async (type) => {
      const { world, clock, phoneOf } = await setUp();
      expect([LAST, FIRST]).toEqual([1806188399000, 1806188400000]);
      expect([LAST, FIRST].map(clanDay)).toEqual(['2027-03-27', '2027-03-28']);
      await seedStack(world.kid.id, 'baya', 1);
      clock.advance(LAST - NOW);
      const pet = await seedSick(world.other.id, { last_updated_at: LAST });
      await seedUsage(world.kid.id, LIMITS[type], LAST, type);
      const phone = await phoneOf('kid');
      const send = () =>
        type === 'gift' ? sendGift(phone, pet.id, 'baya') : sendEmote(phone, pet.id);

      await expectSpent(send);
      clock.advance(999);
      await expectSpent(send);
      clock.advance(1);
      expect(clock.now()).toBe(FIRST);
      const sent = await success(await send());

      expect(sent.body.interactions).toMatchObject({ [type]: { used: 1 } });
      expect(await rows('daily_usage')).toEqual(
        expect.arrayContaining([
          {
            member_id: world.kid.id,
            usage_type: type,
            clan_day: '2027-03-27',
            count: LIMITS[type],
          },
          { member_id: world.kid.id, usage_type: type, clan_day: '2027-03-28', count: 1 },
        ]),
      );
    },
  );

  it.each(['gift', 'emote'] as const)(
    'E06-REQ-70, E06-REQ-76 (R82): in summer it changes at 22:00 UTC, and not at midnight, for a %s',
    async (type) => {
      const { world, clock, phoneOf } = await setUp();
      // 1 July 2026, at 12:00 UTC.
      clock.advance(Date.UTC(2026, 6, 1, 12) - NOW);
      const july = clock.now();
      await seedStack(world.kid.id, 'baya', 3);
      const pet = await seedSick(world.other.id, { last_updated_at: july });
      await seedUsage(world.kid.id, LIMITS[type], july, type);
      const phone = await phoneOf('kid');
      const send = () =>
        type === 'gift' ? sendGift(phone, pet.id, 'baya') : sendEmote(phone, pet.id);

      clock.advance(10 * HOUR - 1);
      await expectSpent(send);
      clock.advance(1);
      await success(await send());
      // 00:00:01 UTC, which is still the same Clan day.
      clock.advance(2 * HOUR + 1000);
      if (type === 'gift') await expectSpent(send);
      else expect((await emoted(await send())).interactions.emote.used).toBe(2);
    },
  );
});

describe('the order of the refusals', () => {
  it('E06-REQ-68 (R77): an item that there is not goes first of all, whatever the Carogotchi is like', async () => {
    const { world, pet, phone } = await neighbours();
    await seedUsage(world.kid.id, LIMITS.gift, NOW, 'gift');
    // Units of one that the content does not have, too.
    await seedStack(world.kid.id, 'no-such-item', 3);
    const egg = await seedCarogotchi(world.other.id);

    for (const { id } of [pet, egg]) {
      for (const itemId of ['no-such-item', 'never-heard-of']) {
        const before = await kept();
        expect(await told(await sendGift(phone, id, itemId))).toEqual(INVALID_ITEM);
        expect(await kept()).toEqual(before);
      }
    }
  });

  it.each([
    ['without a row', false],
    ['with a stack at 0', true],
  ])(
    'E06-REQ-67 (R77): `no_item` %s goes before the reason of the game and the limit',
    async (_, row) => {
      const { world, phoneOf } = await setUp();
      const { kid, other, tutor } = world;
      if (row) await seedAllItems(kid.id, 0);
      // What others have is not theirs.
      await seedAllItems(other.id);
      await seedAllItems(tutor.id);
      await seedUsage(kid.id, LIMITS.gift, NOW, 'gift');
      const phone = await phoneOf('kid');
      const pets = [
        await seedCarogotchi(other.id),
        await seedAdult(other.id, { asleep: 1, energy: 100 }),
        await seedBaby(other.id, FULL),
        await seedSick(other.id),
      ];

      for (const { id } of pets) {
        for (const itemId of ['baya', 'tirita', 'pelota']) {
          await expectRefusal(() => sendGift(phone, id, itemId), 'no_item');
        }
      }
    },
  );

  it('E06-REQ-70 (R77, R79): the reason of the game goes before a spent limit', async () => {
    const { world, pet, phone } = await neighbours();
    await seedUsage(world.kid.id, LIMITS.gift, NOW, 'gift');
    const { other } = world;
    const cases = [
      [await seedCarogotchi(other.id), 'baya', 'egg'],
      [await seedCarogotchi(other.id), 'pelota', 'egg'],
      [await seedAdult(other.id, { asleep: 1, energy: 100 }), 'baya', 'asleep'],
      [await seedBaby(other.id, FULL), 'baya', 'not_needed'],
      [await seedSick(other.id, { food: 7000 }), 'baya', 'not_needed'],
      [await seedBaby(other.id, FIVE_THOUSAND), 'tirita', 'not_sick'],
    ] as const;

    for (const [{ id }, itemId, reason] of cases) {
      await expectRefusal(() => sendGift(phone, id, itemId), reason);
    }
    // And what would fit gets the limit.
    for (const itemId of ['baya', 'tirita', 'pelota']) {
      await expectSpent(() => sendGift(phone, pet.id, itemId));
    }
  });

  it('E06-REQ-78 (R77, R78): the receipt goes before `no_item`, the reason and the limit', async () => {
    const { world, phone } = await neighbours();
    const pet = await seedNeedy(world.other.id, { food: 5000 });
    await seedUsage(world.kid.id, LIMITS.emote - 1, NOW, 'emote');
    const [gift, emote] = [{ commandId: newCommandId() }, { commandId: newCommandId() }];

    // They spend the last ones and fill the meter: none of it is told to whoever asks again.
    const first = await success(await sendGift(phone, pet.id, 'baya', gift));
    const second = await success(await sendEmote(phone, pet.id, 'bien', emote));

    expect((await success(await sendGift(phone, pet.id, 'baya', gift))).body).toStrictEqual(
      first.body,
    );
    expect((await success(await sendEmote(phone, pet.id, 'bien', emote))).body).toStrictEqual(
      second.body,
    );
    await expectRefusal(() => sendGift(phone, pet.id, 'baya'), 'not_needed');
    await expectSpent(() => sendEmote(phone, pet.id, 'bien'));
  });
});

describe('a refusal (R80)', () => {
  it('E06-REQ-70: spends nothing, however many there are', async () => {
    const { world, pet, phone } = await neighbours();
    const full = await seedBaby(world.other.id);

    for (let sent = 0; sent < 3; sent += 1) {
      await expectRefusal(() => sendGift(phone, full.id, 'baya'), 'not_needed');
      await expectRefusal(() => sendGift(phone, full.id, 'jarabe'), 'not_sick');
    }

    expect(await usesOf(world.kid.id)).toEqual({});
    await gifted(await sendGift(phone, pet.id, 'baya'));
  });

  it('E06-REQ-70, E06-REQ-78: leaves no receipt: the same `commandId` is then accepted', async () => {
    const { pet, phone } = await neighbours();
    const command = { commandId: newCommandId() };
    await update('carogotchis', pet.id, { asleep: 1 });
    await expectStateChanged(await sendGift(phone, pet.id, 'baya', command), 'asleep');
    await update('carogotchis', pet.id, { asleep: 0 });

    await gifted(await sendGift(phone, pet.id, 'baya', command));

    expect(await rows('command_receipts')).toHaveLength(1);
  });
});

it('E06-REQ-70, E06-REQ-76: whoever has none left still reads and visits, sees that there are none, and has more tomorrow', async () => {
  const { world, pet, phone } = await neighbours();
  await seedUsage(world.kid.id, LIMITS.gift, NOW, 'gift');
  await seedUsage(world.kid.id, LIMITS.emote, NOW, 'emote');

  expect((await pageOf(phone, pet.id)).interactions).toMatchObject({
    gift: { used: 1, max: 1 },
    emote: { used: 5, max: 5 },
  });
  await visited(phone, pet.id);

  expect(await answerOf(await sendGift(phone, pet.id, 'baya'))).toBe('409 daily_limit_reached');
  const tomorrow = clockOf(phone, DAY);
  expect((await gifted(await sendGift(tomorrow, pet.id, 'baya'))).interactions.gift.used).toBe(1);
  expect((await emoted(await sendEmote(tomorrow, pet.id))).interactions.emote.used).toBe(1);
});

it('R84 (D-E06-38): neither leaves the first care of a day done for its author', async () => {
  const { world, pet, phone } = await neighbours();
  await gifted(await sendGift(phone, pet.id, 'baya'));
  await emoted(await sendEmote(phone, pet.id));
  expect(await rows('streaks')).toEqual(
    (await rows('streaks')).filter(({ member_id }) => member_id === world.other.id),
  );
  // Nor does either count as the first Carogotchi: they can still adopt.
  expect((await adopt(phone)).status).toBe(201);
  expect(await rowById('carogotchis', pet.id)).toMatchObject({ version: 2 });
});
