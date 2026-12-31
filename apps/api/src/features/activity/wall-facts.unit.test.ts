import { beforeEach, expect, it } from 'vitest';
import { setUp } from '../../../test/care-retirement/setup';
import { seedBaby } from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { testEnv } from '../../../test/support/env';
import { seedWallFact } from '../../../test/support/wall';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import { listWallFacts, newestFirst } from './wall-facts';

// The rest of these reads is tried through the Muro, in `wall/wall.unit.test.ts`.

beforeEach(resetDatabase);

it('gives a Family no more than `limit`, from both halves together', async () => {
  const { world } = await setUp();
  const { kid, tutor, other } = world;
  const [own, theirs] = [await seedBaby(tutor.id), await seedBaby(other.id)];
  const at = (ago: number) => ({ at: TEST_NOW - ago });
  const made = await seedWallFact('visit.made', {
    actor: kid,
    owner: other,
    pet: theirs,
    ...at(1),
  });
  const had = await seedWallFact('visit.made', { actor: other, owner: tutor, pet: own, ...at(0) });
  const both = await seedWallFact('visit.made', { actor: kid, owner: tutor, pet: own, ...at(2) });
  const read = async (limit: number) => {
    const range = { familyId: world.familyA.id, since: 0, after: null, limit };
    return (await listWallFacts(createD1Store(testEnv.DB), range)).map(({ id }) => id);
  };

  expect(await read(2)).toEqual([had.id, made.id]);
  expect(await read(3)).toEqual([had.id, made.id, both.id]);
});

it('orders by the instant and then by id, by code unit', () => {
  const places = ['a', 'B', '-'].flatMap((id) => [
    { id, occurredAt: 1 },
    { id, occurredAt: 2 },
  ]);
  expect(places.sort(newestFirst).map(({ id, occurredAt }) => `${occurredAt}${id}`)).toEqual([
    '2a',
    '2B',
    '2-',
    '1a',
    '1B',
    '1-',
  ]);
});
