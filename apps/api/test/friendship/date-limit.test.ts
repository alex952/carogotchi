/** One date for each Member and Clan day, and in what order they are refused (R149 to R155). */
import { beforeEach, describe, expect, it } from 'vitest';
import { clockOf, DAY, MINUTE, NOW, setUp } from '../collection/setup';
import { success } from '../support/adoption';
import type { Browser } from '../support/browser';
import {
  DAILY_MAX,
  FULL,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedReadyEgg,
  seedResting,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import {
  dated,
  dateFacts,
  everythingKept,
  expectRefusedAs,
  friendships,
  neighbours,
  ROOMY,
  SPENT,
  sendDate,
  stateChanged,
} from '../support/friendship';
import { rows, update } from '../support/inspect';
import { seedStack } from '../support/items';
import { clanDay } from '../support/seams';
import {
  emoted,
  gifted,
  helped,
  LIMITS,
  pageOf,
  seedSick,
  sendEmote,
  sendGift,
  sendHelp,
  usesOf,
  visited,
} from '../support/social';

beforeEach(resetDatabase);

const HOUR = 60 * MINUTE;

describe('the second date of the day (R153)', () => {
  it('E07-REQ-16: is refused whichever goes and whoever it is with, without `details`', async () => {
    const { world, mine, pet, phone } = await neighbours();
    expect(LIMITS.date).toBe(1);
    const second = await seedBaby(world.kid.id, ROOMY);
    const others = [pet, await seedSick(world.tutor.id), await seedBaby(world.admin.id, FULL)];

    const { interactions } = await dated(await sendDate(phone, pet.id, mine.id));
    expect(interactions.date).toEqual({ used: 1, max: 1 });

    for (const { id } of others) {
      for (const own of [mine, second]) {
        await expectRefusedAs(() => sendDate(phone, id, own.id), SPENT);
      }
    }
    const { error } = await expectEnvelope(
      await sendDate(phone, pet.id, mine.id),
      409,
      'daily_limit_reached',
    );
    expect(Object.keys(error).sort()).toEqual(['code', 'requestId']);
    expect(await usesOf(world.kid.id)).toEqual({ date: 1 });
    expect(await dateFacts()).toHaveLength(1);
  });

  it('E07-REQ-16 (R154): is of each Member: its owner can have theirs with the same pair', async () => {
    const { world, mine, pet, phone, phoneOf } = await neighbours();
    const cousin = await seedBaby(world.tutor.id, ROOMY);
    await dated(await sendDate(phone, pet.id, mine.id));

    await dated(await sendDate(await phoneOf('other'), mine.id, pet.id));
    await dated(await sendDate(await phoneOf('tutor'), pet.id, cousin.id));

    for (const { id } of [world.kid, world.other, world.tutor]) {
      expect(await usesOf(id)).toEqual({ date: 1 });
    }
  });
});

describe('none counts for another (R154)', () => {
  const OTHERS = {
    help: LIMITS.help,
    gift: LIMITS.gift,
    emote: LIMITS.emote,
    visit: LIMITS.visit,
    command: DAILY_MAX,
  };

  it('E07-REQ-16: with all the others and the 400 commands spent, a date is accepted', async () => {
    const { world, mine, pet, phone } = await neighbours();
    for (const [type, count] of Object.entries(OTHERS)) {
      await seedUsage(world.kid.id, count, NOW, type);
    }

    const { interactions } = await dated(await sendDate(phone, pet.id, mine.id));

    expect(interactions).toMatchObject({
      help: { used: 3 },
      gift: { used: 1 },
      emote: { used: 5 },
      date: { used: 1 },
    });
    expect(await usesOf(world.kid.id)).toEqual({ ...OTHERS, date: 1 });
  });

  it('E07-REQ-16: with the date spent, all the rest is still done', async () => {
    const { world, mine, pet, phone } = await neighbours({ food: 2000 });
    await seedUsage(world.kid.id, LIMITS.date, NOW, 'date');
    await seedStack(world.kid.id, 'baya', 1);

    await helped(await sendHelp(phone, pet.id, 'clean'));
    await gifted(await sendGift(phone, pet.id, 'baya'));
    await emoted(await sendEmote(phone, pet.id));
    await visited(phone, pet.id);
    await success(await takeCare(phone, mine.id, 'feed'));

    expect(await usesOf(world.kid.id)).toEqual({
      date: 1,
      help: 1,
      gift: 1,
      emote: 1,
      visit: 1,
      command: 1,
    });
  });

  it('E07-REQ-10, E07-REQ-16 (R144): the other answers tell that the date is spent', async () => {
    const { world, pet, phone } = await neighbours();
    await seedStack(world.kid.id, 'baya', 1);
    await seedUsage(world.kid.id, 1, NOW, 'date');
    const spent = { used: 1, max: 1 };

    expect((await pageOf(phone, pet.id)).interactions?.date).toEqual(spent);
    expect((await helped(await sendHelp(phone, pet.id, 'clean'))).interactions.date).toEqual(spent);
    expect((await gifted(await sendGift(phone, pet.id, 'baya'))).interactions.date).toEqual(spent);
    expect((await emoted(await sendEmote(phone, pet.id))).interactions.date).toEqual(spent);
  });
});

describe('the Clan day (R153)', () => {
  /** The night in which Madrid changes its clocks. */
  const LAST = Date.parse('2027-03-27T22:59:59Z');
  const FIRST = Date.parse('2027-03-27T23:00:00Z');

  it('E07-REQ-16: a second before its midnight it is spent, and at midnight there is another', async () => {
    const { world, clock, phoneOf } = await setUp();
    expect([LAST, FIRST].map(clanDay)).toEqual(['2027-03-27', '2027-03-28']);
    clock.advance(LAST - NOW);
    const mine = await seedBaby(world.kid.id, { ...ROOMY, last_updated_at: LAST });
    const pet = await seedBaby(world.other.id, { ...ROOMY, last_updated_at: LAST });
    const phone = await phoneOf('kid');
    const send = () => sendDate(phone, pet.id, mine.id);
    await dated(await send());

    clock.advance(999);
    await expectRefusedAs(send, SPENT);
    clock.advance(1);
    expect(clock.now()).toBe(FIRST);

    expect((await dated(await send())).interactions.date).toEqual({ used: 1, max: 1 });
    const used = (day: string) => ({
      member_id: world.kid.id,
      usage_type: 'date',
      clan_day: day,
      count: 1,
    });
    expect(await rows('daily_usage')).toEqual([used('2027-03-27'), used('2027-03-28')]);
    expect(await friendships()).toMatchObject([{ points: 4, version: 2 }]);
    expect((await dateFacts()).map((fact) => (fact as { clan_day?: unknown }).clan_day)).toEqual([
      '2027-03-27',
      '2027-03-28',
    ]);
  });

  it('E07-REQ-16: in summer it changes at 22:00 UTC, and not at midnight', async () => {
    const { world, clock, phoneOf } = await setUp();
    clock.advance(Date.UTC(2026, 6, 1, 12) - NOW);
    const july = clock.now();
    const asNow = { ...FULL, last_updated_at: july + 10 * HOUR };
    const [mine, pet] = [
      await seedBaby(world.kid.id, asNow),
      await seedBaby(world.other.id, asNow),
    ];
    await seedUsage(world.kid.id, 1, july, 'date');
    const phone = await phoneOf('kid');
    const send = () => sendDate(phone, pet.id, mine.id);

    clock.advance(10 * HOUR - 1);
    await expectRefusedAs(send, SPENT);
    clock.advance(1);
    await dated(await send());
    // 00:00:01 UTC, which is still the same Clan day.
    clock.advance(2 * HOUR + 1000);
    await expectRefusedAs(send, SPENT);
  });
});

describe('the order of the refusals (R149 to R151)', () => {
  /** The kid with nothing left today and one of each kind on each side. */
  async function everyKind() {
    const context = await setUp();
    const { kid, other } = context.world;
    await seedUsage(kid.id, LIMITS.date, NOW, 'date');
    const asleep = { asleep: 1, energy: 100 } as const;
    return {
      phone: await context.phoneOf('kid'),
      own: {
        'one that can': await seedBaby(kid.id, ROOMY),
        'an egg': await seedCarogotchi(kid.id),
        'a ready egg': await seedReadyEgg(kid.id),
        'one that sleeps': await seedAdult(kid.id, asleep),
        'one that is sick': await seedSick(kid.id),
        'one that rests': await seedResting(kid.id),
      },
      visited: {
        'one that can': [await seedBaby(other.id, ROOMY), SPENT],
        'one that is sick': [await seedSick(other.id), SPENT],
        'one that is full': [await seedBaby(other.id, FULL), SPENT],
        'an egg': [await seedCarogotchi(other.id), stateChanged('egg')],
        'one that sleeps': [await seedAdult(other.id, asleep), stateChanged('asleep')],
        'one that is sick and sleeps': [
          await seedSick(other.id, { asleep: 1 }),
          stateChanged('asleep'),
        ],
      },
    } as const;
  }

  it('E07-REQ-14 to E07-REQ-16: own, then the visited one, and the limit only for what would be accepted', async () => {
    const { phone, own, visited: theirs } = await everyKind();

    for (const [what, mine] of Object.entries(own)) {
      for (const [whom, [pet, reason]] of Object.entries(theirs)) {
        await expectRefusedAs(
          () => sendDate(phone, pet.id, mine.id),
          what === 'one that can' ? reason : stateChanged('own_unavailable'),
          `${what} with ${whom}`,
        );
      }
    }
  });

  it('E07-REQ-16, E07-REQ-21 (R149): the receipt goes before the reason and the limit', async () => {
    const { mine, pet, phone } = await neighbours();
    const command = { commandId: newCommandId() };
    const first = await success(await sendDate(phone, pet.id, mine.id, command));
    await update('carogotchis', pet.id, { asleep: 1 });
    await update('carogotchis', mine.id, { wellbeing: 'sick' });

    const again = await success(await sendDate(phone, pet.id, mine.id, command));

    expect(again.body).toStrictEqual(first.body);
    await expectRefusedAs(() => sendDate(phone, pet.id, mine.id), stateChanged('own_unavailable'));
  });
});

describe('a refusal (R152)', () => {
  it('E07-REQ-16: spends nothing, however many there are', async () => {
    const { world, mine, pet, phone } = await neighbours();
    const [egg, asleep] = [
      await seedCarogotchi(world.other.id),
      await seedAdult(world.other.id, { asleep: 1, energy: 100 }),
    ];
    for (let sent = 0; sent < 3; sent += 1) {
      await expectRefusedAs(() => sendDate(phone, egg.id, mine.id), stateChanged('egg'));
      await expectRefusedAs(() => sendDate(phone, asleep.id, mine.id), stateChanged('asleep'));
    }

    expect(await usesOf(world.kid.id)).toEqual({});
    await dated(await sendDate(phone, pet.id, mine.id));
  });

  it('E07-REQ-16, E07-REQ-21: leaves no receipt: the same `commandId` is then accepted', async () => {
    const { mine, pet, phone } = await neighbours();
    const command = { commandId: newCommandId() };
    await update('carogotchis', pet.id, { asleep: 1 });
    await expectRefusedAs(() => sendDate(phone, pet.id, mine.id, command), stateChanged('asleep'));
    await update('carogotchis', pet.id, { asleep: 0 });

    await dated(await sendDate(phone, pet.id, mine.id, command));

    expect(await rows('command_receipts')).toHaveLength(1);
  });

  it('E07-REQ-16 (R152): only renews the session', async () => {
    const { world, clock, mine, pet, phone } = await neighbours();
    await seedUsage(world.kid.id, 1, NOW, 'date');
    const lastUsed = async () => (await rows('sessions'))[0]?.last_used_at;
    const before = await everythingKept();
    clock.advance(MINUTE);

    await expectRefusedAs(() => sendDate(phone, pet.id, mine.id), SPENT);

    expect(await lastUsed()).toBe(NOW + MINUTE);
    expect(await everythingKept()).toEqual(before);
  });
});

it('E07-REQ-16: whoever has none left still sees the friendship, and has another tomorrow', async () => {
  const { world, mine, pet, phone } = await neighbours();
  await seedUsage(world.kid.id, 1, NOW, 'date');

  const page = await pageOf(phone, pet.id);
  expect(page.interactions?.date).toEqual({ used: 1, max: 1 });
  expect(page.friendships).toMatchObject([{ myCarogotchiId: mine.id, points: 0 }]);

  const tomorrow = (one: Browser) => clockOf(one, DAY);
  expect((await pageOf(tomorrow(phone), pet.id)).interactions?.date).toEqual({ used: 0, max: 1 });
  await update('carogotchis', mine.id, { ...FULL, last_updated_at: NOW + DAY });
  await dated(await sendDate(tomorrow(phone), pet.id, mine.id));
});
