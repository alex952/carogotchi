/** What is refused gives nothing, and what arrives twice gives once (E04-REQ-14, 15 and 17). */
import { careResponseSchema } from '@caromagotchi/contracts/carogotchi';
import { grantedSchema } from '@caromagotchi/contracts/items';
import { beforeEach, describe, expect, it } from 'vitest';
import { answer, everything, kidAtHome, success, usageOf } from '../support/adoption';
import type { Browser } from '../support/browser';
import {
  DAILY_MAX,
  evolve,
  hatch,
  newCommandId,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedReadyEgg,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectInvalid } from '../support/entry-and-me';
import { testEnv } from '../support/env';
import { rows, snapshotExceptRenewal } from '../support/inspect';
import { forgetItemGrants, itemGrantsOf } from '../support/items';
import { AN_UNKNOWN_ID, DAY } from '../support/world';
import { expectWon, grantedIn, HUNGRY, refusing, winner, won } from './setup';

beforeEach(resetDatabase);

type Seeded = (memberId: string) => ReturnType<typeof seedCarogotchi>;

/** Each command that gives, on a Carogotchi that accepts it, with the items of the seed 0. */
const COMMANDS: readonly {
  name: string;
  seeded: Seeded;
  send: (phone: Browser, id: string, commandId?: string) => Promise<Response>;
  items: readonly string[];
}[] = [
  {
    name: 'feed',
    seeded: (id) => seedBaby(id, HUNGRY),
    send: (phone, id, commandId) => takeCare(phone, id, 'feed', commandId),
    items: ['baya'],
  },
  {
    name: 'play',
    seeded: (id) => seedBaby(id, HUNGRY),
    send: (phone, id, commandId) => takeCare(phone, id, 'play', commandId),
    items: ['baya', 'pelota'],
  },
  {
    name: 'hatch',
    seeded: (id) => seedReadyEgg(id),
    send: (phone, id, commandId) => hatch(phone, id, 'Brote', commandId),
    items: ['tirita'],
  },
  {
    name: 'evolve',
    seeded: (id) => seedGrownBaby(id),
    send: (phone, id, commandId) => evolve(phone, id, commandId),
    items: ['sopa'],
  },
];

async function ready(seeded: Seeded) {
  const context = await kidAtHome();
  const pet = await seeded(context.kid.id);
  await forgetItemGrants(context.kid.id);
  return { ...context, pet };
}

/** The refusal has that status and code, and the game is as it was. */
async function expectNothing(send: () => Promise<Response>, status: number, code: string) {
  const before = await everything();
  const found = await answer(await send());
  expect(found.status, JSON.stringify(found.body)).toBe(status);
  expect(found.body.error).toMatchObject({ code });
  expect(found.body).not.toHaveProperty('granted');
  expect(await everything()).toEqual(before);
}

describe('a refusal', () => {
  it.each([
    ['«feed» with a full meter', { food: 7200 }, 'feed', 'not_needed'],
    ['«play» when tired', { energy: 2160 }, 'play', 'too_tired'],
    ['«play» when sick', { food: 0, wellbeing: 'sick' }, 'play', 'sick'],
    ['«feed» when asleep', { asleep: 1 }, 'feed', 'asleep'],
    ['«heal» when well', {}, 'heal', 'not_sick'],
    ['«warm» on a baby', {}, 'warm', 'not_egg'],
  ] as const)('E04-REQ-15: %s gives nothing and spends no key', async (...args) => {
    const [, seed, action, reason] = args;
    const { phone, pet, kid } = await ready((id) => seedBaby(id, { ...HUNGRY, ...seed }));
    const before = await everything();

    const found = await answer(await takeCare(phone, pet.id, action));

    expect(found.status).toBe(409);
    expect(found.body.error).toMatchObject({ code: 'state_changed', details: { reason } });
    expect(await everything()).toEqual(before);
    // The item of the day is still there for the first care that is accepted.
    const second = await seedBaby(kid.id, HUNGRY);
    await forgetItemGrants(kid.id);
    expect(await grantedIn(await takeCare(phone, second.id, 'clean'))).toStrictEqual(won('baya'));
  });

  it('E04-REQ-15: a birth and a growth before their time give nothing', async () => {
    const { phone, pet, kid } = await ready((id) => seedCarogotchi(id, { warmth: 4 }));
    const baby = await seedBaby(kid.id);
    await forgetItemGrants(kid.id);

    await expectNothing(() => hatch(phone, pet.id), 409, 'state_changed');
    await expectNothing(() => evolve(phone, baby.id), 409, 'state_changed');
  });

  it.each(COMMANDS)(
    'E04-REQ-15: «$name» on the Carogotchi of another gives nothing',
    async (one) => {
      const { phone, world } = await kidAtHome();
      const hers = await one.seeded(world.other.id);
      await forgetItemGrants(world.other.id);

      await expectNothing(() => one.send(phone, hers.id), 403, 'forbidden');
      await expectNothing(() => one.send(phone, AN_UNKNOWN_ID), 404, 'not_found');
    },
  );

  it.each(COMMANDS)('E04-REQ-15: «$name» after 400 commands gives nothing', async (one) => {
    const { phone, pet, kid } = await ready(one.seeded);
    await seedUsage(kid.id, DAILY_MAX);

    await expectNothing(() => one.send(phone, pet.id), 409, 'daily_limit_reached');
  });

  it.each(COMMANDS)('E04-REQ-15 (control): «$name» as the 400th gives its items', async (one) => {
    const { phone, pet, kid } = await ready(one.seeded);
    await seedUsage(kid.id, DAILY_MAX - 1);

    expect(await grantedIn(await one.send(phone, pet.id))).toStrictEqual(won(...one.items));

    expect((await usageOf(kid.id))[0]?.count).toBe(DAILY_MAX);
    await expectWon(kid.id, one.items);
  });

  it.each([
    ['a quantity', { quantity: 9 }],
    ['an effect', { effect: { food: 7200 } }],
    ['what to win', { granted: [{ kind: 'item', itemId: 'sopa' }] }],
    ['the item to win', { itemId: 'sopa' }],
  ])('E04-REQ-15, E04-REQ-20: a care that sends %s is refused', async (_, extra) => {
    const { phone, pet } = await ready((id) => seedBaby(id, HUNGRY));
    const body = { commandId: newCommandId(), action: 'feed', ...extra };

    await expectNothing(
      () => phone.post(`/api/carogotchis/${pet.id}/care`, body),
      422,
      'validation_failed',
    );
  });

  it.each(['grants', 'item_stacks', 'activity', 'command_receipts'])(
    'E04-REQ-13, E04-REQ-15: if nothing can be written in `%s`, nothing of the care is saved',
    async (table) => {
      const { phone, pet } = await ready((id) => seedBaby(id, HUNGRY));
      const before = await everything();

      await refusing(table, async () => {
        const response = await takeCare(phone, pet.id, 'play');
        expect(response.status).toBeGreaterThanOrEqual(400);
      });

      expect(await everything()).toEqual(before);
    },
  );
});

describe('a receipt', () => {
  it.each(COMMANDS)(
    'E04-REQ-17: the same «$name» again answers the same `granted` and gives nothing',
    async (one) => {
      const { phone, pet, kid } = await ready(one.seeded);
      const commandId = newCommandId();
      const first = await success(await one.send(phone, pet.id, commandId));
      expect(first.body.granted).toStrictEqual(won(...one.items));
      const before = await everything();
      // Neither another draw nor another day changes what was won.
      phone.app.seed.value = 85;
      phone.app.clock.advance(DAY);

      expect(await answer(await one.send(phone, pet.id, commandId))).toEqual(first);

      expect(await everything()).toEqual(before);
      await expectWon(kid.id, one.items);
    },
  );

  it('E04-REQ-17: keeps the answer whole, `granted` included, also when it is empty', async () => {
    const { send } = await winner();
    const [one, two] = [newCommandId(), newCommandId()];
    const first = await success(await send('feed', one));
    const second = await success(await send('clean', two));

    const saved = new Map(
      (await rows('command_receipts')).map((row) => [
        row.command_id,
        JSON.parse(String(row.response)) as Record<string, unknown>,
      ]),
    );
    expect(saved.get(one)).toEqual(first.body);
    expect(saved.get(two)).toEqual(second.body);
    expect([saved.get(one)?.granted, saved.get(two)?.granted]).toEqual([won('baya'), []]);
  });

  it('E04-REQ-17, E04-REQ-59: one older than E04 is answered as it is, without `granted`', async () => {
    const { send, kid } = await winner();
    const commandId = newCommandId();
    const { body } = await success(await send('feed', commandId));
    const { granted: _, ...old } = body;
    await testEnv.DB.prepare('UPDATE command_receipts SET response = ?')
      .bind(JSON.stringify(old))
      .run();
    await forgetItemGrants(kid.id);
    const before = await snapshotExceptRenewal();

    const again = await success(await send('feed', commandId));

    expect(again.body).toEqual(old);
    expect(careResponseSchema.parse(again.body).granted).toBeUndefined();
    expect(await snapshotExceptRenewal()).toEqual(before);
    expect(await itemGrantsOf(kid.id)).toEqual([]);
  });

  it('E04-REQ-15, E04-REQ-17: its `commandId` with another action gives nothing', async () => {
    const { send, kid } = await winner();
    const commandId = newCommandId();
    await success(await send('feed', commandId));

    await expectInvalid(await send('play', commandId), ['commandId']);

    await expectWon(kid.id, ['baya']);
  });
});

describe('`grantedSchema`', () => {
  const baya = { kind: 'item', itemId: 'baya' };
  const pelota = { kind: 'item', itemId: 'pelota' };

  it('E04-REQ-59: leaves out the kinds that it does not know, and keeps the order', () => {
    const egg = { kind: 'egg', speciesId: 'nobody', rarity: 3 };

    expect(grantedSchema.parse([baya, egg, pelota, { kind: 'hat' }])).toEqual([baya, pelota]);
    expect(grantedSchema.parse([egg])).toEqual([]);
    expect(grantedSchema.parse([])).toEqual([]);
  });

  it('E04-REQ-59: takes any number of entries, and an item that no content has', () => {
    expect(grantedSchema.parse(Array(60).fill(baya))).toHaveLength(60);
    expect(grantedSchema.parse([{ kind: 'item', itemId: 'del-futuro' }])).toHaveLength(1);
  });

  it('E04-REQ-59: an item without a valid `itemId`, or something without a `kind`, is a fault', () => {
    for (const broken of [
      { kind: 'item' },
      { kind: 'item', itemId: 'No Vale' },
      { itemId: 'baya' },
      'baya',
      null,
    ]) {
      expect(grantedSchema.safeParse([baya, broken]).success, JSON.stringify(broken)).toBe(false);
    }
    expect(grantedSchema.safeParse(null).success).toBe(false);
  });

  it('E04-REQ-59: in an answer it can be absent, and that is not an empty list', async () => {
    const { send } = await winner();
    const { body } = await success(await send('feed'));
    const { granted: _, ...without } = body;

    expect(careResponseSchema.parse(without).granted).toBeUndefined();
    expect(careResponseSchema.parse({ ...body, granted: [] }).granted).toEqual([]);
    expect(careResponseSchema.parse({ ...body, granted: [baya, { kind: 'egg' }] })).toMatchObject({
      serverNow: TEST_NOW,
      granted: [baya],
    });
  });
});
