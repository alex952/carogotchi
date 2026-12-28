/** A Carogotchi that cannot be read or advanced never keeps its owner from being retired. */

import { temporaryPinResponseSchema } from '@caromagotchi/contracts/clan';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { everything, stored } from '../support/adoption';
import { facts, seedBaby } from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { retirementsOf } from '../support/families';
import { rowById, rows, update } from '../support/inspect';
import { reactivateMember, retireMember } from '../support/retirement';
import { LOG_KEYS, RetryableStoreError } from '../support/seams';
import { expectOk } from '../support/world';
import { AWAY, MINUTE, overtaken, setUp } from './setup';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

/** Long enough ago for it to have become sad and sick. */
const LONG_AGO = TEST_NOW - 3400 * MINUTE;

/** The kid is on their phone, with two Carogotchis; the first one, of the species that is given. */
async function atRisk(speciesId?: string) {
  const context = await setUp();
  const { world, phoneOf } = context;
  const kid = await phoneOf('kid');
  const baby = await seedBaby(world.kid.id, { name: 'Zarzamora', last_updated_at: LONG_AGO });
  const pet = { ...baby, species_id: speciesId ?? baby.species_id };
  await update('carogotchis', pet.id, { species_id: pet.species_id });
  const fine = await seedBaby(world.kid.id, { last_updated_at: LONG_AGO });
  const admin = await phoneOf('admin');
  return { ...context, kid, pet, fine, admin };
}

async function expectRetired({ world, kid }: Awaited<ReturnType<typeof atRisk>>) {
  expect(await rowById('members', world.kid.id)).toMatchObject({ status: 'retired' });
  expect(await retirementsOf(world.kid.id)).toMatchObject([
    { retired_at: TEST_NOW, reactivated_at: null },
  ]);
  expect((await rows('sessions')).filter((one) => one.member_id === world.kid.id)).toEqual([]);
  await expectEnvelope(await kid.get('/api/carogotchis'), 401, 'unauthenticated');
}

it('E02-REQ-112: a species that the content does not know: retired, and nothing of them saved', async () => {
  const context = await atRisk('forgotten');
  const { world, pet, fine, admin } = context;
  const logs = captureConsole();

  const response = await retireMember(admin, world.kid.id);

  expect(response.status, await response.clone().text()).toBe(200);
  const [record] = logs.lines.flat() as Record<string, unknown>[];
  expect(record).toMatchObject({ [LOG_KEYS.status]: 200, [LOG_KEYS.errorCode]: 'internal' });
  const allowed: string[] = Object.values(LOG_KEYS);
  expect(Object.keys(record ?? {}).filter((key) => !allowed.includes(key))).toEqual([]);
  for (const secret of [pet.id, world.kid.id, world.kid.display_name, 'Zarzamora', 'forgotten']) {
    expect(logs.text()).not.toContain(secret);
  }
  await expectRetired(context);
  expect([await stored(pet.id), await stored(fine.id)]).toEqual([pet, fine]);
  expect(await facts()).toEqual([]);
});

it('E02-REQ-118: reactivating them is `internal` and changes nothing until the content knows it', async () => {
  const { world, clock, phoneOf, pet, fine, admin } = await atRisk('forgotten');
  expect((await retireMember(admin, world.kid.id)).status).toBe(200);
  clock.advance(AWAY);
  const later = await phoneOf('admin');
  const before = await everything();
  const member = await rowById('members', world.kid.id);

  await expectEnvelope(await reactivateMember(later, world.kid.id), 500, 'internal');

  expect(await everything()).toEqual(before);
  expect(await rowById('members', world.kid.id)).toEqual(member);
  expect(await retirementsOf(world.kid.id)).toMatchObject([{ reactivated_at: null }]);

  await update('carogotchis', pet.id, { species_id: fine.species_id });
  await expectOk(await reactivateMember(later, world.kid.id), temporaryPinResponseSchema);
  for (const { id } of [pet, fine]) {
    expect(await stored(id)).toMatchObject({
      wellbeing: 'sick',
      last_updated_at: TEST_NOW + AWAY,
      version: 2,
    });
  }
});

it('E02-REQ-112, E02-REQ-118: a read that fails: retired, and coming back settles them', async () => {
  const context = await atRisk();
  const { world, clock, pet, fine, admin, reactivate } = context;
  const { phone } = overtaken(
    admin,
    async () => {},
    true,
    () => {
      throw new Error('the read failed');
    },
  );

  expect((await retireMember(phone, world.kid.id)).status).toBe(200);

  await expectRetired(context);
  expect([await stored(pet.id), await stored(fine.id)]).toEqual([pet, fine]);
  clock.advance(AWAY);
  await reactivate();
  expect(await stored(pet.id)).toMatchObject({
    wellbeing: 'sick',
    last_updated_at: TEST_NOW + AWAY,
    version: 2,
  });
  // The two changes of each one, before the retirement and saved now.
  const settled = await rows('activity');
  expect(settled).toHaveLength(4);
  for (const { occurred_at, recorded_at } of settled) {
    expect(Number(occurred_at)).toBeLessThanOrEqual(TEST_NOW);
    expect(recorded_at).toBe(TEST_NOW + AWAY);
  }
});

it('E02-REQ-121: a read that can be repeated still is, and saves them', async () => {
  const { world, pet, admin } = await atRisk();
  const logs = captureConsole();
  const { phone, guardedBatches } = overtaken(
    admin,
    async () => {},
    true,
    () => {
      throw new RetryableStoreError('busy');
    },
  );

  expect((await retireMember(phone, world.kid.id)).status).toBe(200);

  expect(guardedBatches()).toBe(1);
  expect(await stored(pet.id)).toMatchObject({ wellbeing: 'sick', version: 2 });
  expect(logs.text()).not.toContain('internal');
});

it('E02-REQ-112: a batch that fails is still `internal`, and nobody is retired', async () => {
  const { world, pet, admin } = await atRisk();
  const { phone } = overtaken(admin, async () => {
    throw new Error('the batch failed');
  });

  await expectEnvelope(await retireMember(phone, world.kid.id), 500, 'internal');

  expect(await rowById('members', world.kid.id)).toMatchObject({ status: 'active' });
  expect(await stored(pet.id)).toEqual(pet);
});
