import { env } from 'cloudflare:workers';
import { transitionId } from '@caromagotchi/rules/care';
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser } from '../../../test/support/browser';
import {
  EMPTY,
  FULL,
  facts,
  SPECIES,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedInOrder,
  seedResting,
  takeCare,
} from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { seedRoles, signInAs } from '../../../test/support/families';
import { snapshot } from '../../../test/support/inspect';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { SqlValue, Store } from '../../store/store';
import {
  hasDiscovered,
  listCarogotchisForMetrics,
  listCarogotchisOf,
  listDiscoveries,
  listFamilyDiscoveries,
  listForAnyone,
  readCarogotchi,
} from './queries';

beforeEach(resetDatabase);

const MINUTE = 60_000;
const DAYS_ALONE = TEST_NOW + 3 * 24 * 60 * MINUTE;
const store = createD1Store(env.DB);

describe('the reads for other modules', () => {
  it('give it as it is then, with what nobody has saved, and write nothing', async () => {
    const { other } = await seedRoles();
    const { id } = await seedBaby(other.id, { version: 4 });
    const before = await snapshot();

    const reading = await readCarogotchi(store, id, DAYS_ALONE);

    expect(reading).toMatchObject({
      carogotchi: { id, ownerId: other.id, version: 4, stats: EMPTY, wellbeing: 'sick' },
      pendingTransitions: [
        {
          type: 'carogotchi.became_sad',
          occurredAt: TEST_NOW + 1920 * MINUTE,
          stats: ['food', 'happiness'],
        },
        { type: 'carogotchi.became_sick', occurredAt: TEST_NOW + 3360 * MINUTE },
      ],
    });
    expect(reading?.carogotchi).not.toHaveProperty('actions');
    expect(await listCarogotchisOf(store, other.id, DAYS_ALONE)).toEqual([reading]);
    expect(await snapshot()).toEqual(before);
  });

  it('list those of that Member only, from the oldest to the newest', async () => {
    const { other, kid } = await seedRoles();
    // Enough of them for the order of their random ids not to be this one by chance.
    const expected: string[] = [];
    for (let age = 0; age < 8; age += 1) {
      const { id } = await seedCarogotchi(other.id, { created_at: TEST_NOW - age });
      expected.unshift(id);
    }
    await seedBaby(kid.id);

    const found = await listCarogotchisOf(store, other.id, DAYS_ALONE);

    expect(found.map(({ carogotchi }) => carogotchi.id)).toEqual(expected);
    expect(found.flatMap(({ pendingTransitions }) => pendingTransitions)).toEqual([]);
  });

  it('find nothing of a retired Member nor of an id that is not one', async () => {
    const { retired } = await seedRoles();
    const { id } = await seedBaby(retired.id);

    expect(await listCarogotchisOf(store, retired.id, TEST_NOW)).toEqual([]);
    for (const unknown of [id, crypto.randomUUID(), 'not-an-id', '']) {
      expect(await readCarogotchi(store, unknown, TEST_NOW)).toBeNull();
    }
  });

  it('say nothing of one that rests, except to its owner', async () => {
    const { other, admin } = await seedRoles();
    const [resting, home] = await seedInOrder(other.id, [
      (id, seed) => seedResting(id, TEST_NOW, seed),
      seedAdult,
    ]);
    const idsFor = async (askerId: string) =>
      (await listForAnyone(store, other.id, askerId, DAYS_ALONE)).carogotchis.map(({ id }) => id);

    expect(await readCarogotchi(store, String(resting?.id), DAYS_ALONE)).toBeNull();
    expect(
      (await listCarogotchisOf(store, other.id, DAYS_ALONE)).map(({ carogotchi }) => carogotchi.id),
    ).toEqual([home?.id]);
    expect(await idsFor(admin.id)).toEqual([home?.id]);
    expect(await idsFor(other.id)).toEqual([home?.id, resting?.id]);
    const { carogotchis } = await listForAnyone(store, other.id, other.id, DAYS_ALONE);
    expect(carogotchis[1]).toMatchObject({ resting: true, stats: FULL, wellbeing: 'well' });
    for (const one of carogotchis) expect(one).not.toHaveProperty('actions');
  });

  it('give other modules 50 at most, and the answer of the route more', async () => {
    const { other, kid } = await seedRoles();
    for (let number = 0; number < 51; number += 1) await seedCarogotchi(other.id);
    expect(await listCarogotchisOf(store, other.id, TEST_NOW)).toHaveLength(50);
    const { carogotchis } = await listForAnyone(store, other.id, kid.id, TEST_NOW);
    expect(carogotchis).toHaveLength(51);
  });

  it('E05-REQ-05: give `metrics` no change of wellbeing after it went to rest', async () => {
    const { other } = await seedRoles();
    await seedResting(other.id);
    const found = await listCarogotchisForMetrics(store, [other.id], DAYS_ALONE);
    expect(found).toMatchObject([{ pendingTransitions: [] }]);
  });

  it('stop giving a transition once a command has saved it, with the same id', async () => {
    const world = await seedRoles();
    const { id } = await seedBaby(world.other.id);
    const phone = newBrowser();
    await signInAs(phone, world.other, world.codeB.id);
    phone.app.clock.advance(DAYS_ALONE - TEST_NOW);
    const pending = (await readCarogotchi(store, id, DAYS_ALONE))?.pendingTransitions ?? [];

    expect((await takeCare(phone, id, 'heal')).status).toBe(200);

    expect((await readCarogotchi(store, id, DAYS_ALONE))?.pendingTransitions).toEqual([]);
    const stored = (await facts()).map((fact) => (fact as { id?: unknown }).id);
    expect(stored).toEqual(expect.arrayContaining(pending.map((one) => transitionId(id, one))));
    expect(pending).toHaveLength(2);
  });

  it('E02-REQ-129: give `metrics` every one, retired owners too, without its name', async () => {
    const { other, retired, kid } = await seedRoles();
    const baby = await seedBaby(retired.id);
    const egg = await seedCarogotchi(other.id);
    await seedBaby(kid.id);
    const before = await snapshot();
    const until = TEST_NOW + 3360 * MINUTE;

    const found = await listCarogotchisForMetrics(store, [other.id, retired.id], until);

    expect(found).toHaveLength(2);
    expect(found).toContainEqual({
      id: egg.id,
      ownerId: other.id,
      hatchedAt: null,
      restedAt: null,
      pendingTransitions: [],
    });
    expect(found).toContainEqual({
      id: baby.id,
      ownerId: retired.id,
      hatchedAt: TEST_NOW,
      restedAt: null,
      pendingTransitions: [
        expect.objectContaining({ type: 'carogotchi.became_sad' }),
        { type: 'carogotchi.became_sick', occurredAt: until },
      ],
    });
    expect(await listCarogotchisForMetrics(store, [], until)).toEqual([]);
    expect(await snapshot()).toEqual(before);
  });
});

it('E05-REQ-57: what is discovered is looked up by its owner, with an index', async () => {
  const { other } = await seedRoles();
  await seedBaby(other.id);
  const asked: { sql: string; params: readonly SqlValue[] }[] = [];
  const watched: Store = {
    ...store,
    query: async <Row>(sql: string, params: readonly SqlValue[] = []) => {
      asked.push({ sql, params });
      return store.query<Row>(sql, params);
    },
  };
  await listDiscoveries(watched, other.id);
  await listFamilyDiscoveries(watched, other.family_id);
  await hasDiscovered(watched, other.id, SPECIES.id, 'none');

  expect(asked).toHaveLength(3);
  for (const { sql, params } of asked) {
    const { results } = await env.DB.prepare(`EXPLAIN QUERY PLAN ${sql}`)
      .bind(...params)
      .all<{ detail: string }>();
    const plan = results.map(({ detail }) => detail).join('\n');
    expect(plan).toMatch(/SEARCH carogotchis USING INDEX carogotchis_member\w* \(member_id=\?/);
    expect(plan).not.toMatch(/^SCAN/m);
  }
});
