/** The batch of a command that gives an item: its order, and what is left when it cannot be saved. */
import { beforeEach, describe, expect, it } from 'vitest';
import { sameBrowser } from '../support/admin';
import { everything, kidAtHome } from '../support/adoption';
import type { Browser } from '../support/browser';
import {
  evolve,
  hatch,
  seedBaby,
  type seedCarogotchi,
  seedGrownBaby,
  seedItemGrants,
  seedReadyEgg,
  takeCare,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { update } from '../support/inspect';
import { forgetItemGrants } from '../support/items';
import { createD1Store, type Store } from '../support/seams';
import { hookedStore } from '../support/store-hooks';
import { expectWon, grantedIn, HUNGRY, won } from './setup';

beforeEach(resetDatabase);

type Seeded = (memberId: string) => ReturnType<typeof seedCarogotchi>;

/** Each command that gives, on a Carogotchi that accepts it, with the items of the seed 0. */
const COMMANDS: readonly {
  name: string;
  seeded: Seeded;
  send: (phone: Browser, id: string) => Promise<Response>;
  items: readonly string[];
}[] = [
  {
    name: 'feed',
    seeded: (id) => seedBaby(id, HUNGRY),
    send: (phone, id) => takeCare(phone, id, 'feed'),
    items: ['baya'],
  },
  {
    name: 'play',
    seeded: (id) => seedBaby(id, HUNGRY),
    send: (phone, id) => takeCare(phone, id, 'play'),
    items: ['baya', 'pelota'],
  },
  {
    name: 'hatch',
    seeded: (id) => seedReadyEgg(id),
    send: (phone, id) => hatch(phone, id, 'Brote'),
    items: ['tirita'],
  },
  {
    name: 'evolve',
    seeded: (id) => seedGrownBaby(id),
    send: (phone, id) => evolve(phone, id),
    items: ['sopa'],
  },
];

async function ready({ seeded }: (typeof COMMANDS)[number]) {
  const context = await kidAtHome();
  const pet = await seeded(context.kid.id);
  await forgetItemGrants(context.kid.id);
  return { ...context, pet };
}

const withStore = (phone: Browser, store: Store) =>
  sameBrowser(phone, { store, clock: phone.app.clock, seed: phone.app.seed });

/** The table that a statement writes. */
const tableOf = (sql: string) => /^\s*(?:INSERT INTO|UPDATE)\s+(\w+)/i.exec(sql)?.[1];

describe.each(COMMANDS)('the batch of «$name»', (one) => {
  it('E04-REQ-13: the Carogotchi, each grant and its stack, the use of the day and the receipt', async () => {
    const { phone, pet } = await ready(one);
    const real = createD1Store(testEnv.DB);
    const batches: Parameters<Store['commitBatch']>[0][] = [];
    const store: Store = {
      ping: () => real.ping(),
      query: ((...args: Parameters<Store['query']>) => real.query(...args)) as Store['query'],
      commitBatch: (batch) => {
        if (batch.guards.length > 0) batches.push(batch);
        return real.commitBatch(batch);
      },
    };

    expect(await grantedIn(await one.send(withStore(phone, store), pet.id))).toStrictEqual(
      won(...one.items),
    );

    expect(batches).toHaveLength(1);
    expect(batches[0]?.statements.map(({ sql }) => tableOf(sql))).toEqual([
      'carogotchis',
      ...one.items.flatMap(() => ['grants', 'item_stacks']),
      'daily_usage',
      'command_receipts',
    ]);
    // Those of E02, and none that reads the grants: their unique key is enough.
    expect(batches[0]?.guards.map(({ name }) => name)).toEqual([
      'memberActive',
      'versionIs',
      'usageBelow',
    ]);
  });

  it('E04-REQ-14, E04-REQ-15: `conflict` after three attempts that lose the key, and nothing saved', async () => {
    const { phone, pet, kid } = await ready(one);
    const before = await everything();
    // Each attempt finds its keys free, and somebody else has them when its batch arrives.
    const { store, guardedBatches } = hookedStore({
      once: false,
      before: () => seedItemGrants(kid.id, pet.id),
      after: () => forgetItemGrants(kid.id),
    });

    await expectEnvelope(await one.send(withStore(phone, store), pet.id), 409, 'conflict');

    expect(guardedBatches()).toBe(3);
    expect(await everything()).toEqual(before);
    // The items are still there for the next one.
    expect(await grantedIn(await one.send(phone, pet.id))).toStrictEqual(won(...one.items));
    await expectWon(kid.id, one.items);
  });

  it('E04-REQ-15 (D-E02-27): a retirement that leaves the Carogotchi alone still gives nothing', async () => {
    const { phone, pet, kid } = await ready(one);
    let before: unknown;
    // What the third attempt of a retirement does: only the guard on the owner can tell.
    const { store } = hookedStore({
      before: async () => {
        await update('members', kid.id, { status: 'retired', pin_hmac: null, pin_salt: null });
        before = await everything();
      },
    });

    await expectEnvelope(await one.send(withStore(phone, store), pet.id), 401, 'unauthenticated');

    expect(before).toBeDefined();
    expect(await everything()).toEqual(before);
  });
});
