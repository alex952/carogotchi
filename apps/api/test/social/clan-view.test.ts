/** `GET /api/clan`: the Families with what they have at home, and who needs help. */
import { beforeEach, describe, expect, it } from 'vitest';
import { DAY, NOW, reading, setUp } from '../collection/setup';
import { answerOf } from '../support/admin';
import { success } from '../support/adoption';
import { MINUTE } from '../support/care';
import { expectOnlyRead, watched } from '../support/carodex';
import {
  type CarogotchiSeed,
  EMPTY,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedInOrder,
  seedMany,
  seedReadyEgg,
  seedResting,
} from '../support/carogotchis';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { fillFamily, membersOf } from '../support/families';
import { snapshot, update } from '../support/inspect';
import { createD1Store, listClanCarogotchis, listRoster, needHelp } from '../support/seams';
import { seedFamily, seedMember } from '../support/seed';
import { CLAN, clanOf, miniOf, personOf, petsIn } from '../support/social';

beforeEach(resetDatabase);

const SICK = { wellbeing: 'sick', ...EMPTY } as const;
const SAD = { wellbeing: 'sad', sad_since: NOW, food: 0 } as const;

/** The names of the strip, in its order. */
const strip = async (phone: Parameters<typeof clanOf>[0]) =>
  (await clanOf(phone)).needHelp.map(({ carogotchi }) => carogotchi.name);

describe('what goes out', () => {
  it('E06-REQ-01 to 04, D-E06-40: the whole answer, and nothing else of anybody', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, tutor, admin, other, otherTutor, familyA, familyB } = world;
    await update('members', other.id, { avatar_id: 'avatar-5' });
    const empty = await seedFamily(world.clan.id, 'Olivo Cuatro');
    const [egg, sick] = await seedInOrder(kid.id, [
      seedCarogotchi,
      (id, seed) => seedBaby(id, { ...seed, ...SICK, name: 'Propio', version: 4 }),
    ]);
    const asleep = await seedAdult(admin.id, { asleep: 1, energy: 3000, name: 'Siesta' });
    const sad = await seedBaby(other.id, { ...SAD, name: 'Musgo', version: 12 });
    await seedResting(other.id);

    const response = await (await phoneOf('kid')).get(CLAN);

    expect(response.headers.get('cache-control')).toBe('no-store');
    expect((await success(response)).body).toStrictEqual({
      serverNow: NOW,
      memberId: kid.id,
      needHelp: [
        {
          carogotchi: miniOf(sad),
          owner: { ...personOf(other), avatarId: 'avatar-5', familyId: familyB.id },
        },
      ],
      families: [
        {
          id: familyA.id,
          name: familyA.name,
          own: true,
          members: [
            { ...personOf(admin), carogotchis: [miniOf(asleep)] },
            { ...personOf(kid), carogotchis: [egg, sick].map((pet) => miniOf(pet as never)) },
            { ...personOf(tutor), carogotchis: [] },
          ],
        },
        { id: empty.id, name: empty.name, own: false, members: [] },
        {
          id: familyB.id,
          name: familyB.name,
          own: false,
          members: [
            { ...personOf(other), avatarId: 'avatar-5', carogotchis: [miniOf(sad)] },
            { ...personOf(otherTutor), carogotchis: [] },
          ],
        },
      ],
    });
  });

  it('E06-REQ-01: writes nothing', async () => {
    const { world, phoneOf } = await setUp();
    await seedBaby(world.other.id, { last_updated_at: NOW - 3400 * MINUTE });

    await expectOnlyRead(await phoneOf('kid'), CLAN);
  });

  it('E06-REQ-01: with nobody else and nothing at home', async () => {
    const { world, phoneOf } = await setUp();

    const seen = await clanOf(await phoneOf('kid'));

    expect(seen.needHelp).toEqual([]);
    expect(petsIn(seen)).toEqual([]);
    expect(seen.families.map(({ id }) => id)).toEqual([world.familyA.id, world.familyB.id]);
  });
});

describe('the order', () => {
  it('E06-REQ-02: the own Family first, wherever its name is, and the others by their key', async () => {
    const { world, phoneOf } = await setUp();
    // The key orders them, and neither the name nor when they arrived.
    const add = async (name: string, key: string) => {
      const { id } = await seedFamily(world.clan.id, name);
      await update('families', id, { name_key: key });
      return id;
    };
    const b = await add('Olivo Cuatro', 'b');
    const d = await add('Olivo Cinco', 'd');
    const a = await add('Olivo Seis', 'a');
    await update('families', world.familyB.id, { name_key: 'c' });
    await update('families', world.familyA.id, { name_key: 'z' });

    const order = async (who: 'kid' | 'other') =>
      (await clanOf(await phoneOf(who))).families.map(({ id, own }) => [id, own]);

    expect(await order('kid')).toEqual([
      [world.familyA.id, true],
      [a, false],
      [b, false],
      [world.familyB.id, false],
      [d, false],
    ]);
    expect(await order('other')).toEqual([
      [world.familyB.id, true],
      [a, false],
      [b, false],
      [d, false],
      [world.familyA.id, false],
    ]);
  });

  it('E06-REQ-02: Members by their key, whoever asks included, without those retired', async () => {
    const { world, phoneOf } = await setUp();
    const { familyA, familyB } = world;
    // Upper case goes before lower case in the name, and not in its key.
    await seedMember(familyA.id, { name: 'ana' });
    await seedMember(familyA.id, { name: 'Zoe' });
    await seedMember(familyB.id, { name: 'dora' });

    const { families } = await clanOf(await phoneOf('kid'));

    expect(families.map(({ members }) => members.map((one) => one.displayName))).toEqual([
      ['Alba', 'ana', 'Bruno', 'Tutora', 'Zoe'],
      ['Clara', 'dora', 'Tutor'],
    ]);
  });

  it('E06-REQ-03: Carogotchis by arrival and then by id, whatever happens to them', async () => {
    const { world, phoneOf } = await setUp();
    const { other } = world;
    const [first, second] = await seedInOrder(other.id, [
      (id, seed) => seedAdult(id, { ...seed, ...SICK, name: 'Zeta' }),
      (id, seed) => seedBaby(id, { ...seed, asleep: 1, energy: 100, name: 'Alfa', version: 9 }),
    ]);
    const same = [];
    for (let i = 0; i < 4; i += 1) same.push(await seedBaby(other.id));
    const phone = await phoneOf('kid');
    const expected = [first?.id, second?.id, ...same.map(({ id }) => id).sort()];

    expect(petsIn(await clanOf(phone))).toEqual(expected);
    await update('carogotchis', String(second?.id), { version: 1, last_updated_at: NOW - MINUTE });
    expect(petsIn(await clanOf(phone))).toEqual(expected);
  });
});

describe('a Carogotchi of the list', () => {
  it.each<[string, CarogotchiSeed]>([
    ['just saved', {}],
    ['one that has become sad', { last_updated_at: NOW - 2000 * MINUTE }],
    ['one that has become sick', { last_updated_at: NOW - 3400 * MINUTE }],
    ['one that woke up by itself', { asleep: 1, energy: 7000, last_updated_at: NOW - DAY }],
    ['one that sleeps', { asleep: 1, energy: 100, last_updated_at: NOW - 60 * MINUTE }],
    ['one saved later than now', { last_updated_at: NOW + 5 * MINUTE }],
  ])('E06-REQ-03, E06-REQ-05: %s is as its own reading says', async (_, seed) => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.other.id, { version: 7, ...seed });
    const own = await reading(pet.id, NOW);
    if (!own) throw new Error('there is no reading');
    const before = await snapshot();

    const [mine, theirs] = (await clanOf(await phoneOf('kid'))).families;

    expect(mine?.members.flatMap(({ carogotchis }) => carogotchis)).toEqual([]);
    const { wellbeing, asleep } = own.carogotchi;
    expect(theirs?.members[0]?.carogotchis).toEqual([miniOf(pet, { wellbeing, asleep })]);
    expect((await snapshot()).carogotchis).toEqual(before.carogotchis);
    expect((await snapshot()).activity).toEqual([]);
  });

  it('E06-REQ-05: those states are what they are called', async () => {
    const { world, phoneOf } = await setUp();
    for (const [name, minutes] of [
      ['Bien', 1900],
      ['Triste', 1920],
      ['Aún triste', 3359],
      ['Malito', 3360],
    ] as const) {
      await seedBaby(world.other.id, { name, last_updated_at: NOW - minutes * MINUTE });
    }

    const { needHelp: found } = await clanOf(await phoneOf('kid'));

    expect(found.map(({ carogotchi: { name, wellbeing } }) => [name, wellbeing])).toEqual([
      ['Malito', 'sick'],
      ['Aún triste', 'sad'],
      ['Triste', 'sad'],
    ]);
  });

  it('E06-REQ-03: an egg has no name, also when it can hatch', async () => {
    const { world, phoneOf } = await setUp();
    const eggs = [await seedCarogotchi(world.other.id), await seedReadyEgg(world.other.id)];

    const seen = await clanOf(await phoneOf('kid'));

    const found = seen.families[1]?.members[0]?.carogotchis ?? [];
    expect(found.map(({ stage, name }) => [stage, name])).toEqual([
      ['egg', null],
      ['egg', null],
    ]);
    expect(petsIn(seen).sort()).toEqual(eggs.map(({ id }) => id).sort());
  });
});

describe('who needs help', () => {
  it('E06-REQ-04: the sick ones first and, in each group, by name as in Spanish', async () => {
    const { world, phoneOf } = await setUp();
    const { other, otherTutor, tutor, admin } = world;
    const owners = [other, otherTutor, tutor, admin];
    const seeds = [
      ['Zarza', SAD],
      ['ópalo', SAD],
      ['Oca', SAD],
      ['Ñu', SAD],
      ['Nube', SAD],
      ['árbol', SAD],
      ['Zeta', SICK],
      ['Álamo', SICK],
      ['brote', SICK],
      ['Cardo', SICK],
    ] as const;
    for (const [index, [name, state]] of seeds.entries()) {
      await seedBaby(String(owners[index % owners.length]?.id), { ...state, name });
    }

    expect(await strip(await phoneOf('kid'))).toEqual([
      'Álamo',
      'brote',
      'Cardo',
      'Zeta',
      'árbol',
      'Nube',
      'Ñu',
      'Oca',
      'ópalo',
      'Zarza',
    ]);
  });

  it('E06-REQ-04: with the same name, by id', async () => {
    const { world, phoneOf } = await setUp();
    const twins = [];
    for (const owner of [world.tutor, world.other, world.admin, world.otherTutor, world.other]) {
      twins.push((await seedBaby(owner.id, { ...SICK, name: 'Musgo' })).id);
    }

    const { needHelp: found } = await clanOf(await phoneOf('kid'));

    expect(found.map(({ carogotchi }) => carogotchi.id)).toEqual(twins.sort());
  });

  it('E06-REQ-04: 20 of 21, cut once they are in order', async () => {
    const { world, phoneOf } = await setUp();
    // The first to arrive are the last by name, and the one that is sick arrives after all.
    const letters = 'ABCDEFGHIJKLMNOPQRST'.split('').reverse();
    for (const [index, letter] of letters.entries()) {
      const owner = index % 2 ? world.other : world.tutor;
      await seedBaby(owner.id, { ...SAD, name: `Pet ${letter}`, created_at: NOW - DAY + index });
    }
    await seedBaby(world.otherTutor.id, { ...SICK, name: 'Zeta' });

    const seen = await clanOf(await phoneOf('kid'));

    expect(seen.needHelp.map(({ carogotchi }) => carogotchi.name)).toEqual([
      'Zeta',
      ...letters
        .toReversed()
        .slice(0, 19)
        .map((letter) => `Pet ${letter}`),
    ]);
    expect(petsIn(seen), 'the Families have them all').toHaveLength(21);
  });

  it('E06-REQ-04: of my Family and of the others, and never my own', async () => {
    const { world, phoneOf } = await setUp();
    for (const who of ['kid', 'tutor', 'admin', 'other'] as const) {
      await seedBaby(world[who].id, { ...SICK, name: world[who].display_name });
    }

    expect(await strip(await phoneOf('kid'))).toEqual(['Alba', 'Clara', 'Tutora']);
    expect(await strip(await phoneOf('admin'))).toEqual(['Bruno', 'Clara', 'Tutora']);
    expect(await strip(await phoneOf('other'))).toEqual(['Alba', 'Bruno', 'Tutora']);
    expect(await strip(await phoneOf('otherTutor'))).toEqual(['Alba', 'Bruno', 'Clara', 'Tutora']);
  });

  it('E06-REQ-04, D-E06-31: one that sleeps too; neither one that is well, nor an egg', async () => {
    const { world, phoneOf } = await setUp();
    await seedBaby(world.other.id, { ...SICK, asleep: 1, name: 'Malito' });
    await seedAdult(world.other.id, { ...SAD, asleep: 1, energy: 100, name: 'Triste' });
    await seedAdult(world.other.id, { name: 'Bien' });
    await seedCarogotchi(world.other.id, { last_updated_at: NOW - 30 * DAY });
    await seedResting(world.other.id, NOW, { ...SICK, name: 'Descansa' });
    await seedBaby(world.retired.id, { ...SICK, name: 'Perdido' });

    const { needHelp: found } = await clanOf(await phoneOf('kid'));

    expect(found.map(({ carogotchi: { name, asleep } }) => [name, asleep])).toEqual([
      ['Malito', true],
      ['Triste', true],
    ]);
  });

  it('E06-REQ-04: `needHelp` alone, for E08, says the same', async () => {
    const { world, phoneOf } = await setUp();
    await seedBaby(world.other.id, { ...SICK, name: 'Musgo' });
    await seedBaby(world.kid.id, { ...SICK, name: 'Propio' });
    await seedBaby(world.tutor.id, { last_updated_at: NOW - 2000 * MINUTE, name: 'Brote' });
    const reader = { memberId: world.kid.id, familyId: world.familyA.id };

    const alone = await needHelp({ store: createD1Store(testEnv.DB), now: NOW }, reader);

    expect(alone.map(({ carogotchi }) => carogotchi.name)).toEqual(['Musgo', 'Brote']);
    expect(alone).toEqual((await clanOf(await phoneOf('kid'))).needHelp);
  });
});

describe('the queries', () => {
  /** Without those that say who asks. */
  const ofTheGame = (asked: ReturnType<typeof watched>['asked']) =>
    asked.filter(({ sql }) => !/\b(sessions|device_passes)\b/i.test(sql));

  it('E06-REQ-06 (AD-95): two, whatever the size of the Clan', async () => {
    const { world, phoneOf } = await setUp();
    const { phone, asked } = watched(await phoneOf('kid'));
    await clanOf(phone);
    const few = ofTheGame(asked.splice(0)).map(({ sql }) => sql);
    expect(few, few.join('\n')).toHaveLength(2);

    for (const family of [world.familyA, world.familyB]) {
      await fillFamily(family.id);
      for (const { id, status } of await membersOf(family.id)) {
        if (status === 'active') for (let i = 0; i < 3; i += 1) await seedBaby(String(id), SICK);
      }
    }
    await clanOf(phone);

    expect(ofTheGame(asked).map(({ sql }) => sql)).toEqual(few);
  });

  it('E06-REQ-06: that of the Carogotchis never reads one that rests', async () => {
    const { world, phoneOf } = await setUp();
    await seedAdult(world.other.id);
    const { phone, asked } = watched(await phoneOf('kid'));

    await clanOf(phone);

    const ofPets = asked.filter(({ sql }) => /\bcarogotchis\b/i.test(sql));
    expect(ofPets).toHaveLength(1);
    const [{ sql, values }] = ofPets as [(typeof ofPets)[number]];
    const plan = await testEnv.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`)
      .bind(...values)
      .all<{ detail: string }>();
    const steps = plan.results.map(({ detail }) => detail).join('\n');
    expect(steps).toMatch(/SEARCH .*carogotchis_member_home \(member_id=\? AND resting=\?\)/);
  });

  it('E06-REQ-03: 500 Carogotchis at most', async () => {
    const { world, phoneOf } = await setUp();
    await seedMany(world.other.id, 501, NOW - DAY, { stage: 'adult' });
    await seedMany(world.other.id, 60, NOW - 2 * DAY, {
      stage: 'adult',
      resting: 1,
      rested_at: NOW,
    });

    expect(petsIn(await clanOf(await phoneOf('kid')))).toHaveLength(500);
  });
});

describe('for the other modules', () => {
  const store = () => createD1Store(testEnv.DB);

  it('AD-95 (D-E06-18): each one with its owner and what nobody has saved yet', async () => {
    const { world } = await setUp();
    const neglected = await seedBaby(world.other.id, { last_updated_at: NOW - 3400 * MINUTE });
    const own = await seedAdult(world.kid.id);
    await seedResting(world.kid.id);
    await seedBaby(world.retired.id);

    const found = await listClanCarogotchis(store(), NOW);

    expect(found).toHaveLength(2);
    expect(found.find(({ mini }) => mini.id === own.id)).toEqual({
      ownerId: world.kid.id,
      mini: miniOf(own),
      pendingTransitions: [],
    });
    const read = await reading(neglected.id, NOW);
    expect(read?.pendingTransitions).toHaveLength(2);
    expect(found.find(({ mini }) => mini.id === neglected.id)).toEqual({
      ownerId: world.other.id,
      mini: miniOf(neglected, { wellbeing: 'sick' }),
      pendingTransitions: read?.pendingTransitions,
    });
  });

  it('E06-REQ-02: the roster has every Family by its key, whoever is in it', async () => {
    const { world } = await setUp();
    const empty = await seedFamily(world.clan.id, 'Olivo Cuatro');

    const roster = await listRoster(store());

    expect(roster.map(({ id, name, nameKey }) => [id, name, nameKey])).toEqual([
      [empty.id, empty.name, empty.name_key],
      [world.familyB.id, world.familyB.name, world.familyB.name_key],
      [world.familyA.id, world.familyA.name, world.familyA.name_key],
    ]);
    expect(roster[0]?.members).toEqual([]);
    expect(roster[1]?.members).toEqual([world.other, world.otherTutor].map(personOf));
  });
});

it('E06-REQ-02: a new name and a new Family are there in the next read', async () => {
  const { world, phoneOf } = await setUp();
  const pet = await seedBaby(world.other.id, { ...SICK, name: 'Musgo' });
  const phone = await phoneOf('kid');
  await clanOf(phone);

  await update('members', world.other.id, { display_name: 'Ñandú', display_name_key: 'ñandú' });
  await update('carogotchis', pet.id, { name: 'Brote', version: 2 });
  await update('families', world.familyB.id, { name: 'Olivo Seis', name_key: 'olivo seis' });

  const seen = await clanOf(phone);
  expect(seen.needHelp).toEqual([
    {
      carogotchi: miniOf(pet, { name: 'Brote', version: 2 }),
      owner: { ...personOf(world.other), displayName: 'Ñandú', familyId: world.familyB.id },
    },
  ]);
  expect(seen.families[1]).toMatchObject({ name: 'Olivo Seis' });
  expect(await answerOf(await phone.get(CLAN))).toBe('200');
});
