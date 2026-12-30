import { env } from 'cloudflare:workers';
import { clanViewSchema } from '@caromagotchi/contracts/clan-view';
import { beforeEach, describe, expect, it } from 'vitest';
import { setUp } from '../../../test/care-retirement/setup';
import { sameBrowser } from '../../../test/support/admin';
import type { Browser } from '../../../test/support/browser';
import {
  EMPTY,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedMany,
  seedResting,
} from '../../../test/support/carogotchis';
import { TEST_NOW, TestClock } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { snapshot } from '../../../test/support/inspect';
import { retiredByAdmin } from '../../../test/support/retirement';
import { seedFamily, seedMember } from '../../../test/support/seed';
import { hookedStore } from '../../../test/support/store-hooks';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { SqlValue, Store } from '../../store/store';
import { listRoster, readRosterMember } from '../clan/roster';
import { needHelp } from './clan';

// The exact answer, its order and its two queries. The acceptance tests are in `test/social`.

beforeEach(resetDatabase);

const MINUTE = 60_000;
const sick = { ...EMPTY, wellbeing: 'sick' } as const;
const sad = { ...EMPTY, wellbeing: 'sad', sad_since: TEST_NOW } as const;

/** The answer as it was sent, which must also be that of the contract. */
async function read(phone: Browser) {
  const response = await phone.get('/api/clan', { 'x-refresh': 'auto' });
  expect(response.status).toBe(200);
  const body = await response.json();
  clanViewSchema.parse(body);
  return body as ReturnType<typeof clanViewSchema.parse>;
}

const miniOf = (pet: Awaited<ReturnType<typeof seedCarogotchi>>, more: object = {}) => ({
  id: pet.id,
  speciesId: pet.species_id,
  stage: pet.stage,
  name: pet.name,
  wellbeing: pet.wellbeing,
  asleep: pet.asleep === 1,
  version: pet.version,
  ...more,
});
const personOf = (member: { id: string; display_name: string; avatar_id: string }) => ({
  id: member.id,
  displayName: member.display_name,
  avatarId: member.avatar_id,
});

describe('the Clan', () => {
  it('E06-REQ-01 to 03, 06: has only what D-E06-40 says, in its order, and writes nothing', async () => {
    const { world, phoneOf } = await setUp();
    const { admin, kid, tutor, other, otherTutor, retired, familyA, familyB, clan } = world;
    const nobody = await seedFamily(clan.id, 'Olivo Cuatro');
    await seedMember(nobody.id, { name: 'Ausente', retired: true });
    // Its name goes first, but the Family of whoever asks goes before.
    const third = await seedFamily(clan.id, 'Olivo Cero');
    const late = await seedAdult(other.id, { created_at: TEST_NOW, asleep: 1, version: 7 });
    const egg = await seedCarogotchi(other.id, { created_at: TEST_NOW - 5 });
    const own = await seedBaby(kid.id);
    await seedResting(other.id);
    await seedResting(kid.id);
    await seedResting(tutor.id, TEST_NOW, sick);
    await seedBaby(retired.id, sick);
    const phone = await phoneOf('kid');
    const before = await snapshot();

    const body = await read(phone);

    expect(body).toStrictEqual({
      serverNow: TEST_NOW,
      memberId: kid.id,
      needHelp: [],
      families: [
        {
          id: familyA.id,
          name: familyA.name,
          own: true,
          members: [
            { ...personOf(admin), carogotchis: [] },
            { ...personOf(kid), carogotchis: [miniOf(own)] },
            { ...personOf(tutor), carogotchis: [] },
          ],
        },
        { id: third.id, name: 'Olivo Cero', own: false, members: [] },
        { id: nobody.id, name: 'Olivo Cuatro', own: false, members: [] },
        {
          id: familyB.id,
          name: familyB.name,
          own: false,
          members: [
            { ...personOf(other), carogotchis: [miniOf(egg), miniOf(late)] },
            { ...personOf(otherTutor), carogotchis: [] },
          ],
        },
      ],
    });
    expect(await snapshot()).toEqual(before);
  });

  it('E06-REQ-02, 06: is the same for every role, but for whose it is', async () => {
    const { world, phoneOf } = await setUp();
    await seedResting(world.other.id, TEST_NOW, sick);
    await seedBaby(world.retired.id, sick);
    const ill = await seedBaby(world.kid.id, sick);

    for (const who of ['kid', 'tutor', 'admin', 'other', 'otherTutor'] as const) {
      const { memberId, families, needHelp: strip } = await read(await phoneOf(who));
      expect(memberId, who).toBe(world[who].id);
      expect(families.map(({ id, own }) => [id === world[who].family_id, own])).toEqual([
        [true, true],
        [false, false],
      ]);
      expect(families.flatMap(({ members }) => members.map(({ id }) => id)).sort()).toEqual(
        [world.admin, world.kid, world.tutor, world.other, world.otherTutor]
          .map(({ id }) => id)
          .sort(),
      );
      const seen = families.flatMap(({ members }) => members.flatMap((one) => one.carogotchis));
      expect(seen.map(({ id }) => id)).toEqual([ill.id]);
      expect(strip.map(({ carogotchi }) => carogotchi.id)).toEqual(who === 'kid' ? [] : [ill.id]);
    }
  });

  it('E06-REQ-03: takes two queries of the game, that never read one that rests', async () => {
    const { world, phoneOf } = await setUp();
    await seedMany(world.other.id, 30, TEST_NOW, { stage: 'baby' });
    const real = createD1Store(env.DB);
    const seen: { sql: string; params: readonly SqlValue[] }[] = [];
    const store: Store = {
      ...real,
      query: (sql, params = []) => {
        seen.push({ sql, params });
        return real.query(sql, params);
      },
    };
    const phone = await phoneOf('kid');

    await read(sameBrowser(phone, { store }));

    const game = seen.filter(({ sql }) => !/\b(sessions|device_passes)\b/.test(sql));
    expect(game).toHaveLength(2);
    for (const { params } of game) expect(params).toEqual([500]);
    const pets = game.find(({ sql }) => /\bcarogotchis\b/.test(sql));
    const { results } = await env.DB.prepare(`EXPLAIN QUERY PLAN ${pets?.sql}`)
      .bind(500)
      .all<{ detail: string }>();
    const plan = results.map(({ detail }) => detail);
    expect(plan[0]).toMatch(/\bmembers\b/);
    expect(plan[1]).toMatch(/carogotchis_member_home \(member_id=\? AND resting=\?\)/);
  });

  it('cuts the Carogotchis at 500', async () => {
    const { world, phoneOf } = await setUp();
    await seedMany(world.other.id, 501, TEST_NOW, { stage: 'baby' });

    const { families } = await read(await phoneOf('kid'));

    const theirs = families.flatMap(({ members }) => members.flatMap((one) => one.carogotchis));
    expect(theirs).toHaveLength(500);
  });

  it('leaves out one whose owner is not in the roster, retired between the two queries', async () => {
    const { world, phoneOf } = await setUp();
    const ill = await seedBaby(world.other.id, sick);
    const real = createD1Store(env.DB);
    // The roster waits until the Carogotchis have been read and their owner retired.
    const { store: hooked } = hookedStore({ read: () => retiredByAdmin(world, world.other.id) });
    const pets = Promise.withResolvers<void>();
    const store: Store = {
      ...real,
      query: async <Row>(sql: string, params?: readonly SqlValue[]) => {
        if (/\bFROM families\b/.test(sql)) await pets.promise;
        const found = await hooked.query<Row>(sql, params);
        if (/\bcarogotchis\b/.test(sql)) pets.resolve();
        return found;
      },
    };

    const body = await read(sameBrowser(await phoneOf('kid'), { store }));

    expect(JSON.stringify(body)).not.toContain(ill.id);
    expect(JSON.stringify(body)).not.toContain(world.other.id);
  });
});

describe('who needs help', () => {
  it('E06-REQ-04: has the sick ones first and then by name and id, with only their owner', async () => {
    const { world, phoneOf } = await setUp();
    const { kid, tutor, other } = world;
    await seedBaby(kid.id, { ...sick, name: 'Propio' });
    await seedBaby(other.id, { name: 'Contento' });
    await seedCarogotchi(other.id);
    const zeta = await seedBaby(other.id, { ...sick, name: 'Zeta', asleep: 1 });
    const accent = await seedBaby(tutor.id, { ...sick, name: 'Ébano' });
    const f = await seedBaby(other.id, { ...sick, name: 'Fresno' });
    const twins = [];
    for (const { id } of [other, tutor, other, tutor, other, tutor, other, tutor]) {
      twins.push(await seedBaby(id, { ...sad, name: 'Musgo' }));
    }
    twins.sort((one, another) => (one.id < another.id ? -1 : 1));
    const first = await seedBaby(other.id, { ...sad, name: 'Abeto' });
    const owners = new Map([tutor, other].map((member) => [String(member.id), member]));

    const body = await read(await phoneOf('kid'));

    expect(body.needHelp).toStrictEqual(
      [accent, f, zeta, first, ...twins].map((pet) => {
        const owner = owners.get(pet.member_id) as typeof tutor;
        return {
          carogotchi: miniOf(pet),
          owner: { ...personOf(owner), familyId: owner.family_id },
        };
      }),
    );
  });

  it('E06-REQ-04: is cut at 20 once it is ordered', async () => {
    const { world, phoneOf } = await setUp();
    // The last to arrive is the only sick one, and its name is the last.
    await seedMany(world.other.id, 20, TEST_NOW - 60_000, { stage: 'baby', ...sad, name: 'Abeto' });
    const last = await seedBaby(world.other.id, { ...sick, name: 'Zeta' });

    const { needHelp: strip } = await read(await phoneOf('kid'));

    expect(strip).toHaveLength(20);
    expect(strip[0]?.carogotchi.id).toBe(last.id);
  });

  it('E06-REQ-05: tells what time has done and nobody has saved, without saving it', async () => {
    const { world, phoneOf } = await setUp();
    const pet = await seedBaby(world.other.id, { name: 'Musgo' });
    const phone = await phoneOf('kid');
    const before = await snapshot();
    const seenAfter = async (minutes: number) => {
      const clock = new TestClock();
      clock.advance(minutes * MINUTE);
      return (await read(sameBrowser(phone, { clock }))).needHelp.map((one) => one.carogotchi);
    };

    expect(await seenAfter(1919)).toEqual([]);
    expect(await seenAfter(1920)).toEqual([miniOf(pet, { wellbeing: 'sad' })]);
    expect(await seenAfter(3360)).toEqual([miniOf(pet, { wellbeing: 'sick' })]);
    expect(await snapshot()).toEqual(before);
  });

  it('is given alone, the same, to the Muro', async () => {
    const { world, phoneOf } = await setUp();
    await seedBaby(world.other.id, sick);
    const reader = { memberId: world.kid.id, familyId: world.familyA.id };

    const alone = await needHelp({ store: createD1Store(env.DB), now: TEST_NOW }, reader);

    expect(alone).toHaveLength(1);
    expect(alone).toEqual((await read(await phoneOf('kid'))).needHelp);
  });
});

it('the roster has nobody who is retired, also when asked for them', async () => {
  const { world } = await setUp();
  const store = createD1Store(env.DB);

  expect(await readRosterMember(store, world.retired.id)).toBeNull();
  expect(await readRosterMember(store, world.other.id)).toStrictEqual({
    ...personOf(world.other),
    family: { id: world.familyB.id, name: world.familyB.name },
  });
});

it('the roster has its order without looking at whose session it is', async () => {
  const { world } = await setUp();
  const roster = await listRoster(createD1Store(env.DB));
  expect(roster.map(({ nameKey }) => nameKey)).toEqual(
    [world.familyA.name_key, world.familyB.name_key].sort(),
  );
});
