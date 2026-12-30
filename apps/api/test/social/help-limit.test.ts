/** Three helps for each Member and Clan day, and in what order one is refused (R15 to R21). */
import { beforeEach, describe, expect, it } from 'vitest';
import { clockOf, DAY, expectRefusal, kept, MINUTE, NOW, setUp } from '../collection/setup';
import { expectStateChanged, success } from '../support/adoption';
import {
  DAILY_MAX,
  FULL,
  newCommandId,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { rowById, rows, update } from '../support/inspect';
import { clanDay } from '../support/seams';
import {
  helped,
  KINDS,
  LIMITS,
  outcomeOf,
  pageOf,
  seedNeedy,
  seedSick,
  sendHelp,
  usesOf,
  visited,
} from '../support/social';

beforeEach(resetDatabase);

const HOUR = 60 * MINUTE;

async function neighbours() {
  const context = await setUp();
  const pet = await seedSick(context.world.other.id);
  return { ...context, pet, phone: await context.phoneOf('kid') };
}

/** `daily_limit_reached` without `details`, and nothing at all has been saved. */
async function expectSpent(send: () => Promise<Response>) {
  const before = await kept();
  const { error } = await expectEnvelope(await send(), 409, 'daily_limit_reached');
  expect(Object.keys(error).sort()).toEqual(['code', 'requestId']);
  expect(await kept()).toEqual(before);
}

describe('the fourth of the day', () => {
  it('E06-REQ-40, E06-REQ-60 (R16, R18): is refused, of any kind and to any of them, and nothing changes', async () => {
    const { world, pet, phone } = await neighbours();
    const [second, third] = [await seedNeedy(world.tutor.id), await seedNeedy(world.admin.id)];
    // Each of a kind and to one: they share the three.
    const used = [];
    for (const [at, { id }] of [pet, second, third].entries()) {
      const answer = await helped(await sendHelp(phone, id, KINDS[at]));
      used.push(answer.interactions.help.used);
    }
    expect(used).toEqual([1, 2, 3]);
    expect(LIMITS.help).toBe(3);

    const fresh = await seedSick(world.otherTutor.id);
    for (const { id } of [pet, second, fresh]) {
      for (const kind of KINDS) await expectSpent(() => sendHelp(phone, id, kind));
    }

    expect(await usesOf(world.kid.id)).toEqual({ help: 3 });
  });

  it('E06-REQ-40 (R18): is of each Member, and not of the Carogotchi', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    for (const { id } of [world.tutor, world.other]) await seedUsage(id, LIMITS.help, NOW, 'help');

    await helped(await sendHelp(phone, pet.id));

    const tutor = await phoneOf('tutor');
    await expectSpent(() => sendHelp(tutor, pet.id));
  });

  it('E06-REQ-41 (R18): neither visits, gifts nor Emotes count for it, nor it for them', async () => {
    const { world, pet, phone } = await neighbours();
    const others = { visit: LIMITS.visit, gift: LIMITS.gift, emote: LIMITS.emote };
    for (const [type, count] of Object.entries(others)) {
      await seedUsage(world.kid.id, count, NOW, type);
    }

    await helped(await sendHelp(phone, pet.id));
    await visited(phone, pet.id);

    expect(await usesOf(world.kid.id)).toEqual({ ...others, help: 1 });
  });
});

describe('the Clan day', () => {
  // `NOW` is at 12:00 UTC on 15 January: 23:00 UTC is midnight in Madrid.
  it('E06-REQ-41 (R19): at 22:59:59 UTC it is still today, and at 23:00:00 there are three more', async () => {
    const { world, pet, phone } = await neighbours();
    await seedUsage(world.kid.id, LIMITS.help, NOW, 'help');

    await expectSpent(() => sendHelp(clockOf(phone, 11 * HOUR - 1), pet.id));
    const answer = await helped(await sendHelp(clockOf(phone, 11 * HOUR), pet.id));

    expect(answer.interactions.help.used).toBe(1);
    expect(await rows('daily_usage')).toEqual(
      expect.arrayContaining([
        { member_id: world.kid.id, usage_type: 'help', clan_day: '2026-01-15', count: 3 },
        { member_id: world.kid.id, usage_type: 'help', clan_day: '2026-01-16', count: 1 },
      ]),
    );
  });

  it('E06-REQ-41 (R19): what was accepted before midnight stays on its day', async () => {
    const { world, pet, phone } = await neighbours();

    const last = await helped(await sendHelp(clockOf(phone, 11 * HOUR - 1), pet.id));
    const first = await helped(await sendHelp(clockOf(phone, 11 * HOUR), pet.id));

    expect([last, first].map(({ interactions }) => interactions.help.used)).toEqual([1, 1]);
    expect(await usesOf(world.kid.id)).toEqual({ help: 1 });
    expect(await usesOf(world.kid.id, NOW + 11 * HOUR)).toEqual({ help: 1 });
  });

  it('E06-REQ-41 (R19): it does not change at midnight UTC, and in summer it does at 22:00', async () => {
    const { world, clock, phoneOf } = await setUp();
    // 1 July 2026, at 12:00 UTC.
    clock.advance(Date.UTC(2026, 6, 1, 12) - NOW);
    const july = clock.now();
    const pet = await seedSick(world.other.id, { last_updated_at: july });
    await seedUsage(world.kid.id, LIMITS.help, july, 'help');
    clock.advance(10 * HOUR - 1);
    const phone = await phoneOf('kid');
    await expectSpent(() => sendHelp(phone, pet.id));

    clock.advance(1);
    for (const used of [1, 2]) {
      const answer = await helped(await sendHelp(await phoneOf('kid'), pet.id));
      expect(answer.interactions.help.used).toBe(used);
      // From 22:00 to 01:00 UTC, over the midnight that does not count.
      clock.advance(3 * HOUR);
    }

    expect(await usesOf(world.kid.id, Date.UTC(2026, 6, 2, 12))).toEqual({ help: 2 });
  });
});

describe('the order of the refusals', () => {
  it('E06-REQ-43 (R16): the reason of the rules goes before a spent limit', async () => {
    const { world, pet, phone } = await neighbours();
    await seedUsage(world.kid.id, LIMITS.help, NOW, 'help');
    const { other } = world;
    const cases = [
      [await seedCarogotchi(other.id), 'egg'],
      [await seedAdult(other.id, { asleep: 1, energy: 100 }), 'asleep'],
      [await seedBaby(other.id, FULL), 'not_needed'],
    ] as const;

    for (const [{ id }, reason] of cases) {
      for (const kind of KINDS) await expectRefusal(() => sendHelp(phone, id, kind), reason);
    }
    await expectSpent(() => sendHelp(phone, pet.id));
  });

  it('E06-REQ-43 (R15): the receipt goes before the rules and the limit', async () => {
    const { world, phone } = await neighbours();
    const pet = await seedNeedy(world.other.id, { food: 5000 });
    await seedUsage(world.kid.id, LIMITS.help - 1, NOW, 'help');
    const commandId = newCommandId();

    // It spends the last one and fills the meter: neither is told to whoever asks again.
    const first = await success(await sendHelp(phone, pet.id, 'feed', { commandId }));
    const again = await success(await sendHelp(phone, pet.id, 'feed', { commandId }));

    expect(again.body).toStrictEqual(first.body);
    await expectRefusal(() => sendHelp(phone, pet.id, 'feed'), 'not_needed');
  });
});

describe('a refusal', () => {
  it('E06-REQ-42 (R17): spends nothing, however many there are', async () => {
    const { world, pet, phone } = await neighbours();
    const full = await seedBaby(world.other.id);

    for (let sent = 0; sent < 5; sent += 1) {
      await expectRefusal(() => sendHelp(phone, full.id), 'not_needed');
    }

    expect(await usesOf(world.kid.id)).toEqual({});
    for (const kind of KINDS) await helped(await sendHelp(phone, pet.id, kind));
  });

  it('E06-REQ-42 (R17): leaves no receipt: the same `commandId` is then accepted', async () => {
    const { phone, pet } = await neighbours();
    const commandId = newCommandId();
    await update('carogotchis', pet.id, { asleep: 1 });
    await expectStateChanged(await sendHelp(phone, pet.id, 'feed', { commandId }), 'asleep');
    await update('carogotchis', pet.id, { asleep: 0 });

    await helped(await sendHelp(phone, pet.id, 'feed', { commandId }));

    expect(await rows('command_receipts')).toHaveLength(1);
  });
});

describe('the 400 commands', () => {
  it('E06-REQ-41 (R21): spent, they do not refuse a help, which is not one of them', async () => {
    const { world, pet, phone } = await neighbours();
    await seedUsage(world.kid.id, DAILY_MAX);

    for (const kind of KINDS) await helped(await sendHelp(phone, pet.id, kind));

    expect(await usesOf(world.kid.id)).toEqual({ command: DAILY_MAX, help: 3 });
    const own = await seedNeedy(world.kid.id);
    await expectSpent(() => takeCare(phone, own.id, 'feed'));
  });

  it('E06-REQ-41 (R21): with the helps spent, their own are still cared for', async () => {
    const { world, phone } = await neighbours();
    await seedUsage(world.kid.id, LIMITS.help, NOW, 'help');
    const own = await seedNeedy(world.kid.id);

    await success(await takeCare(phone, own.id, 'feed'));

    expect(await usesOf(world.kid.id)).toEqual({ command: 1, help: 3 });
  });

  it('E06-REQ-41 (R21): of the owner, a help spends nothing', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    await seedUsage(world.other.id, DAILY_MAX - 1);

    await helped(await sendHelp(phone, pet.id));
    await success(await takeCare(await phoneOf('other'), pet.id, 'clean'));

    expect(await usesOf(world.other.id)).toEqual({ command: DAILY_MAX });
  });
});

it('E06-REQ-40: whoever has none left still reads and visits, and sees that there are none', async () => {
  const { world, pet, phone } = await neighbours();
  await seedUsage(world.kid.id, LIMITS.help, NOW, 'help');

  expect((await pageOf(phone, pet.id)).interactions?.help).toEqual({
    used: 3,
    max: 3,
    kinds: { feed: 'ok', clean: 'ok', cheer: 'ok' },
  });
  await visited(phone, pet.id);
  expect(await outcomeOf(await sendHelp(phone, pet.id))).toBe('daily_limit_reached');
  expect(await outcomeOf(await sendHelp(clockOf(phone, DAY), pet.id))).toBe('ok');
  expect(clanDay(NOW + DAY)).not.toBe(clanDay(NOW));
  expect(await rowById('carogotchis', pet.id)).toMatchObject({ version: 2 });
});
