/** The item of the first care of the day and the toy of the first play (AD-60, AD-63). */
import { beforeEach, describe, expect, it } from 'vitest';
import { sameBrowser } from '../support/admin';
import { gameRows, kidAtHome, success } from '../support/adoption';
import { factLines, factTypes, MINUTE, NEGLECT } from '../support/care';
import {
  adopt,
  facts,
  renamePet,
  seedBaby,
  seedCarogotchi,
  seedItemGrants,
  seedUsage,
  takeCare,
} from '../support/carogotchis';
import { TEST_NOW, TestSeed } from '../support/clock';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { signInAs } from '../support/families';
import { rows, update } from '../support/inspect';
import { forgetItemGrants, itemGrantsOf, seedStack, stacksOf } from '../support/items';
import { clanDay, createD1Store, dueItemGrants, type Store } from '../support/seams';
import {
  careKey,
  expectWon,
  grantedIn,
  HUNGRY,
  itemFacts,
  keysOf,
  playKey,
  quantitiesOf,
  winner,
  won,
} from './setup';

beforeEach(resetDatabase);

const LARGEST = 4_294_967_295;
const POORLY = { food: 0, wellbeing: 'sick' } as const;

describe('the first care of the day', () => {
  it.each([
    ['feed', {}],
    ['clean', {}],
    ['sleep', {}],
    ['heal', POORLY],
  ] as const)('E04-REQ-09, E04-REQ-16: «%s» gives one item of `careDay`', async (action, seed) => {
    const { send, kid } = await winner(seed);

    expect(await grantedIn(await send(action))).toStrictEqual(won('baya'));

    expect(await keysOf(kid.id)).toEqual([careKey(kid.id)]);
    await expectWon(kid.id, ['baya']);
  });

  it('E04-REQ-09, E04-REQ-16: «warm», on an egg, too', async () => {
    const { phone, kid } = await kidAtHome();
    const egg = await seedCarogotchi(kid.id);
    await forgetItemGrants(kid.id);

    expect(await grantedIn(await takeCare(phone, egg.id))).toStrictEqual(won('baya'));

    expect(await keysOf(kid.id)).toEqual([careKey(kid.id)]);
    await expectWon(kid.id, ['baya']);
  });

  it.each([
    [0, 'baya'],
    [40, 'galleta'],
    [65, 'tirita'],
    [85, 'peonza'],
    [LARGEST, 'peonza'],
  ])('E04-REQ-06, E04-REQ-09: with the seed %i it is `%s`', async (seed, itemId) => {
    const { send, draw, kid } = await winner();
    draw(seed);

    expect(await grantedIn(await send('feed'))).toStrictEqual(won(itemId));

    await expectWon(kid.id, [itemId]);
  });

  it('E04-REQ-09: «wake» gives nothing, and leaves the item of the day for the next care', async () => {
    const { send, kid } = await winner({ asleep: 1 });

    expect(await grantedIn(await send('wake'))).toStrictEqual([]);
    expect(await itemGrantsOf(kid.id)).toEqual([]);
    // E02-REQ-73: waking it is not a fact either.
    expect(await factTypes()).toEqual([]);

    expect(await grantedIn(await send('feed'))).toStrictEqual(won('baya'));
  });

  it('E04-REQ-09, E04-REQ-16: the second care of the day gives nothing', async () => {
    const { send, kid } = await winner();
    await success(await send('feed'));
    const before = await gameRows();

    expect(await grantedIn(await send('clean'))).toStrictEqual([]);

    const after = await gameRows();
    expect(after.grants).toEqual(before.grants);
    expect(after.stacks).toEqual(before.stacks);
    expect(await factTypes()).toEqual(['care.performed', 'item.granted', 'care.performed']);
    await expectWon(kid.id, ['baya']);
  });

  it('E04-REQ-09: is of the Member, not of each Carogotchi', async () => {
    const { phone, send, kid } = await winner();
    const second = await seedBaby(kid.id, HUNGRY);
    await forgetItemGrants(kid.id);

    expect(await grantedIn(await send('feed'))).toStrictEqual(won('baya'));
    expect(await grantedIn(await takeCare(phone, second.id, 'feed'))).toStrictEqual([]);

    await expectWon(kid.id, ['baya']);
  });

  it('E04-REQ-09: each Member wins their own', async () => {
    const { phone, send, kid, world } = await winner();
    const tablet = sameBrowser(phone, {});
    await signInAs(tablet, world.admin, world.codeA.id);
    const hers = await seedBaby(world.admin.id, HUNGRY);
    await forgetItemGrants(world.admin.id);

    expect(await grantedIn(await send('feed'))).toStrictEqual(won('baya'));
    expect(await grantedIn(await takeCare(tablet, hers.id, 'feed'))).toStrictEqual(won('baya'));

    await expectWon(kid.id, ['baya']);
    await expectWon(world.admin.id, ['baya']);
  });

  it('E04-REQ-09: an adult gives it too', async () => {
    const { send } = await winner({ stage: 'adult', evolved_at: TEST_NOW });

    expect(await grantedIn(await send('feed'))).toStrictEqual(won('baya'));
  });

  it('E04-REQ-09: who had already cared that day before E04 wins with the next care (D-E04-10)', async () => {
    const { send, kid } = await winner();
    await seedUsage(kid.id, 5);

    expect(await grantedIn(await send('feed'))).toStrictEqual(won('baya'));
  });

  it('E04-REQ-08, E04-REQ-13: adds one to the stack that there was', async () => {
    const { send, kid } = await winner();
    await seedStack(kid.id, 'baya', 7);

    await success(await send('feed'));

    expect(await stacksOf(kid.id)).toMatchObject([{ item_id: 'baya', quantity: 8, version: 2 }]);
  });
});

describe('the first play of the day', () => {
  it.each([
    [0, 'baya', 'pelota'],
    [39, 'baya', 'cometa'],
    [40, 'galleta', 'pelota'],
    [65, 'tirita', 'pelota'],
    [85, 'peonza', 'pelota'],
    [LARGEST, 'peonza', 'cometa'],
  ])(
    'E04-REQ-06, E04-REQ-11, E04-REQ-16: also the first care, with the seed %i: `%s` and then `%s`',
    async (seed, ofCare, ofPlay) => {
      const { send, draw, kid } = await winner();
      draw(seed);

      expect(await grantedIn(await send('play'))).toStrictEqual(won(ofCare, ofPlay));

      expect(await keysOf(kid.id)).toEqual([careKey(kid.id), playKey(kid.id)]);
      await expectWon(kid.id, [ofCare, ofPlay]);
    },
  );

  it('E04-REQ-08, E04-REQ-11: twice the same item in one play is one stack of 2', async () => {
    const { send, draw, kid } = await winner();
    draw(86);

    expect(await grantedIn(await send('play'))).toStrictEqual(won('peonza', 'peonza'));

    expect(await stacksOf(kid.id)).toMatchObject([{ item_id: 'peonza', quantity: 2, version: 2 }]);
    await expectWon(kid.id, ['peonza', 'peonza']);
  });

  it('E04-REQ-06, E04-REQ-10: after another care it draws with the seed not advanced', async () => {
    const { send, draw, kid } = await winner();
    // Advanced, 39 would give `cometa`.
    draw(39);

    expect(await grantedIn(await send('feed'))).toStrictEqual(won('baya'));
    expect(await grantedIn(await send('play'))).toStrictEqual(won('pelota'));

    await expectWon(kid.id, ['baya', 'pelota']);
  });

  it('E04-REQ-10: the second play of the day gives nothing', async () => {
    const { send, kid } = await winner({
      happiness: 0,
      energy: 7200,
      wellbeing: 'sad',
      sad_since: TEST_NOW,
    });
    await success(await send('play'));

    expect(await grantedIn(await send('play'))).toStrictEqual([]);

    await expectWon(kid.id, ['baya', 'pelota']);
  });
});

describe('what a grant leaves', () => {
  it('E04-REQ-13: its row, delivered at once, for each of the two', async () => {
    const { send, kid, pet } = await winner();

    await success(await send('play'));

    const row = (key: string, reason: string, itemId: string) => ({
      id: expect.stringMatching(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      ),
      grant_key: key,
      member_id: kid.id,
      kind: 'item',
      content_id: itemId,
      reason,
      status: 'delivered',
      carogotchi_id: pet.id,
      clan_day: clanDay(TEST_NOW),
      created_at: TEST_NOW,
      delivered_at: TEST_NOW,
      version: 1,
    });
    const found = (await itemGrantsOf(kid.id)).sort((one, other) =>
      String(one.grant_key).localeCompare(String(other.grant_key)),
    );
    expect(found).toEqual([
      row(careKey(kid.id), 'care_day', 'baya'),
      row(playKey(kid.id), 'play_day', 'pelota'),
    ]);
    expect(new Set(found.map(({ id }) => id)).size).toBe(2);
  });

  it('E04-REQ-13: its fact, with the Member as author and owner, and without an origin', async () => {
    const { send, kid, pet } = await winner();

    await success(await send('play'));

    const fact = (itemId: string, reason: string) => ({
      seq: expect.any(Number),
      id: expect.any(String),
      type: 'item.granted',
      actor_member_id: kid.id,
      actor_family_id: kid.family_id,
      carogotchi_id: pet.id,
      other_carogotchi_id: null,
      owner_member_id: kid.id,
      owner_family_id: kid.family_id,
      origin: null,
      clan_day: clanDay(TEST_NOW),
      occurred_at: TEST_NOW,
      recorded_at: TEST_NOW,
      payload: { itemId, reason },
    });
    expect(await itemFacts()).toEqual([fact('baya', 'care_day'), fact('pelota', 'play_day')]);
  });

  it('E04-REQ-13: the facts come after all those of the care, transitions included', async () => {
    const { phone, send, pet } = await winner({
      food: 7200,
      hygiene: 7200,
      happiness: 7200,
      energy: 7200,
    });
    phone.app.clock.advance(3360 * MINUTE);

    expect(await grantedIn(await send('heal'))).toStrictEqual(won('baya'));

    const now = TEST_NOW + 3360 * MINUTE;
    expect(await factLines()).toMatchObject([
      { type: 'carogotchi.became_sad', at: NEGLECT.sad(TEST_NOW).occurredAt },
      { type: 'carogotchi.became_sick', at: NEGLECT.sick(TEST_NOW).occurredAt },
      { type: 'care.performed', at: now },
      { type: 'carogotchi.recovered', at: now },
      { type: 'item.granted', at: now, payload: { itemId: 'baya', reason: 'care_day' } },
    ]);
    expect((await itemFacts())[0]).toMatchObject({ carogotchi_id: pet.id });
  });

  it('E04-REQ-13: with a Carogotchi that is ahead, the fact happens then and the grant now', async () => {
    const ahead = TEST_NOW + 5000;
    const { send, kid } = await winner({ last_updated_at: ahead });

    await success(await send('feed'));

    expect(await itemFacts()).toMatchObject([{ occurred_at: ahead, recorded_at: TEST_NOW }]);
    expect(await itemGrantsOf(kid.id)).toMatchObject([
      { created_at: TEST_NOW, delivered_at: TEST_NOW, clan_day: clanDay(TEST_NOW) },
    ]);
  });

  it('E04-REQ-16: a care, with items or without them, still answers its transitions and the view', async () => {
    const { send, pet } = await winner();

    for (const action of ['feed', 'clean'] as const) {
      const { body } = await success(await send(action));
      expect(Object.keys(body).sort()).toEqual([
        'carogotchi',
        'granted',
        'serverNow',
        'transitions',
      ]);
      expect(body.carogotchi).toMatchObject({ id: pet.id });
    }
  });

  it('E04-REQ-16: `adopt` and `rename` give nothing and do not send `granted`', async () => {
    const { phone, kid } = await kidAtHome();

    const adopted = await success(await adopt(phone), 201);
    expect(adopted.body).not.toHaveProperty('granted');
    const pet = await seedBaby(kid.id);
    await forgetItemGrants(kid.id);
    const renamed = await success(await renamePet(phone, pet.id));

    expect(renamed.body).not.toHaveProperty('granted');
    expect(await itemGrantsOf(kid.id)).toEqual([]);
    expect(await rows('item_stacks')).toEqual([]);
  });
});

describe('the change of day of the Clan', () => {
  /** `2027-03-27T22:59:59Z`, the last second of the 27th in the zone of the Clan. */
  const LAST_SECOND = 1_806_188_399_000;
  const MIDNIGHT = 1_806_188_400_000;

  /** The kid at that second, with a baby that can be bathed twice. */
  async function atTheLastSecond() {
    const context = await winner({
      hygiene: 1000,
      wellbeing: 'sad',
      sad_since: LAST_SECOND,
      last_updated_at: LAST_SECOND,
    });
    context.phone.app.clock.advance(LAST_SECOND - TEST_NOW);
    // The session is of then too: it would have expired long ago.
    await update('sessions', context.session.id, {
      created_at: LAST_SECOND,
      last_used_at: LAST_SECOND,
      pin_verified_at: LAST_SECOND,
    });
    return context;
  }

  it('E04-REQ-09, E04-REQ-29: one at 23:59:59, none again then, and another at 00:00:00', async () => {
    const { phone, send, kid } = await atTheLastSecond();
    expect([clanDay(LAST_SECOND), clanDay(MIDNIGHT)]).toEqual(['2027-03-27', '2027-03-28']);

    expect(await grantedIn(await send('feed'))).toStrictEqual(won('baya'));
    expect(await grantedIn(await send('clean'))).toStrictEqual([]);
    phone.app.clock.advance(MIDNIGHT - LAST_SECOND);
    expect(await grantedIn(await send('clean'))).toStrictEqual(won('baya'));

    const keys = ['2027-03-27', '2027-03-28'].map((day) => `care-day:${kid.id}:${day}`);
    expect(await keysOf(kid.id)).toEqual(keys);
    expect((await itemGrantsOf(kid.id)).map((row) => row.clan_day).sort()).toEqual([
      '2027-03-27',
      '2027-03-28',
    ]);
    expect(await quantitiesOf(kid.id)).toEqual({ baya: 2 });
  });

  it('E04-REQ-09, E04-REQ-13: the day is that of the request, also when the fact is of the next', async () => {
    const { send, kid, pet } = await atTheLastSecond();
    await update('carogotchis', pet.id, { last_updated_at: MIDNIGHT });

    expect(await grantedIn(await send('feed'))).toStrictEqual(won('baya'));

    expect(await keysOf(kid.id)).toEqual([careKey(kid.id, LAST_SECOND)]);
    expect(await itemGrantsOf(kid.id)).toMatchObject([{ clan_day: '2027-03-27' }]);
    expect(await itemFacts()).toMatchObject([
      { occurred_at: MIDNIGHT, recorded_at: LAST_SECOND, clan_day: '2027-03-28' },
    ]);
  });

  it('E04-REQ-10, E04-REQ-29: the first play of the new day gives two again', async () => {
    const { phone, send, kid } = await atTheLastSecond();
    await seedItemGrants(kid.id, String((await rows('carogotchis'))[0]?.id), LAST_SECOND);
    expect(await grantedIn(await send('feed'))).toStrictEqual([]);
    phone.app.clock.advance(MIDNIGHT - LAST_SECOND);

    expect(await grantedIn(await send('play'))).toStrictEqual(won('baya', 'pelota'));

    expect(await keysOf(kid.id)).toEqual(
      expect.arrayContaining([careKey(kid.id, MIDNIGHT), playKey(kid.id, MIDNIGHT)]),
    );
  });
});

describe('the seed and the reads', () => {
  it('E04-REQ-06: the port is read once in each request', async () => {
    const { phone, pet, kid } = await winner();
    class CountingSeed extends TestSeed {
      reads = 0;
      override next(): number {
        this.reads += 1;
        // A second read would give another item.
        return this.reads === 1 ? 40 : 85;
      }
    }
    const seed = new CountingSeed();

    const response = await takeCare(sameBrowser(phone, { seed }), pet.id, 'play');

    expect(await grantedIn(response)).toStrictEqual(won('galleta', 'pelota'));
    expect(seed.reads).toBe(1);
    await expectWon(kid.id, ['galleta', 'pelota']);
  });

  /** How many queries of a care read `grants` (AD-65). */
  it.each([
    ['wake', { asleep: 1 as const }, 0],
    ['feed', {}, 1],
    ['play', {}, 1],
  ] as const)(
    'E04-REQ-09 (AD-65): «%s» reads the grants with %j in %i queries',
    async (...args) => {
      const [action, seed, expected] = args;
      const { phone, pet } = await winner(seed);
      const real = createD1Store(testEnv.DB);
      let reads = 0;
      const store = Object.assign(Object.create(real) as Store, {
        query: ((...query: Parameters<Store['query']>) => {
          if (/\bgrants\b/i.test(query[0])) reads += 1;
          return real.query(...query);
        }) as Store['query'],
        commitBatch: ((...batch: Parameters<Store['commitBatch']>) =>
          real.commitBatch(...batch)) as Store['commitBatch'],
      });

      await success(await takeCare(sameBrowser(phone, { store }), pet.id, action));

      expect(reads).toBe(expected);
    },
  );

  it('E04-REQ-06: `dueItemGrants` gives back the seed that the next draw would use', async () => {
    const { kid, pet } = await winner();
    const due = async (...reasons: ('care_day' | 'play_day' | 'hatch' | 'evolve')[]) => {
      const { seed, granted } = await dueItemGrants(createD1Store(testEnv.DB), {
        memberId: kid.id,
        familyId: kid.family_id,
        carogotchiId: pet.id,
        reasons,
        seed: 0,
        now: TEST_NOW,
        occurredAt: TEST_NOW,
      });
      return { seed, granted };
    };
    const once = 1_013_904_223;
    // (1013904223 × 1664525 + 1013904223) mod 2^32
    const twice = Number((BigInt(once) * 1664525n + 1013904223n) % 2n ** 32n);

    expect(await due()).toEqual({ seed: 0, granted: [] });
    expect(await due('care_day')).toEqual({ seed: once, granted: won('baya') });
    expect(await due('care_day', 'play_day')).toEqual({
      seed: twice,
      granted: won('baya', 'pelota'),
    });
    expect(await due('hatch')).toEqual({ seed: once, granted: won('tirita') });

    await seedItemGrants(kid.id, pet.id);
    expect(await due('care_day', 'play_day')).toEqual({ seed: 0, granted: [] });
    expect(await due('evolve')).toEqual({ seed: 0, granted: [] });
    // It only prepares the batch: nothing is saved.
    expect(await facts()).toEqual([]);
    expect(await rows('item_stacks')).toEqual([]);
  });
});
