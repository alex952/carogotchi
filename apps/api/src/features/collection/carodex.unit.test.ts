import { species } from '@caromagotchi/content/data';
import { familyCarodexSchema, myCarodexSchema } from '@caromagotchi/contracts/collection';
import { beforeEach, describe, expect, it } from 'vitest';
import { setUp } from '../../../test/care-retirement/setup';
import type { Browser } from '../../../test/support/browser';
import {
  forgetStreak,
  seedBaby,
  seedCarogotchi,
  seedResting,
  seedStreak,
} from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { snapshot } from '../../../test/support/inspect';
import { seedMember } from '../../../test/support/seed';
import commandsSource from '../care/commands.ts?raw';
import queriesSource from '../care/queries.ts?raw';
import carodexSource from './carodex.ts?raw';
import eggsSource from './eggs.ts?raw';
import streaksSource from './streaks.ts?raw';

// The exact answers, and that they are only of the Family of the session. The acceptance tests are in
// `test/collection`.

beforeEach(resetDatabase);

const ID = species.map(({ id }) => id);
const idOf = (index: number): string => ID[index] as string;

/** The answer as it was sent: parsing it would drop what is not in the contract. */
async function read(phone: Browser, path: string): Promise<unknown> {
  const response = await phone.get(path, { 'x-refresh': 'auto' });
  expect(response.status, path).toBe(200);
  return response.json();
}
const profileOf = (member: { id: string; display_name: string; avatar_id: string }) => ({
  id: member.id,
  displayName: member.display_name,
  avatarId: member.avatar_id,
});

describe('mine', () => {
  it('E05-REQ-55, E05-REQ-59: has what has hatched, in the order of the content', async () => {
    const { world, phoneOf } = await setUp();
    const kid = world.kid.id;
    // The later Species first, and the first to hatch of the other one in the middle.
    await seedBaby(kid, { species_id: idOf(6), hatched_at: TEST_NOW - 5 });
    await seedBaby(kid, { species_id: idOf(2), hatched_at: TEST_NOW - 20 });
    await seedResting(kid, TEST_NOW, { species_id: idOf(2), hatched_at: TEST_NOW - 30 });
    await seedBaby(kid, { species_id: idOf(2), hatched_at: TEST_NOW - 10 });
    await seedCarogotchi(kid, { species_id: idOf(2) });
    await seedCarogotchi(kid, { species_id: idOf(4) });
    await seedBaby(world.admin.id, { species_id: idOf(1) });
    await seedStreak(kid, { current: 3, last_day: '2026-01-14' });
    const phone = await phoneOf('kid');
    const before = await snapshot();

    const body = await read(phone, '/api/carodex');

    expect(body).toStrictEqual({
      serverNow: TEST_NOW,
      memberId: kid,
      total: ID.length,
      discovered: [
        { speciesId: idOf(2), discoveredAt: TEST_NOW - 30, owned: 3 },
        { speciesId: idOf(6), discoveredAt: TEST_NOW - 5, owned: 1 },
      ],
      streak: { current: 3, nextEggAt: 7 },
    });
    myCarodexSchema.parse(body);
    expect(await snapshot()).toEqual(before);
  });

  it('E05-REQ-59: of somebody new is empty', async () => {
    const { world, phoneOf } = await setUp();
    await forgetStreak(world.kid.id);

    expect(await read(await phoneOf('kid'), '/api/carodex')).toMatchObject({
      discovered: [],
      streak: { current: 0, nextEggAt: 3 },
    });
  });
});

describe('that of the Family', () => {
  it('E05-REQ-60: has each active Member once, by name, and nothing of a Carogotchi', async () => {
    const { world, phoneOf } = await setUp();
    const { admin, kid, tutor, familyA } = world;
    const gone = await seedMember(familyA.id, { name: 'Aarón', retired: true });
    // By name: Alba, Bruno, Tutora. The only one that she has of it rests, and counts (D-E05-61).
    await seedResting(tutor.id, TEST_NOW, { species_id: idOf(5) });
    await seedResting(kid.id, TEST_NOW, { species_id: idOf(5) });
    await seedBaby(kid.id, { species_id: idOf(5), hatched_at: TEST_NOW - 9, name: 'Secreto' });
    await seedBaby(admin.id, { species_id: idOf(5) });
    await seedBaby(tutor.id, { species_id: idOf(0) });
    await seedBaby(gone.id, { species_id: idOf(3) });
    await seedBaby(gone.id, { species_id: idOf(0) });
    await seedCarogotchi(kid.id, { species_id: idOf(1) });
    const phone = await phoneOf('kid');
    const before = await snapshot();

    const body = await read(phone, '/api/carodex/family');

    expect(body).toStrictEqual({
      serverNow: TEST_NOW,
      memberId: kid.id,
      total: ID.length,
      species: [
        { speciesId: idOf(0), members: [profileOf(tutor)] },
        { speciesId: idOf(5), members: [admin, kid, tutor].map(profileOf) },
      ],
    });
    familyCarodexSchema.parse(body);
    expect(await snapshot()).toEqual(before);
  });

  it('E05-REQ-61: is that of the session, whoever asks and whatever they ask for', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, admin, other, otherTutor, familyA, familyB } = world;
    await seedBaby(kid.id, { species_id: idOf(1) });
    await seedBaby(other.id, { species_id: idOf(2) });
    const [mine, theirs] = [
      [{ speciesId: idOf(1), members: [profileOf(kid)] }],
      [{ speciesId: idOf(2), members: [profileOf(other)] }],
    ];

    for (const [who, member, foreign, expected] of [
      ['admin', admin, { family: familyB.id, member: other.id }, mine],
      ['otherTutor', otherTutor, { family: familyA.id, member: kid.id }, theirs],
    ] as const) {
      const phone = await phoneOf(who);
      const query = `?familyId=${foreign.family}&memberId=${foreign.member}&id=${foreign.family}`;
      for (const path of ['/api/carodex/family', `/api/carodex/family${query}`]) {
        expect(await read(phone, path)).toMatchObject({ memberId: member.id, species: expected });
      }
      expect(await read(phone, `/api/carodex${query}`)).toMatchObject({
        memberId: member.id,
        discovered: [],
      });
      for (const path of [
        `/api/carodex/family/${foreign.family}`,
        `/api/carodex/${foreign.member}`,
        `/api/members/${foreign.member}/carodex`,
        `/api/families/${foreign.family}/carodex`,
      ]) {
        const response = await phone.get(path);
        expect(response.status, path).toBe(404);
        expect(await response.json()).toMatchObject({ error: { code: 'not_found' } });
      }
    }
  });

  it('E05-REQ-74: leaves out a retired Member, who is there again once reactivated', async () => {
    const { world, phoneOf, retire, comeBack, clock } = await setUp();
    const { kid } = world;
    await seedBaby(kid.id, { species_id: idOf(3), hatched_at: TEST_NOW - 7 });
    const members = async () =>
      familyCarodexSchema
        .parse(await read(await phoneOf('tutor'), '/api/carodex/family'))
        .species.map((one) => one.members.map(({ id }) => id));

    expect(await members()).toEqual([[kid.id]]);
    await retire();
    expect(await members()).toEqual([]);
    clock.advance(86_400_000);
    const phone = await comeBack();
    expect(await members()).toEqual([[kid.id]]);
    expect(await read(phone, '/api/carodex')).toMatchObject({
      discovered: [{ speciesId: idOf(3), discoveredAt: TEST_NOW - 7, owned: 1 }],
    });
  });
});

it('AD-74: `collection` reads only the public queries of `care`, which know nothing of it', () => {
  const importsOf = (source: string) =>
    [...source.matchAll(/from '([^']+)'/g)].map(([, path]) => String(path));
  const ofCare = [carodexSource, eggsSource, streaksSource]
    .flatMap(importsOf)
    .filter((path) => path.includes('/care/'));

  expect(ofCare).toEqual(['../care/queries']);
  expect(importsOf(queriesSource).filter((path) => path.includes('collection/'))).toEqual([]);
  expect(importsOf(commandsSource)).not.toContain('../collection/carodex');
});
