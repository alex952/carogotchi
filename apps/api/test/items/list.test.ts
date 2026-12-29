/** `GET /api/items`: one's own backpack, and only that (E04-REQ-18 and 19, INV-1). */
import { items } from '@caromagotchi/content/data';
import { itemsResponseSchema } from '@caromagotchi/contracts/items';
import { beforeEach, describe, expect, it } from 'vitest';
import { passOf } from '../support/admin';
import { answer, kidAtHome, success } from '../support/adoption';
import { type Browser, newBrowser } from '../support/browser';
import { MINUTE } from '../support/care';
import { evolve, hatch, seedBaby, seedGrownBaby, seedReadyEgg } from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { seedRoles, signInAs } from '../support/families';
import { snapshot, snapshotExceptRenewal } from '../support/inspect';
import { forgetItemGrants, listItems, seedStack } from '../support/items';
import { retiredByAdmin } from '../support/retirement';
import { seedMember } from '../support/seed';
import { winner } from './setup';

beforeEach(resetDatabase);

const IDS = items.map(({ id }) => id);

const listed = async (browser: Browser) => (await success(await listItems(browser))).body;

/** A new phone of that person of `seedRoles`. */
async function phoneOf(
  world: Awaited<ReturnType<typeof seedRoles>>,
  who: 'kid' | 'tutor' | 'admin' | 'other' | 'otherTutor',
) {
  const phone = newBrowser();
  const code = world[who].family_id === world.familyA.id ? world.codeA : world.codeB;
  await signInAs(phone, world[who], code.id);
  return phone;
}

describe('the answer', () => {
  it('E04-REQ-18: without any item it is an empty list, with the instant and whose it is', async () => {
    const { phone, kid } = await kidAtHome();

    // The raw body: the schema would hide a key that it does not know.
    expect(await listed(phone)).toStrictEqual({
      serverNow: TEST_NOW,
      memberId: kid.id,
      items: [],
    });
  });

  it('E04-REQ-18: has the nine in the order of the content, however they were won', async () => {
    const { phone, kid } = await kidAtHome();
    for (const [at, itemId] of [...IDS].reverse().entries())
      await seedStack(kid.id, itemId, at + 1);

    const body = await listed(phone);

    expect(body.items).toStrictEqual(
      IDS.map((itemId, at) => ({ itemId, quantity: IDS.length - at })),
    );
    expect(itemsResponseSchema.parse(body).items).toHaveLength(9);
  });

  it('E04-REQ-18: leaves out those of which none is left', async () => {
    const { phone, kid } = await kidAtHome();
    await seedStack(kid.id, 'baya', 0);
    await seedStack(kid.id, 'sopa', 1);

    expect((await listed(phone)).items).toStrictEqual([{ itemId: 'sopa', quantity: 1 }]);
  });

  it('E04-REQ-18: leaves out one that the content does not have', async () => {
    const { phone, kid } = await kidAtHome();
    await seedStack(kid.id, 'antiguo', 2);
    await seedStack(kid.id, 'pelota', 12_345);

    expect((await listed(phone)).items).toStrictEqual([{ itemId: 'pelota', quantity: 12_345 }]);
  });

  it('E04-REQ-16, E04-REQ-18: has what a care, a birth and a growth have just given', async () => {
    const { phone, send, kid } = await winner();
    const egg = await seedReadyEgg(kid.id);
    const grown = await seedGrownBaby(kid.id);
    await forgetItemGrants(kid.id);

    await success(await send('play'));
    await success(await hatch(phone, egg.id));
    await success(await evolve(phone, grown.id));

    expect((await listed(phone)).items).toStrictEqual(
      ['baya', 'sopa', 'pelota', 'tirita'].map((itemId) => ({ itemId, quantity: 1 })),
    );
  });

  it('E04-REQ-18: `serverNow` is that of the request', async () => {
    const { phone } = await kidAtHome();
    phone.app.clock.advance(5 * MINUTE);

    expect((await listed(phone)).serverNow).toBe(TEST_NOW + 5 * MINUTE);
  });
});

describe('what it writes', () => {
  it('E04-REQ-18: only the renewal of the session', async () => {
    const { phone, kid } = await kidAtHome();
    await seedBaby(kid.id);
    await seedStack(kid.id, 'baya', 1);
    const before = await snapshotExceptRenewal();

    await listed(phone);

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E04-REQ-18: with X-Refresh: auto, nothing at all', async () => {
    const { phone, kid } = await kidAtHome();
    await seedStack(kid.id, 'baya', 1);
    phone.app.clock.advance(60 * MINUTE);
    const before = await snapshot();

    const { body } = await success(await listItems(phone, { 'x-refresh': 'auto' }));

    expect(body.items).toStrictEqual([{ itemId: 'baya', quantity: 1 }]);
    expect(await snapshot()).toEqual(before);
  });
});

describe('who may', () => {
  const EVERYBODY = ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const;

  it.each(EVERYBODY)('E04-REQ-18, E04-REQ-20: %s reads their own and no other', async (who) => {
    const world = await seedRoles();
    for (const [at, name] of EVERYBODY.entries()) await seedStack(world[name].id, 'baya', at + 1);
    const phone = await phoneOf(world, who);

    const body = await listed(phone);

    expect(body.memberId).toBe(world[who].id);
    expect(body.items).toStrictEqual([{ itemId: 'baya', quantity: EVERYBODY.indexOf(who) + 1 }]);
  });

  it('E04-REQ-20: an id in the address or in a header changes nothing', async () => {
    const world = await seedRoles();
    await seedStack(world.kid.id, 'cometa', 3);
    const phone = await phoneOf(world, 'admin');
    const { id } = world.kid;

    for (const query of [`memberId=${id}`, `id=${id}`, `member_id=${id}`]) {
      const { body } = await success(await phone.get(`/api/items?${query}`));
      expect([body.memberId, body.items], query).toEqual([world.admin.id, []]);
    }
    for (const path of [`/api/items/${id}`, `/api/members/${id}/items`]) {
      expect((await answer(await phone.get(path))).status, path).toBe(404);
    }
  });

  it('E04-REQ-19: without a session it is unauthenticated, also with a pass of the Family', async () => {
    const world = await seedRoles();
    await seedStack(world.kid.id, 'baya', 1);
    const { phone } = await passOf(newBrowser(), world.familyA.id, world.codeA.id);
    const before = await snapshot();

    await expectEnvelope(await listItems(newBrowser()), 401, 'unauthenticated');
    await expectEnvelope(await listItems(phone), 401, 'unauthenticated');

    expect(await snapshot()).toEqual(before);
  });

  it('E04-REQ-19: with a temporary PIN it is forbidden', async () => {
    const world = await seedRoles();
    const fresh = await seedMember(world.familyA.id, { name: 'Nuevo', temporaryPin: true });
    await seedStack(fresh.id, 'baya', 1);
    const phone = newBrowser();
    await signInAs(phone, fresh, world.codeA.id);
    const before = await snapshot();

    await expectEnvelope(await listItems(phone), 403, 'forbidden');

    expect(await snapshot()).toEqual(before);
  });

  it('E04-REQ-19: who has been retired is unauthenticated, and their items stay (AD-20)', async () => {
    const world = await seedRoles();
    await seedStack(world.kid.id, 'baya', 3);
    const phone = await phoneOf(world, 'kid');
    await success(await listItems(phone));
    const { item_stacks: before } = await snapshot();
    await retiredByAdmin(world, world.kid.id);

    await expectEnvelope(await listItems(phone), 401, 'unauthenticated');

    expect((await snapshot()).item_stacks).toEqual(before);
  });
});
