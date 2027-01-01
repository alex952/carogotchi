/** «Familia» and «Clan» of CONTRACTS-8.1.md (R278, R279). */
import { WALL_FACT_TYPES, type WallFactType } from '@caromagotchi/contracts/wall';
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser } from '../support/browser';
import { seedBaby } from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { seedNeglectedPet } from '../support/metrics';
import { seedFamily, seedFamilyCode, seedMember } from '../support/seed';
import { seedDateWithEggs, seedWallFact, wallOf } from '../support/wall';
import { withSession } from '../support/world';
import { everyId, idsOf, NOW, neighbours, SECOND, sickIdOf } from './setup';

beforeEach(resetDatabase);

/** `neighbours` and a third Family, with somebody who has nothing to do with the other two. */
async function threeFamilies() {
  const context = await neighbours();
  const family = await seedFamily(context.world.clan.id, 'Olivo Tres');
  const code = await seedFamilyCode(family.id, '3333333333');
  const stranger = await seedMember(family.id, { name: 'Iris' });
  const third = newBrowser({ clock: context.clock });
  await withSession(third, stranger, code.id);
  return { ...context, stranger, third, theirs: await context.phoneOf('other') };
}

describe('the table of R278', () => {
  it('E08-REQ-03, E08-REQ-04: what each Family reads, and the whole Clan', async () => {
    const { world, kid, other, mine, pet, phone, theirs, third } = await threeFamilies();
    const cousin = await seedBaby(world.tutor.id, { name: 'Junco' });
    const at = (index: number) => NOW - index * SECOND;
    const help = await seedWallFact('interaction.help', {
      actor: kid,
      owner: other,
      pet,
      at: at(1),
    });
    const within = await seedWallFact('interaction.help', {
      actor: kid,
      owner: world.tutor,
      pet: cousin,
      at: at(2),
    });
    const [date, ownEgg, theirEgg] = await seedDateWithEggs({
      actor: kid,
      owner: other,
      own: mine,
      visited: pet,
      at: at(3),
    });
    const sick = sickIdOf(await seedNeglectedPet(other.id, at(4)), at(4));
    const born = await seedWallFact('carogotchi.hatched', { actor: kid, pet: mine, at: at(5) });
    const inAll = async (reader: typeof phone, scope: 'family' | 'clan') =>
      (await everyId(reader, scope)).sort();

    const ofKid = [help.id, within.id, date.id, ownEgg.id, born.id].sort();
    const ofOther = [help.id, date.id, theirEgg.id, sick].sort();
    const ofAll = [...new Set([...ofKid, ...ofOther])].sort();
    expect(await inAll(phone, 'family')).toEqual(ofKid);
    expect(await inAll(theirs, 'family')).toEqual(ofOther);
    expect(await inAll(third, 'family')).toEqual([]);
    for (const reader of [phone, theirs, third]) expect(await inAll(reader, 'clan')).toEqual(ofAll);
  });
});

describe('each type', () => {
  const BETWEEN = WALL_FACT_TYPES.filter(
    (type) => type.startsWith('interaction.') || type === 'visit.made',
  );
  const OF_ONE = WALL_FACT_TYPES.filter((type) => !BETWEEN.includes(type));

  it.each(BETWEEN)('E08-REQ-03: `%s` is of both Families, and of no other', async (type) => {
    const { kid, other, pet, phone, theirs, third } = await threeFamilies();
    const { id } = await seedWallFact(type, { actor: kid, owner: other, pet });

    expect(await everyId(phone, 'family')).toEqual([id]);
    expect(await everyId(theirs, 'family')).toEqual([id]);
    expect(await everyId(third, 'family')).toEqual([]);
    for (const reader of [phone, theirs, third])
      expect(await everyId(reader, 'clan')).toEqual([id]);
  });

  it.each(OF_ONE)('E08-REQ-03: `%s` is of the Family of its owner only', async (type) => {
    const { world, other, pet, phone, theirs, phoneOf } = await threeFamilies();
    const { id } = await seedWallFact(type as WallFactType, { actor: other, pet });

    expect(await everyId(phone, 'family')).toEqual([]);
    expect(await everyId(theirs, 'family')).toEqual([id]);
    expect(await everyId(await phoneOf('otherTutor'), 'family'), 'whoever reads it').toEqual([id]);
    expect(await everyId(phone, 'clan')).toEqual([id]);
    expect(world.otherTutor.family_id, 'control').toBe(other.family_id);
  });

  it.each(BETWEEN)('E08-REQ-03: `%s` within a Family is there once', async (type) => {
    const { world, kid, mine, phone, theirs } = await threeFamilies();
    const { id } = await seedWallFact(type, { actor: world.tutor, owner: kid, pet: mine });

    expect(await everyId(phone, 'family')).toEqual([id]);
    expect(await everyId(phone, 'clan')).toEqual([id]);
    expect(await everyId(theirs, 'family')).toEqual([]);
  });
});

describe('the egg of a friend (D-E08-13)', () => {
  it('E08-REQ-03: is not in the Family of whoever had the date, on any page', async () => {
    const { kid, other, phone, theirs, seedVisits } = await threeFamilies();
    const seeded = (await seedVisits(22)).map(({ id }) => id);
    const eggs = [];
    for (const at of [NOW + SECOND, NOW - 19.5 * SECOND, NOW - 30 * SECOND]) {
      const origin = 'friendship';
      eggs.push((await seedWallFact('egg.granted', { actor: kid, owner: other, origin, at })).id);
    }

    expect(await everyId(phone, 'family')).toEqual(seeded);
    expect(await everyId(theirs, 'family')).toEqual([
      eggs[0],
      ...seeded.slice(0, 20),
      eggs[1],
      ...seeded.slice(20),
      eggs[2],
    ]);
  });

  it('E08-REQ-03: within a Family, each of the two is there, once', async () => {
    const { world, kid, mine, phone } = await threeFamilies();
    const cousin = await seedBaby(world.tutor.id);
    const facts = await seedDateWithEggs({
      actor: kid,
      owner: world.tutor,
      own: mine,
      visited: cousin,
    });

    expect((await everyId(phone, 'family')).sort()).toEqual(facts.map(({ id }) => id).sort());
  });
});

it('E08-REQ-04 (R279): each entry of «Familia» is in «Clan», equal in every key', async () => {
  const { world, kid, other, mine, pet, phone, theirs } = await threeFamilies();
  await seedDateWithEggs({ actor: kid, owner: other, own: mine, visited: pet });
  await seedDateWithEggs({ actor: other, owner: kid, own: pet, visited: mine, at: NOW - 5 });
  for (const type of WALL_FACT_TYPES.filter((one) => one !== 'interaction.date')) {
    await seedWallFact(type, { actor: world.tutor, owner: kid, pet: mine, at: NOW - 9 });
  }
  await seedNeglectedPet(other.id, NOW - 6);
  await seedNeglectedPet(kid.id, NOW - 7);

  for (const reader of [phone, theirs]) {
    const { entries: all } = await wallOf(reader, { scope: 'clan' });
    const { entries: own } = await wallOf(reader, { scope: 'family' });
    expect(own.length, 'control').toBeGreaterThan(3);
    expect(own.length, 'control').toBeLessThan(all.length);
    expect(own).toStrictEqual(all.filter(({ id }) => idsOf(own).includes(id)));
  }
});

it('E08-REQ-03 (R280): the Family of a fact is the one that it was saved with', async () => {
  const { world, kid, other, pet, phone, theirs } = await threeFamilies();
  // As if the kid had been of the other Family that day.
  const then = { id: kid.id, family_id: world.familyB.id };
  const { id } = await seedWallFact('visit.made', { actor: then, owner: other, pet });

  expect(await everyId(phone, 'family')).toEqual([]);
  expect(await everyId(theirs, 'family')).toEqual([id]);
});

it('E08-REQ-04: a third one reads in «Clan» what they have nothing to do with', async () => {
  const { stranger, third, kid, other, pet } = await threeFamilies();
  const own = await seedBaby(stranger.id);
  const [seen, theirOwn] = [
    await seedWallFact('interaction.emote', { actor: kid, owner: other, pet }),
    await seedWallFact('carogotchi.evolved', { actor: stranger, pet: own, at: NOW - 1 }),
  ];

  expect(await everyId(third, 'clan')).toEqual([seen.id, theirOwn.id]);
  expect(await everyId(third, 'family')).toEqual([theirOwn.id]);
});
