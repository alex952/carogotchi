/**
 * The reads that `care` exports to other modules: `listCarogotchisOf` and `readCarogotchi`. No route
 * returns them in E02.
 */
import { careResponseSchema, carogotchiViewSchema } from '@caromagotchi/contracts/carogotchi';
import { beforeEach, describe, expect, it } from 'vitest';
import { listed } from '../support/adoption';
import { idsOf, kidWithBaby, MINUTE, NEGLECT } from '../support/care';
import { facts, seedBaby, seedCarogotchi } from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { testEnv } from '../support/env';
import { snapshot, update } from '../support/inspect';
import { createD1Store, listCarogotchisOf, readCarogotchi } from '../support/seams';
import { AN_UNKNOWN_ID, seedWorld } from '../support/world';

beforeEach(resetDatabase);

const store = () => createD1Store(testEnv.DB);
const NOW = TEST_NOW + 3360 * MINUTE;
const PENDING = [NEGLECT.sad(TEST_NOW), NEGLECT.sick(TEST_NOW)];

/** Both reads of one and the same Carogotchi, which must agree. */
async function read(memberId: string, id: string, now: number) {
  const one = await readCarogotchi(store(), id, now);
  const list = await listCarogotchisOf(store(), memberId, now);
  expect(list.find(({ carogotchi }) => carogotchi.id === id)).toEqual(one ?? undefined);
  return one;
}

it('E02-REQ-75: gives the Carogotchi as it is now with what no command has saved', async () => {
  const world = await seedWorld();
  const pet = await seedBaby(world.kid.id);

  const found = await read(world.kid.id, pet.id, NOW);

  expect(found?.pendingTransitions).toEqual(PENDING);
  expect(carogotchiViewSchema.parse(found?.carogotchi)).toMatchObject({
    id: pet.id,
    ownerId: world.kid.id,
    stage: 'baby',
    wellbeing: 'sick',
    asleep: false,
    stats: { food: 0, hygiene: 480, happiness: 0, energy: 480 },
    meters: { food: 0, hygiene: 1, happiness: 0, energy: 1 },
    egg: null,
    version: 1,
  });
});

it('E02-REQ-75: has no `actions`, also for the owner', async () => {
  const world = await seedWorld();
  const pet = await seedBaby(world.kid.id);

  const found = await read(world.kid.id, pet.id, TEST_NOW);

  expect(found?.carogotchi).toBeDefined();
  expect(found?.carogotchi).not.toHaveProperty('actions');
});

it('E02-REQ-75: writes nothing, and the same instant gives the same', async () => {
  const world = await seedWorld();
  const pet = await seedBaby(world.kid.id);
  const before = await snapshot();

  const first = await read(world.kid.id, pet.id, NOW);
  const again = await read(world.kid.id, pet.id, NOW);

  expect(again).toEqual(first);
  expect(await snapshot()).toEqual(before);
});

it('E02-REQ-75: the owner reads the same figures through the route', async () => {
  const { phone, kid, pet } = await kidWithBaby();
  phone.app.clock.advance(3360 * MINUTE);

  const found = await read(kid.id, pet.id, NOW);
  const [mine] = (await listed(phone)).carogotchis;

  const { actions: _ownerOnly, ...view } = mine ?? {};
  expect(found?.carogotchi).toEqual(view);
});

it('E02-REQ-75: an egg has nothing pending', async () => {
  const world = await seedWorld();
  const egg = await seedCarogotchi(world.kid.id);

  const found = await read(world.kid.id, egg.id, NOW);

  expect(found?.pendingTransitions).toEqual([]);
  expect(found?.carogotchi).toMatchObject({ stage: 'egg', name: null, wellbeing: 'well' });
});

it('E02-REQ-75: joined by transitionId with the stored facts, nothing is repeated', async () => {
  const { accept, phone, kid, pet } = await kidWithBaby();
  phone.app.clock.advance(3360 * MINUTE);
  const before = await read(kid.id, pet.id, NOW);
  expect(before?.pendingTransitions).toHaveLength(2);

  const answer = careResponseSchema.parse(await accept('feed'));

  const after = await read(kid.id, pet.id, NOW);
  expect(after?.pendingTransitions).toEqual([]);
  const stored = (await facts()).map((fact) => (fact as unknown as { id: string }).id);
  const pending = idsOf(pet.id, before?.pendingTransitions ?? []);
  expect(stored).toEqual(expect.arrayContaining(pending));
  expect(idsOf(pet.id, answer.transitions)).toEqual(pending);
  expect(new Set([...stored, ...pending]).size).toBe(stored.length);
});

it('E02-REQ-75: after a command, only what has happened since is pending', async () => {
  const { accept, phone, kid, pet } = await kidWithBaby();
  phone.app.clock.advance(1920 * MINUTE);
  await accept('clean');

  const found = await read(kid.id, pet.id, NOW);

  expect(found?.pendingTransitions).toEqual([NEGLECT.sick(TEST_NOW)]);
});

describe('who is seen (AD-46)', () => {
  it('E02-REQ-75: the list goes from the oldest to the newest', async () => {
    const world = await seedWorld();
    const newer = await seedBaby(world.kid.id, { created_at: TEST_NOW + 2 });
    const older = await seedBaby(world.kid.id, { created_at: TEST_NOW + 1 });
    await seedBaby(world.other.id);

    const list = await listCarogotchisOf(store(), world.kid.id, TEST_NOW);

    expect(list.map(({ carogotchi }) => carogotchi.id)).toEqual([older.id, newer.id]);
  });

  it('E02-REQ-75: 50 at most, the oldest ones', async () => {
    const world = await seedWorld();
    const ids: string[] = [];
    for (let age = 0; age < 51; age += 1) {
      ids.push((await seedBaby(world.kid.id, { created_at: TEST_NOW + age })).id);
    }

    const list = await listCarogotchisOf(store(), world.kid.id, TEST_NOW);

    expect(list.map(({ carogotchi }) => carogotchi.id)).toEqual(ids.slice(0, 50));
  });

  it('E02-REQ-75: the Carogotchis of a retired Member do not exist', async () => {
    const world = await seedWorld();
    const pet = await seedBaby(world.kid.id);
    await update('members', world.kid.id, { status: 'retired', pin_salt: null, pin_hmac: null });

    expect(await readCarogotchi(store(), pet.id, TEST_NOW)).toBeNull();
    expect(await listCarogotchisOf(store(), world.kid.id, TEST_NOW)).toEqual([]);
  });

  it.each([AN_UNKNOWN_ID, 'not-an-id', ''])(
    'E02-REQ-75: the id «%s» gives an empty list and null',
    async (id) => {
      const world = await seedWorld();
      await seedBaby(world.kid.id);

      expect(await readCarogotchi(store(), id, TEST_NOW)).toBeNull();
      expect(await listCarogotchisOf(store(), id, TEST_NOW)).toEqual([]);
    },
  );
});
