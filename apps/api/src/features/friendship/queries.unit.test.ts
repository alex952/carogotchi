import { env } from 'cloudflare:workers';
import { carogotchiPageSchema } from '@caromagotchi/contracts/clan-view';
import { beforeEach, expect, it } from 'vitest';
import { setUp } from '../../../test/care-retirement/setup';
import { sameBrowser } from '../../../test/support/admin';
import type { Browser } from '../../../test/support/browser';
import {
  EMPTY,
  seedAdult,
  seedBaby,
  seedCarogotchi,
  seedResting,
} from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { seedFriendship } from '../../../test/support/friendship';
import { snapshot, update } from '../../../test/support/inspect';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Store } from '../../store/store';

// What a visit tells of friendships. The acceptance tests are in `test/friendship`.

beforeEach(resetDatabase);

/** The page, and the queries to `friendships` that it took. */
async function look(phone: Browser, id: string) {
  const real = createD1Store(env.DB);
  const asked: string[] = [];
  const store: Store = {
    ...real,
    query: (sql, params) => {
      if (sql.includes('friendships')) asked.push(sql);
      return real.query(sql, params);
    },
  };
  const response = await sameBrowser(phone, { store }).get(`/api/carogotchis/${id}`, {
    'x-refresh': 'auto',
  });
  expect(response.status, await response.clone().text()).toBe(200);
  const { friendships, crossFamily } = carogotchiPageSchema.parse(await response.json());
  return { friendships, crossFamily, queries: asked.length };
}

it('E07-REQ-24: one for each at home that is not an egg, in their order, with one query', async () => {
  const { world, phoneOf } = await setUp();
  const { kid, tutor, other } = world;
  const visited = await seedAdult(other.id);
  const at = (minutes: number) => ({ created_at: TEST_NOW + minutes });
  const last = await seedBaby(kid.id, { ...EMPTY, wellbeing: 'sick', ...at(3) });
  const first = await seedBaby(kid.id, { asleep: 1, ...at(1) });
  const middle = await seedAdult(kid.id, at(2));
  await seedCarogotchi(kid.id, at(0));
  await seedBaby(kid.id, { species_id: 'desconocida', ...at(4) });
  const resting = await seedResting(kid.id);
  await seedFriendship(visited, first, 21);
  await seedFriendship(last, visited, 7, { level: 5 });
  await seedFriendship(resting, visited, 50);
  // Of somebody else, of whom nobody is told.
  await seedFriendship(await seedBaby(tutor.id), visited, 12);
  const phone = await phoneOf('kid');
  const before = await snapshot();

  const told = await look(phone, visited.id);

  expect(told).toEqual({
    friendships: [
      { myCarogotchiId: first.id, level: 5, points: 21, nextEggAt: 50 },
      { myCarogotchiId: middle.id, level: 0, points: 0, nextEggAt: 20 },
      { myCarogotchiId: last.id, level: 1, points: 7, nextEggAt: 20 },
    ],
    crossFamily: true,
    queries: 1,
  });
  expect(await snapshot()).toEqual(before);

  await update('carogotchis', resting.id, { resting: 0, rested_at: null });
  expect((await look(phone, visited.id)).friendships).toContainEqual({
    myCarogotchiId: resting.id,
    level: 5,
    points: 50,
    nextEggAt: 80,
  });
});

it('E07-REQ-24: within a Family there is no next egg, and of one of theirs nothing is told', async () => {
  const { world, phoneOf } = await setUp();
  const own = await seedBaby(world.kid.id);
  const sibling = await seedBaby(world.tutor.id);
  await seedFriendship(own, sibling, 4, { cross_family: 0 });
  const phone = await phoneOf('kid');

  expect(await look(phone, sibling.id)).toEqual({
    friendships: [{ myCarogotchiId: own.id, level: 1, points: 4, nextEggAt: null }],
    crossFamily: false,
    queries: 1,
  });
  expect(await look(phone, own.id)).toEqual({ friendships: [], crossFamily: false, queries: 0 });
});

it('E07-REQ-24: with none that could go some day, friendships are not asked about', async () => {
  const { world, phoneOf } = await setUp();
  await seedCarogotchi(world.kid.id);
  await seedResting(world.kid.id);
  const visited = await seedBaby(world.other.id);

  expect(await look(await phoneOf('kid'), visited.id)).toEqual({
    friendships: [],
    crossFamily: true,
    queries: 0,
  });
});
