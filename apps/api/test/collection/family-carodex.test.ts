/** `GET /api/carodex/family`: who has each Species, and nothing else of anybody (CONTRACTS-5.3.md). */
import { beforeEach, describe, expect, it } from 'vitest';
import { answerOf } from '../support/admin';
import { success } from '../support/adoption';
import {
  CATALOGUE,
  expectIndexed,
  expectOnlyRead,
  familyOf,
  mineOf,
  namesIn,
  OF_FAMILY,
  shownAs,
  speciesAt,
  watched,
} from '../support/carodex';
import {
  hatch,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedPendingEgg,
  seedReadyEgg,
  seedResting,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { fillFamily, MAX_ACTIVE_MEMBERS, membersOf } from '../support/families';
import { snapshot, update } from '../support/inspect';
import { seedMember } from '../support/seed';
import { AN_UNKNOWN_ID } from '../support/world';
import { DAY, NOW, setUp, type Who } from './setup';

beforeEach(resetDatabase);

/** The kid has one Species, and in the other Family there is every one, in every state. */
async function twoFamilies() {
  const context = await setUp();
  const { kid, other, otherTutor, retired } = context.world;
  const own = await seedAdult(kid.id, { species_id: speciesAt(2), name: 'Musgo' });
  const theirs = [];
  for (const [place, id] of CATALOGUE.entries()) {
    const owner = place % 2 ? other : otherTutor;
    theirs.push(
      await seedAdult(owner.id, { species_id: id, name: `Ajeno ${place}` }),
      await seedResting(owner.id, NOW, { species_id: id, name: `Dormilón ${place}` }),
    );
  }
  theirs.push(await seedAdult(retired.id, { species_id: speciesAt(0), name: 'Perdido' }));
  return { ...context, own, theirs };
}

const OF_THE_FIRST: Who[] = ['kid', 'tutor', 'admin'];
const OF_THE_SECOND: Who[] = ['other', 'otherTutor'];

describe('another Family', () => {
  it.each(OF_THE_FIRST)('E05-REQ-60, E05-REQ-61: %s sees only their own', async (who) => {
    const { world, phoneOf } = await twoFamilies();

    const response = await (await phoneOf(who)).get(OF_FAMILY);

    expect(response.headers.get('cache-control')).toBe('no-store');
    expect((await success(response)).body).toStrictEqual({
      serverNow: NOW,
      memberId: world[who].id,
      total: CATALOGUE.length,
      species: [{ speciesId: speciesAt(2), members: [shownAs(world.kid)] }],
    });
  });

  it.each(OF_THE_SECOND)('E05-REQ-60, E05-REQ-61: %s sees only theirs', async (who) => {
    const { world, phoneOf } = await twoFamilies();

    const found = await familyOf(await phoneOf(who));

    expect(found.memberId).toBe(world[who].id);
    expect(found.species).toEqual(
      CATALOGUE.map((speciesId, place) => ({
        speciesId,
        members: [shownAs(place % 2 ? world.other : world.otherTutor)],
      })),
    );
  });

  it.each([...OF_THE_FIRST, ...OF_THE_SECOND])(
    'E05-REQ-61: a query changes nothing for %s',
    async (who) => {
      const { world, phoneOf } = await twoFamilies();
      const mine = world[who].family_id;
      const [family, member] =
        mine === world.familyA.id
          ? [world.familyB.id, world.other.id]
          : [world.familyA.id, world.kid.id];
      const phone = await phoneOf(who);
      const plain = await familyOf(phone);

      for (const query of [
        `?familyId=${family}`,
        `?family_id=${family}`,
        `?family=${family}`,
        `?id=${family}`,
        `?memberId=${member}`,
        `?familyId=${mine}&familyId=${family}`,
        '?familyId=',
        '?familyId=nope',
        '?all=true',
      ]) {
        expect(await familyOf(phone, query), query).toEqual(plain);
      }
    },
  );

  it.each([...OF_THE_FIRST, ...OF_THE_SECOND])(
    'E05-REQ-61: there is no route to it, for %s',
    async (who) => {
      const { world, phoneOf } = await twoFamilies();
      const phone = await phoneOf(who);
      const before = await snapshot();

      for (const id of [world.familyA.id, world.familyB.id, AN_UNKNOWN_ID, 'nope']) {
        for (const path of [
          `/api/carodex/family/${id}`,
          `/api/carodex/families/${id}`,
          `/api/carodex/${id}`,
          `/api/families/${id}/carodex`,
          `/api/admin/families/${id}/carodex`,
        ]) {
          expect(await answerOf(await phone.get(path)), path).toBe('404 not_found');
        }
      }

      expect(await snapshot()).toEqual(before);
    },
  );
});

describe('what goes out', () => {
  it('E05-REQ-60, E05-REQ-61: the exact keys, and nothing of any Carogotchi', async () => {
    const { world, phoneOf, own, theirs } = await twoFamilies();
    const rests = await seedResting(world.tutor.id, NOW - DAY, {
      species_id: speciesAt(2),
      name: 'Siesta',
      hatched_at: NOW - 7 * DAY,
    });
    const egg = await seedCarogotchi(world.tutor.id, { species_id: speciesAt(6) });

    const { body } = await success(await (await phoneOf('kid')).get(OF_FAMILY));

    expect(Object.keys(body).sort()).toEqual(['memberId', 'serverNow', 'species', 'total']);
    const [only, ...more] = body.species as { members: object[] }[];
    expect(more).toEqual([]);
    expect(Object.keys(only as object).sort()).toEqual(['members', 'speciesId']);
    expect(only?.members).toHaveLength(2);
    for (const member of only?.members ?? []) {
      expect(Object.keys(member).sort()).toEqual(['avatarId', 'displayName', 'id']);
    }
    const text = JSON.stringify(body);
    for (const pet of [own, rests, egg, ...theirs]) {
      expect(text).not.toContain(pet.id);
      if (pet.name) expect(text).not.toContain(pet.name);
    }
    for (const word of ['rest', 'stage', 'owned', 'hatched', 'discoveredAt', speciesAt(6)]) {
      expect(text, word).not.toContain(word);
    }
    expect(text).not.toContain(String(NOW - 7 * DAY));
  });

  it('E05-REQ-60: with nobody born, it is empty', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.other.id);

    expect(await familyOf(await phoneOf('kid'))).toEqual({
      serverNow: NOW,
      memberId: world.kid.id,
      total: CATALOGUE.length,
      species: [],
    });
  });
});

describe('who has it', () => {
  it('E05-REQ-60: Species in the order of the content, Members by name, whoever asks', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, tutor, admin, familyA } = world;
    // Upper case goes before lower case in the name, and not in its key.
    const zoe = await seedMember(familyA.id, { name: 'Zoe', avatarId: 'avatar-4' });
    const ana = await seedMember(familyA.id, { name: 'ana', avatarId: 'avatar-3' });
    for (const who of [zoe, tutor, kid, ana, admin]) {
      await seedAdult(who.id, { species_id: speciesAt(5) });
    }
    await seedAdult(zoe.id, { species_id: speciesAt(1) });
    await seedAdult(kid.id, { species_id: speciesAt(1) });
    await seedAdult(tutor.id, { species_id: speciesAt(7) });

    for (const who of OF_THE_FIRST) {
      expect((await familyOf(await phoneOf(who))).species, who).toEqual([
        { speciesId: speciesAt(1), members: [kid, zoe].map(shownAs) },
        { speciesId: speciesAt(5), members: [admin, ana, kid, tutor, zoe].map(shownAs) },
        { speciesId: speciesAt(7), members: [tutor].map(shownAs) },
      ]);
    }
  });

  it('E05-REQ-60: whoever has several of a Species is there once', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id);
    await seedBaby(world.kid.id);
    await seedResting(world.kid.id);
    await seedCarogotchi(world.kid.id);

    expect((await familyOf(await phoneOf('tutor'))).species).toEqual([
      { speciesId: speciesAt(0), members: [shownAs(world.kid)] },
    ]);
  });

  it('E05-REQ-55 (D-E05-61): one whose only Carogotchi of it rests has it, for everybody', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id, { species_id: speciesAt(0) });
    await seedResting(world.kid.id, NOW - DAY, { species_id: speciesAt(3) });

    for (const who of OF_THE_FIRST) {
      expect(namesIn(await familyOf(await phoneOf(who))), who).toEqual({
        [speciesAt(0)]: ['Bruno'],
        [speciesAt(3)]: ['Bruno'],
      });
    }
  });

  it('E05-REQ-55, E05-REQ-60: an egg says nothing, until it hatches', async () => {
    const { world, phoneOf } = await setUp();
    const egg = await seedReadyEgg(world.kid.id, { species_id: speciesAt(4) });
    await seedPendingEgg(world.kid.id, { content_id: speciesAt(5) });
    const tutor = await phoneOf('tutor');
    expect((await familyOf(tutor)).species).toEqual([]);

    await success(await hatch(await phoneOf('kid'), egg.id));

    expect(namesIn(await familyOf(tutor))).toEqual({ [speciesAt(4)]: ['Bruno'] });
  });

  it('E05-REQ-74: a retired Member is in no Species, and is back when reactivated', async () => {
    const { world, clock, phoneOf, retire, reactivate, comeBack } = await setUp();
    const { kid, tutor } = world;
    await seedAdult(kid.id, { species_id: speciesAt(0), hatched_at: NOW - DAY });
    await seedResting(kid.id, NOW, { species_id: speciesAt(6), hatched_at: NOW - 2 * DAY });
    await seedAdult(tutor.id, { species_id: speciesAt(0) });
    const mine = (await mineOf(await phoneOf('kid'))).discovered;
    const all = { [speciesAt(0)]: ['Bruno', 'Tutora'], [speciesAt(6)]: ['Bruno'] };
    expect(namesIn(await familyOf(await phoneOf('tutor')))).toEqual(all);

    await retire();
    clock.advance(3 * DAY);
    expect(namesIn(await familyOf(await phoneOf('tutor')))).toEqual({ [speciesAt(0)]: ['Tutora'] });

    // Active again, though they have not chosen their PIN.
    await reactivate();
    expect(namesIn(await familyOf(await phoneOf('tutor')))).toEqual(all);
    await retire();
    const phone = await comeBack();
    expect(namesIn(await familyOf(phone))).toEqual(all);
    expect((await mineOf(phone)).discovered).toEqual(mine);
  });

  it('E05-REQ-60: a full Family with every Species fits, without those retired', async () => {
    const { world, phoneOf } = await setUp();
    await fillFamily(world.familyA.id);
    const gone = await seedMember(world.familyA.id, { name: 'Antigua', retired: true });
    for (const { id } of [...(await membersOf(world.familyA.id)), gone]) {
      for (const speciesId of CATALOGUE) await seedAdult(String(id), { species_id: speciesId });
    }

    const { species } = await familyOf(await phoneOf('kid'));

    expect(species.map(({ speciesId }) => speciesId)).toEqual(CATALOGUE);
    for (const { members } of species) {
      expect(members).toHaveLength(MAX_ACTIVE_MEMBERS);
      expect(members.map(({ displayName }) => displayName)).not.toContain('Antigua');
    }
  });

  it('E05-REQ-60: shows the name and the avatar that they have now', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id);
    await update('members', world.kid.id, {
      display_name: 'Ñandú',
      display_name_key: 'ñandú',
      avatar_id: 'avatar-6',
    });

    expect((await familyOf(await phoneOf('tutor'))).species[0]?.members).toEqual([
      { id: world.kid.id, displayName: 'Ñandú', avatarId: 'avatar-6' },
    ]);
  });

  it('E05-REQ-60 (PINNED): one that the content does not know is left out', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.kid.id, { species_id: 'sin-contenido' });
    await seedAdult(world.kid.id, { species_id: speciesAt(1) });

    expect(namesIn(await familyOf(await phoneOf('tutor')))).toEqual({ [speciesAt(1)]: ['Bruno'] });
  });
});

describe('a read', () => {
  it('E05-REQ-57: writes nothing', async () => {
    const { phoneOf } = await twoFamilies();

    await expectOnlyRead(await phoneOf('kid'), OF_FAMILY);
  });

  it('E05-REQ-57: looks by Member with the index, in as many queries for one as for twelve', async () => {
    const { world, phoneOf } = await twoFamilies();
    const { phone, asked } = watched(await phoneOf('kid'));
    await familyOf(phone);
    const before = asked.splice(0);
    await expectIndexed(before);

    await fillFamily(world.familyA.id);
    for (const { id } of await membersOf(world.familyA.id)) await seedAdult(String(id));
    await familyOf(phone);

    expect(asked).toHaveLength(before.length);
  });
});
