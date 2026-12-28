/** The Carogotchis of a Member, as anybody of the Clan may read them (story 2.4). */
import { memberCarogotchisSchema } from '@caromagotchi/contracts/carogotchi';
import { beforeEach, describe, expect, it } from 'vitest';
import { listed } from '../support/adoption';
import { newBrowser } from '../support/browser';
import { MINUTE } from '../support/care';
import { listPetsOf, seedBaby, seedCarogotchi, seedGrownBaby } from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { seedRoles, signInAs } from '../support/families';
import { snapshotExceptRenewal } from '../support/inspect';
import { seedMember } from '../support/seed';
import { AN_UNKNOWN_ID, expectOk } from '../support/world';
import { phoneFor, type Roles } from './setup';

let world: Roles;

beforeEach(async () => {
  await resetDatabase();
  world = await seedRoles();
});

const read = async (response: Response) => expectOk(response, memberCarogotchisSchema);

describe('the list of a Member', () => {
  it.each([
    ['kid', 'kid'],
    ['kid', 'other'],
    ['kid', 'admin'],
    ['otherTutor', 'kid'],
    ['admin', 'other'],
  ] as const)('E02-REQ-104: %s reads that of %s, without `actions`', async (who, owner) => {
    const { phone } = await phoneFor(world, who, 'stale');
    const baby = await seedBaby(world[owner].id);

    const body = await read(await listPetsOf(phone, world[owner].id));

    expect(body.serverNow).toBe(TEST_NOW);
    expect(body.carogotchis).toHaveLength(1);
    expect(body.carogotchis[0]).toMatchObject({
      id: baby.id,
      ownerId: world[owner].id,
      name: 'Brote',
    });
    expect(body.carogotchis[0]).not.toHaveProperty('actions');
  });

  it('E02-REQ-104: each is as it is at `serverNow`, and reading writes nothing', async () => {
    const { phone } = await phoneFor(world, 'other');
    await seedGrownBaby(world.kid.id);
    phone.app.clock.advance(3360 * MINUTE);
    // The first request after a while renews `last_used_at` of the session and of the pass.
    await listed(phone);
    const before = await snapshotExceptRenewal();

    const body = await read(await listPetsOf(phone, world.kid.id));

    expect(body.serverNow).toBe(TEST_NOW + 3360 * MINUTE);
    expect(body.carogotchis[0]).toMatchObject({
      wellbeing: 'sick',
      evolveReady: true,
      stats: { food: 0, hygiene: 480, happiness: 0, energy: 480 },
    });
    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E02-REQ-104: from the oldest to the newest, eggs included', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const newest = await seedCarogotchi(world.other.id, { created_at: TEST_NOW - 1 });
    const oldest = await seedBaby(world.other.id, { created_at: TEST_NOW - 3 });
    const middle = await seedCarogotchi(world.other.id, {
      stage: 'adult',
      created_at: TEST_NOW - 2,
    });

    const body = await read(await listPetsOf(phone, world.other.id));

    expect(body.carogotchis.map(({ id }) => id)).toEqual([oldest.id, middle.id, newest.id]);
    expect(body.carogotchis.at(-1)?.name).toBeNull();
  });

  it('E02-REQ-104: 50 at most, the oldest ones', async () => {
    const { phone } = await phoneFor(world, 'kid');
    const ids: string[] = [];
    for (let at = 0; at < 51; at += 1) {
      ids.push((await seedBaby(world.other.id, { created_at: TEST_NOW - 100 + at })).id);
    }

    const body = await read(await listPetsOf(phone, world.other.id));

    expect(body.carogotchis.map(({ id }) => id)).toEqual(ids.slice(0, 50));
  });

  it('E02-REQ-104: an active Member without any gives an empty list', async () => {
    const { phone } = await phoneFor(world, 'kid');
    await seedBaby(world.kid.id);

    expect((await read(await listPetsOf(phone, world.other.id))).carogotchis).toEqual([]);
  });

  it.each(['kid', 'admin'] as const)(
    'E02-REQ-104: for %s a retired, unknown or malformed Member is not_found',
    async (who) => {
      const { phone } = await phoneFor(world, who);
      await seedBaby(world.retired.id);

      for (const id of [world.retired.id, AN_UNKNOWN_ID, 'nope']) {
        await expectEnvelope(await listPetsOf(phone, id), 404, 'not_found');
      }
    },
  );

  it('E02-REQ-104: without a session it is unauthenticated', async () => {
    await expectEnvelope(await listPetsOf(newBrowser(), world.kid.id), 401, 'unauthenticated');
  });

  it('E02-REQ-104: with a temporary PIN it is forbidden', async () => {
    const fresh = await seedMember(world.familyA.id, { name: 'Nuevo', temporaryPin: true });
    const phone = newBrowser();
    await signInAs(phone, fresh, world.codeA.id);

    await expectEnvelope(await listPetsOf(phone, world.kid.id), 403, 'forbidden');
  });
});
