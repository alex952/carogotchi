/** «A visit» of CONTRACTS-7.1.md: `friendships`, `crossFamily` and `interactions.date` (E07-REQ-24). */
import { beforeEach, describe, expect, it } from 'vitest';
import { DAY, MINUTE, NOW, overtaken, setUp } from '../collection/setup';
import { answerOf } from '../support/admin';
import { success } from '../support/adoption';
import { expectOnlyRead, watched } from '../support/carodex';
import {
  bringHome,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedInOrder,
  seedReadyEgg,
  seedResting,
  seedUsage,
  sendToRest,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import {
  dated,
  everythingKept,
  friendships,
  HIGHER_ID,
  LOWER_ID,
  neighbours,
  ROOMY,
  seedFriendship,
  sendDate,
} from '../support/friendship';
import { update } from '../support/inspect';
import { clanOf, pageOf, pagePath, seedSick } from '../support/social';

beforeEach(resetDatabase);

const entry = (own: { id: string }, level: number, points: number, nextEggAt: number | null) => ({
  myCarogotchiId: own.id,
  level,
  points,
  nextEggAt,
});

describe('one of another', () => {
  it('E07-REQ-24: one entry for each of theirs at home, from the oldest to the newest', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.other.id);
    // They arrive in this order, whatever their ids and their points are.
    const [sad, asleep, sick] = await seedInOrder(world.kid.id, [
      (id, seed) =>
        seedBaby(id, { ...seed, id: HIGHER_ID, food: 0, wellbeing: 'sad', sad_since: NOW }),
      (id, seed) => seedAdult(id, { ...seed, asleep: 1, energy: 100 }),
      (id, seed) => seedSick(id, { ...seed, id: LOWER_ID }),
    ]);
    if (!sad || !asleep || !sick) throw new Error('three are needed');
    await seedFriendship(asleep, pet, 19);
    await seedFriendship(sick, pet, 52);

    const page = await pageOf(await phoneOf('kid'), pet.id);

    expect(page.friendships).toStrictEqual([
      entry(sad, 0, 0, 20),
      entry(asleep, 4, 19, 20),
      entry(sick, 5, 52, 80),
    ]);
    expect(page.crossFamily).toBe(true);
  });

  it('E07-REQ-24: of two that arrived at once, the lower id goes first', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.other.id);
    const high = await seedBaby(world.kid.id, { id: HIGHER_ID, created_at: NOW - DAY });
    const low = await seedBaby(world.kid.id, { id: LOWER_ID, created_at: NOW - DAY });

    const page = await pageOf(await phoneOf('kid'), pet.id);

    expect(page.friendships.map(({ myCarogotchiId }) => myCarogotchiId)).toEqual([low.id, high.id]);
  });

  it.each([
    [LOWER_ID, HIGHER_ID],
    [HIGHER_ID, LOWER_ID],
  ])('E07-REQ-24: finds the pair from either side (%s)', async (mineId, petId) => {
    const { mine, pet, phone, phoneOf } = await neighbours({ id: mineId }, { id: petId });
    await seedFriendship(mine, pet, 9);

    expect((await pageOf(phone, pet.id)).friendships).toEqual([entry(mine, 2, 9, 20)]);
    expect((await pageOf(await phoneOf('other'), mine.id)).friendships).toEqual([
      entry(pet, 2, 9, 20),
    ]);
  });

  it('E07-REQ-24: within a Family there is no next egg, with a row and without it', async () => {
    const { world, phoneOf } = await setUp();
    const [mine, second] = await seedInOrder(world.kid.id, [seedBaby, seedBaby]);
    const cousin = await seedBaby(world.tutor.id);
    if (!mine || !second) throw new Error('two are needed');
    await seedFriendship(mine, cousin, 21, { cross_family: 0 });

    const page = await pageOf(await phoneOf('kid'), cousin.id);

    expect(page.crossFamily).toBe(false);
    expect(page.friendships).toEqual([entry(mine, 5, 21, null), entry(second, 0, 0, null)]);
  });

  it('E07-REQ-24: the hearts are those of the points, whatever the column says', async () => {
    const { mine, pet, phone } = await neighbours();
    await seedFriendship(mine, pet, 9, { level: 5 });
    expect((await pageOf(phone, pet.id)).friendships).toEqual([entry(mine, 2, 9, 20)]);
  });

  it('E07-REQ-24: leaves out an egg and one that rests', async () => {
    const { world, mine, pet, phone } = await neighbours();
    const resting = await seedResting(world.kid.id);
    for (const one of [
      resting,
      await seedCarogotchi(world.kid.id),
      await seedReadyEgg(world.kid.id),
    ]) {
      await seedFriendship(one, pet, 12);
    }

    expect((await pageOf(phone, pet.id)).friendships).toEqual([entry(mine, 0, 0, 20)]);
  });

  it('E07-REQ-24 (D-E06-46): leaves out one of theirs without content, and is still read', async () => {
    const { world, mine, pet, phone } = await neighbours();
    const lost = await seedBaby(world.kid.id, { species_id: 'no-such-species' });
    await seedFriendship(lost, pet, 12);

    expect((await pageOf(phone, pet.id)).friendships).toEqual([entry(mine, 0, 0, 20)]);
  });

  it('E07-REQ-24: an egg of another has its entries as any other', async () => {
    const { world, mine, phone } = await neighbours();
    const egg = await seedCarogotchi(world.other.id);

    const page = await pageOf(phone, egg.id);

    expect(page.friendships).toEqual([entry(mine, 0, 0, 20)]);
    expect(page).toMatchObject({ crossFamily: true, interactions: { date: { used: 0, max: 1 } } });
  });

  it('E07-REQ-24: how it was saved does not count, but how it is now', async () => {
    const { mine, pet, phone } = await neighbours({}, { last_updated_at: NOW - 3400 * MINUTE });
    const page = await pageOf(phone, pet.id);
    expect(page.carogotchi.wellbeing).toBe('sick');
    expect(page.friendships).toEqual([entry(mine, 0, 0, 20)]);
  });
});

describe('without any', () => {
  it.each(['nobody', 'only an egg', 'only one that rests'])(
    'E07-REQ-24: with %s at home, `[]`, and the friendships are not asked for',
    async (who) => {
      const { world, phoneOf } = await setUp();
      const pet = await seedBaby(world.other.id);
      if (who === 'only an egg') await seedCarogotchi(world.kid.id);
      if (who === 'only one that rests') await seedResting(world.kid.id);
      const looking = watched(await phoneOf('kid'));

      const page = await pageOf(looking.phone, pet.id);

      expect(page).toMatchObject({ friendships: [], crossFamily: true });
      const ofPairs = () => looking.asked.filter(({ sql }) => /\bfriendships\b/i.test(sql));
      expect(ofPairs()).toEqual([]);

      // The control: with one, they are asked for once.
      await seedBaby(world.kid.id);
      expect((await pageOf(looking.phone, pet.id)).friendships).toHaveLength(1);
      expect(ofPairs()).toHaveLength(1);
    },
  );

  it.each([
    ['at home', seedBaby],
    ['an egg', seedCarogotchi],
    ['that rests', (id: string) => seedResting(id)],
  ] as const)('E07-REQ-24: one’s own, %s: `[]` and `false`', async (_, seed) => {
    const { world, mine, phone } = await neighbours();
    const second = await seed(world.kid.id);
    await seedFriendship(mine, second, 8, { cross_family: 0 });

    expect(await pageOf(phone, second.id)).toMatchObject({
      friendships: [],
      crossFamily: false,
      interactions: null,
    });
    // The control: that of somebody else has the entry.
    const cousin = await seedBaby(world.tutor.id);
    expect((await pageOf(phone, cousin.id)).friendships.length).toBeGreaterThan(0);
  });
});

describe('who is told what', () => {
  it('E07-REQ-24: nobody is told of the friendship of two of others, nor of its row', async () => {
    const { world, mine, pet, phone, phoneOf } = await neighbours();
    const cousin = await seedBaby(world.tutor.id, ROOMY);
    const theirs = await seedFriendship(cousin, pet, 33, { milestones_granted: 1 });
    const own = await seedFriendship(mine, pet, 7);

    const response = await phone.get(pagePath(pet.id));
    const text = await response.text();
    for (const secret of [cousin.id, theirs.id, own.id, 'milestone', 'last_date', 'lastDate']) {
      expect(text, secret).not.toContain(secret);
    }
    expect((await pageOf(phone, pet.id)).friendships).toEqual([entry(mine, 1, 7, 20)]);
    // Whoever has none of the pair, not even its owner's administrator.
    expect((await pageOf(await phoneOf('otherTutor'), pet.id)).friendships).toEqual([]);
  });

  it('E07-REQ-24: writes nothing', async () => {
    const { mine, pet, phone } = await neighbours({}, { last_updated_at: NOW - 3400 * MINUTE });
    await seedFriendship(mine, pet, 9);
    const before = await everythingKept();

    await expectOnlyRead(phone, pagePath(pet.id));

    expect(await everythingKept()).toEqual(before);
  });

  it('E07-REQ-24: the uses are those of whoever looks and of today', async () => {
    const { world, pet, phone, phoneOf } = await neighbours();
    await seedUsage(world.tutor.id, 1, NOW, 'date');
    await seedUsage(world.other.id, 1, NOW, 'date');
    await seedUsage(world.kid.id, 1, NOW - DAY, 'date');

    expect((await pageOf(phone, pet.id)).interactions?.date).toEqual({ used: 0, max: 1 });
    expect((await pageOf(await phoneOf('tutor'), pet.id)).interactions?.date).toEqual({
      used: 1,
      max: 1,
    });
  });
});

describe('what comes back (D-E07-08)', () => {
  it('E07-REQ-24: a pair with one that rests is told to nobody, and comes back with its points', async () => {
    const { world, phoneOf } = await setUp();
    const [mine] = [await seedAdult(world.kid.id), await seedAdult(world.kid.id)];
    const [pet] = [await seedAdult(world.other.id), await seedAdult(world.other.id)];
    const row = await seedFriendship(mine, pet, 14);
    const [phone, own] = [await phoneOf('kid'), await phoneOf('other')];
    const told = async () =>
      (await pageOf(phone, pet.id)).friendships.find(
        ({ myCarogotchiId }) => myCarogotchiId === mine.id,
      );
    expect(await told()).toEqual(entry(mine, 3, 14, 20));

    await success(await sendToRest(phone, mine.id));
    expect(await told()).toBeUndefined();
    expect(await answerOf(await own.get(pagePath(mine.id)))).toBe('404 not_found');
    expect(await friendships()).toEqual([row]);

    await success(await bringHome(phone, mine.id));
    expect(await told()).toEqual(entry(mine, 3, 14, 20));
    expect(await friendships()).toEqual([row]);
  });

  it('E07-REQ-24: one of a retired Member too, and the next date goes on from there', async () => {
    const { world, mine, pet, phone, phoneOf, retire, reactivate, clock } = await neighbours();
    const row = await seedFriendship(mine, pet, 14);
    await retire(world.other.id);

    expect(await answerOf(await phone.get(pagePath(pet.id)))).toBe('404 not_found');
    expect(await friendships()).toEqual([row]);

    clock.advance(DAY);
    await reactivate(world.other.id);
    const back = await phoneOf('kid');
    await update('carogotchis', mine.id, { ...ROOMY, last_updated_at: clock.now() });
    expect((await pageOf(back, pet.id)).friendships).toEqual([entry(mine, 3, 14, 20)]);
    const { friendship } = await dated(await sendDate(back, pet.id, mine.id));
    expect(friendship.points).toBeGreaterThan(14);
    expect(await friendships()).toMatchObject([{ id: row.id, created_at: NOW, version: 2 }]);
  });
});

it('E07-REQ-24: a date between the permission and the read: the points of before or those of after', async () => {
  const { mine, pet, phone, phoneOf } = await neighbours();
  await seedFriendship(mine, pet, 3);
  const own = await phoneOf('other');
  let happened = false;
  const slow = overtaken(
    phone,
    async () => undefined,
    true,
    async () => {
      await dated(await sendDate(own, mine.id, pet.id));
      happened = true;
    },
  );

  const page = await pageOf(slow.phone, pet.id);

  expect(happened).toBe(true);
  expect([entry(mine, 0, 3, 20), entry(mine, 1, 5, 20)]).toContainEqual(page.friendships[0]);
});

it('E07-REQ-24: the list of the Clan says nothing of friendships', async () => {
  const { mine, pet, phone } = await neighbours();
  await seedFriendship(mine, pet, 9);
  // `clanOf` admits no key too many.
  expect(JSON.stringify(await clanOf(phone))).not.toMatch(/friendship|points/i);
});
