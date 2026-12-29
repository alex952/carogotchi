/** The item of a birth and that of a growth (E04-REQ-12). */
import { beforeEach, describe, expect, it } from 'vitest';
import { kidAtHome, stored, success, usageOf } from '../support/adoption';
import { factLines, factTypes, MINUTE, NEGLECT } from '../support/care';
import {
  evolve,
  hatch,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedItemGrants,
  seedReadyEgg,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { rows } from '../support/inspect';
import { forgetItemGrants, itemGrantsOf, stacksOf } from '../support/items';
import { clanDay } from '../support/seams';
import { careKey, expectWon, grantedIn, HUNGRY, itemFacts, keysOf, won } from './setup';

beforeEach(resetDatabase);

/** The kid with one Carogotchi of `seeded`, without any grant of an item. */
async function kidWith(seeded: (memberId: string) => ReturnType<typeof seedCarogotchi>) {
  const context = await kidAtHome();
  const pet = await seeded(context.kid.id);
  await forgetItemGrants(context.kid.id);
  return { ...context, pet };
}

/** Each milestone with what it needs, the item of the seed 0 and the facts that it leaves. */
const MILESTONES = [
  {
    name: 'hatch',
    seeded: (id: string) => seedReadyEgg(id),
    send: hatch,
    itemId: 'tirita',
    fact: 'carogotchi.hatched',
    stage: 'baby',
  },
  {
    name: 'evolve',
    seeded: (id: string) => seedGrownBaby(id, HUNGRY),
    send: evolve,
    itemId: 'sopa',
    fact: 'carogotchi.evolved',
    stage: 'adult',
  },
] as const;

describe.each(MILESTONES)('«$name»', ({ name, seeded, send, itemId, fact, stage }) => {
  it('E04-REQ-12, E04-REQ-13, E04-REQ-16: gives its item in the batch of the command', async () => {
    const { phone, kid, pet } = await kidWith(seeded);

    const { body } = await success(await send(phone, pet.id));

    expect(body.granted).toStrictEqual(won(itemId));
    const ofBirth = name === 'hatch' ? ['newSpecies'] : [];
    expect(Object.keys(body).sort()).toEqual(['carogotchi', 'granted', ...ofBirth, 'serverNow']);
    expect(await stored(pet.id)).toMatchObject({ stage, version: 2 });
    expect(await itemGrantsOf(kid.id)).toEqual([
      {
        id: expect.any(String),
        grant_key: `${name}-item:${pet.id}`,
        member_id: kid.id,
        kind: 'item',
        content_id: itemId,
        reason: name,
        status: 'delivered',
        carogotchi_id: pet.id,
        clan_day: clanDay(TEST_NOW),
        created_at: TEST_NOW,
        delivered_at: TEST_NOW,
        version: 1,
      },
    ]);
    expect(await stacksOf(kid.id)).toEqual([
      { member_id: kid.id, item_id: itemId, quantity: 1, version: 1 },
    ]);
    expect(await factTypes()).toEqual([fact, 'item.granted']);
    expect(await itemFacts()).toMatchObject([
      {
        actor_member_id: kid.id,
        actor_family_id: kid.family_id,
        owner_member_id: kid.id,
        owner_family_id: kid.family_id,
        carogotchi_id: pet.id,
        origin: null,
        occurred_at: TEST_NOW,
        recorded_at: TEST_NOW,
        payload: { itemId, reason: name },
      },
    ]);
    expect((await usageOf(kid.id))[0]?.count).toBe(1);
    expect(await rows('command_receipts')).toHaveLength(1);
  });

  it('E04-REQ-12: is not the care of the day: the next care still wins', async () => {
    const { phone, kid, pet } = await kidWith(seeded);
    await success(await send(phone, pet.id));

    expect(await grantedIn(await takeCare(phone, pet.id, 'feed'))).toStrictEqual(won('baya'));

    expect(await keysOf(kid.id)).toEqual([careKey(kid.id), `${name}-item:${pet.id}`].sort());
  });

  it('E04-REQ-12: does not depend on the items of the day being won', async () => {
    const { phone, kid, pet } = await kidWith(seeded);
    // Those of the day and of another Carogotchi.
    const other = await seedBaby(kid.id);
    await seedItemGrants(kid.id, other.id);

    expect(await grantedIn(await send(phone, pet.id))).toStrictEqual(won(itemId));
  });

  it('E04-REQ-14: with its key already there, it happens and gives nothing', async () => {
    const { phone, kid, pet } = await kidWith(seeded);
    await seedItemGrants(kid.id, pet.id);
    const before = await rows('grants');

    expect(await grantedIn(await send(phone, pet.id))).toStrictEqual([]);

    expect(await stored(pet.id)).toMatchObject({ stage });
    expect(await rows('grants')).toEqual(before);
    expect(await rows('item_stacks')).toEqual([]);
    expect(await factTypes()).toEqual([fact]);
  });

  it('E04-REQ-12: each Carogotchi gives its own', async () => {
    const { phone, kid, pet } = await kidWith(seeded);
    const second = await seeded(kid.id);
    await forgetItemGrants(kid.id);

    expect(await grantedIn(await send(phone, pet.id))).toStrictEqual(won(itemId));
    expect(await grantedIn(await send(phone, second.id))).toStrictEqual(won(itemId));

    await expectWon(kid.id, [itemId, itemId]);
    expect(await stacksOf(kid.id)).toMatchObject([{ quantity: 2, version: 2 }]);
  });
});

describe('the draws', () => {
  it.each([
    [0, 'sopa'],
    [59, 'sopa'],
    [60, 'jarabe'],
    [84, 'jarabe'],
    [85, 'infusion'],
    [199, 'infusion'],
  ])('E04-REQ-06, E04-REQ-12: growing with the seed %i gives `%s`', async (seed, itemId) => {
    const { phone, kid, pet } = await kidWith((id) => seedGrownBaby(id));
    phone.app.seed.value = seed;

    expect(await grantedIn(await evolve(phone, pet.id))).toStrictEqual(won(itemId));

    await expectWon(kid.id, [itemId]);
  });

  it('E04-REQ-12: hatching always gives a `tirita`', async () => {
    const { phone, pet } = await kidWith((id) => seedReadyEgg(id));
    phone.app.seed.value = 4_294_967_295;

    expect(await grantedIn(await hatch(phone, pet.id))).toStrictEqual(won('tirita'));
  });
});

describe('what came before', () => {
  it('E04-REQ-13: the pending transitions, the growth and then the item', async () => {
    const { phone, kid, pet } = await kidWith((id) => seedGrownBaby(id));
    phone.app.clock.advance(3360 * MINUTE);
    const now = TEST_NOW + 3360 * MINUTE;

    await success(await evolve(phone, pet.id));

    expect(await factLines()).toMatchObject([
      { type: 'carogotchi.became_sad', actor: null, at: NEGLECT.sad(TEST_NOW).occurredAt },
      { type: 'carogotchi.became_sick', actor: null, at: NEGLECT.sick(TEST_NOW).occurredAt },
      { type: 'carogotchi.evolved', actor: kid.id, at: now },
      { type: 'item.granted', actor: kid.id, at: now, payload: { reason: 'evolve' } },
    ]);
  });

  it.each(['baby', 'adult'] as const)(
    'E04-REQ-12: a %s born or grown before E04 gives only the item of the day (D-E04-10)',
    async (stage) => {
      const { phone, kid, pet } = await kidWith((id) => seedCarogotchi(id, { stage, ...HUNGRY }));

      expect(await grantedIn(await takeCare(phone, pet.id, 'feed'))).toStrictEqual(won('baya'));

      expect(await keysOf(kid.id)).toEqual([careKey(kid.id)]);
    },
  );
});
