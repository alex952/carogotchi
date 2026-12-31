/** «Names are of now» and `visitable` of CONTRACTS-8.1.md (R280, R281). */
import { beforeEach, describe, expect, it } from 'vitest';
import { success } from '../support/adoption';
import {
  bringHome,
  evolve,
  hatch,
  renamePet,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedGrownBaby,
  seedReadyEgg,
  seedResting,
  sendToRest,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { update } from '../support/inspect';
import { pagePath, personOf, seedSick } from '../support/social';
import { everyPage, seedWallFact, WALL, wallOf } from '../support/wall';
import { EVERYBODY, entryWith, NOW, neighbours, SCOPES, SECOND, wallPet } from './setup';

beforeEach(resetDatabase);

describe('names are of now (R280)', () => {
  it('E08-REQ-12: a new name of a Carogotchi is in every entry of it, on every page', async () => {
    const { phone, phoneOf, kid, other, mine, pet, seedVisits } = await neighbours();
    await seedVisits(24);
    // In a date it can be either of the two.
    await seedWallFact('interaction.date', { actor: kid, owner: other, pet, other: mine });
    await seedWallFact('interaction.date', { actor: other, owner: kid, pet: mine, other: pet });

    await success(await renamePet(await phoneOf('other'), pet.id, 'Nube'));

    for (const scope of SCOPES) {
      const entries = (await everyPage(phone, scope)).flat();
      expect(entries).toHaveLength(26);
      expect(JSON.stringify(entries)).not.toContain('Brisa');
      const named = entries.flatMap(({ carogotchi, other: second }) => [carogotchi, second]);
      const ofIt = named.filter((one) => one?.id === pet.id);
      expect(ofIt).toEqual(Array(26).fill(wallPet(pet, { name: 'Nube' })));
      expect(named.filter((one) => one?.id === mine.id)).toEqual(Array(2).fill(wallPet(mine)));
    }
  });

  it('E08-REQ-12: so is that of a Member, and their avatar, as actor and as owner', async () => {
    const { phone, phoneOf, kid, other, mine, pet } = await neighbours();
    await seedWallFact('visit.made', { actor: kid, owner: other, pet });
    await seedWallFact('visit.made', { actor: other, owner: kid, pet: mine, at: NOW - 1 });
    const admin = await phoneOf('admin');
    await success(await admin.post(`/api/members/${kid.id}/rename`, { displayName: 'Gil' }));
    await success(await phone.post('/api/me/profile', { avatarId: 'avatar-7' }));

    for (const reader of [phone, await phoneOf('other')]) {
      for (const scope of SCOPES) {
        const { entries } = await wallOf(reader, { scope });
        const now = { id: kid.id, displayName: 'Gil', avatarId: 'avatar-7' };
        expect(entries.map(({ actor, owner }) => [actor, owner])).toEqual([
          [now, personOf(other)],
          [personOf(other), now],
        ]);
        expect(JSON.stringify(entries)).not.toContain(kid.display_name);
      }
    }
  });

  it('E08-REQ-12: the stage is of now too, when it hatches and when it grows', async () => {
    const { phone, phoneOf, kid, other } = await neighbours();
    const egg = await seedReadyEgg(other.id);
    const baby = await seedGrownBaby(other.id, { name: 'Junco' });
    const [toEgg, toBaby] = [
      await seedWallFact('visit.made', { actor: kid, owner: other, pet: egg, at: NOW - SECOND }),
      await seedWallFact('visit.made', { actor: kid, owner: other, pet: baby, at: NOW - SECOND }),
    ];
    const theirs = await phoneOf('other');

    await success(await hatch(theirs, egg.id, 'Nube'));
    await success(await evolve(theirs, baby.id));

    expect((await entryWith(phone, toEgg.id))?.carogotchi).toEqual(
      wallPet(egg, { name: 'Nube', stage: 'baby' }),
    );
    expect((await entryWith(phone, toBaby.id))?.carogotchi).toEqual(
      wallPet(baby, { stage: 'adult' }),
    );
  });

  it('E08-REQ-12: and the Species', async () => {
    const { phone, kid, other, pet } = await neighbours();
    const { id } = await seedWallFact('visit.made', { actor: kid, owner: other, pet });
    await update('carogotchis', pet.id, { species_id: 'another' });

    expect((await entryWith(phone, id))?.carogotchi?.speciesId).toBe('another');
  });
});

describe('a Member who is retired (R280)', () => {
  it('E08-REQ-13: keeps their entries, as actor and as owner, and theirs is not visitable', async () => {
    const { phoneOf, world, kid, other, mine, pet, retire, reactivate, clock } = await neighbours();
    const { tutor } = world;
    const cousin = await seedBaby(tutor.id, { name: 'Junco' });
    const seeds = [
      { type: 'visit.made', actor: kid, owner: other, pet },
      { type: 'interaction.help', actor: other, owner: kid, pet: mine },
      { type: 'interaction.emote', actor: kid, owner: tutor, pet: cousin },
      { type: 'carogotchi.hatched', actor: kid, owner: kid, pet: mine },
      { type: 'interaction.date', actor: kid, owner: other, pet, other: mine },
      { type: 'egg.granted', actor: kid, owner: kid },
    ] as const;
    for (const [index, { type, ...seed }] of seeds.entries()) {
      await seedWallFact(type, { ...seed, at: NOW - index });
    }
    const readBy = async (who: 'admin' | 'otherTutor') => {
      const phone = await phoneOf(who);
      const read = [];
      for (const scope of SCOPES) read.push((await wallOf(phone, { scope })).entries);
      return read;
    };
    const before = { admin: await readBy('admin'), otherTutor: await readBy('otherTutor') };
    expect(before.admin[1]?.map(({ visitable }) => visitable)).toEqual([
      true,
      true,
      true,
      true,
      true,
      false,
    ]);

    await retire(kid.id);

    for (const who of ['admin', 'otherTutor'] as const) {
      const wanted = before[who].map((entries) =>
        entries.map((entry) => ({
          ...entry,
          visitable: entry.visitable && entry.owner?.id !== kid.id,
        })),
      );
      expect(await readBy(who), who).toStrictEqual(wanted);
    }

    clock.advance(SECOND);
    await reactivate(kid.id);
    expect(await readBy('admin')).toStrictEqual(before.admin);
  });

  it('E08-REQ-13: also when both of them are', async () => {
    const { phoneOf, kid, other, pet, retire } = await neighbours();
    const { id } = await seedWallFact('visit.made', { actor: kid, owner: other, pet });
    await retire(kid.id);
    await retire(other.id);

    expect(await entryWith(await phoneOf('admin'), id)).toMatchObject({
      actor: personOf(kid),
      owner: personOf(other),
      carogotchi: wallPet(pet),
      visitable: false,
    });
  });
});

describe('`visitable` (R281)', () => {
  it.each(EVERYBODY)(
    'E08-REQ-14: %s: true only for one of another that `GET /api/carogotchis/{id}` shows',
    async (who) => {
      const { world, phoneOf } = await neighbours();
      const { kid, tutor, other, otherTutor, admin, retired } = world;
      const owners = [kid, tutor, admin, other, otherTutor, retired];
      const pets = [];
      for (const owner of owners) {
        const lost = { species_id: 'no-such-species' };
        pets.push(
          ...[
            await seedBaby(owner.id),
            await seedCarogotchi(owner.id),
            await seedSick(owner.id),
            await seedAdult(owner.id, { asleep: 1 }),
            await seedResting(owner.id),
            await seedBaby(owner.id, lost),
          ].map((pet) => ({ pet, owner, isLost: pet.species_id === lost.species_id })),
        );
      }
      const facts = new Map<string, (typeof pets)[number]>();
      for (const [index, one] of pets.entries()) {
        const actor = one.owner === kid ? tutor : kid;
        const { id } = await seedWallFact('visit.made', { actor, ...one, at: NOW - index });
        facts.set(id, one);
      }
      const phone = await phoneOf(who);

      const entries = (await everyPage(phone, 'clan')).flat();

      expect(entries).toHaveLength(36);
      for (const { id, visitable } of entries) {
        const { pet, owner, isLost } = facts.get(id) as (typeof pets)[number];
        const isOwn = owner.id === world[who].id;
        const wanted = !isOwn && owner !== retired && pet.resting === 0 && !isLost;
        expect(visitable, `${owner.display_name}, ${pet.stage}`).toBe(wanted);
        if (isOwn) continue;
        const { status } = await phone.get(pagePath(pet.id));
        expect(visitable, 'as the visit answers').toBe(status === 200);
      }
      expect(entries.filter(({ visitable }) => visitable)).toHaveLength(16);
    },
  );

  it('E08-REQ-14: of a date, only the visited one counts', async () => {
    const { phone, phoneOf, kid, other, pet } = await neighbours();
    const mine = await seedResting(kid.id);
    const { id } = await seedWallFact('interaction.date', {
      actor: kid,
      owner: other,
      pet,
      other: mine,
    });

    expect((await entryWith(phone, id))?.visitable).toBe(true);
    expect((await entryWith(await phoneOf('admin'), id))?.visitable).toBe(true);
    expect((await entryWith(await phoneOf('other'), id))?.visitable).toBe(false);
  });

  it('E08-REQ-14: goes with it to rest and comes back home', async () => {
    const { phone, phoneOf, kid, other } = await neighbours();
    const adult = await seedAdult(other.id, { name: 'Junco' });
    const { id } = await seedWallFact('visit.made', { actor: kid, owner: other, pet: adult });
    const theirs = await phoneOf('other');
    const whole = await entryWith(phone, id);
    expect(whole).toMatchObject({ carogotchi: wallPet(adult), visitable: true });

    await success(await sendToRest(theirs, adult.id));
    expect(await entryWith(phone, id)).toStrictEqual({ ...whole, visitable: false });

    await success(await bringHome(theirs, adult.id));
    expect(await entryWith(phone, id)).toStrictEqual(whole);
  });

  it('E08-REQ-14: never says why not', async () => {
    const { phone, kid, other } = await neighbours();
    const resting = await seedResting(other.id);
    await seedWallFact('visit.made', { actor: kid, owner: other, pet: resting });

    const text = await (await phone.get(`${WALL}?scope=clan`)).text();

    expect(text).toContain(resting.id);
    expect(text).not.toMatch(/rest|retired|status|wellbeing|version|asleep|family/i);
  });
});
