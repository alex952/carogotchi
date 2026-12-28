/** A refused reactivation leaves the Carogotchis as they were, and no name leaves the tables. */

import { temporaryPinResponseSchema } from '@caromagotchi/contracts/clan';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stored } from '../support/adoption';
import { facts, seedBaby } from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { fillFamily } from '../support/families';
import { rows } from '../support/inspect';
import { reactivateMember, retireMember } from '../support/retirement';
import { LOG_KEYS } from '../support/seams';
import { seedMember } from '../support/seed';
import { expectOk } from '../support/world';
import { AWAY, MINUTE, setUp } from './setup';

beforeEach(resetDatabase);
afterEach(() => vi.restoreAllMocks());

/** Retired by the route, or before this story, with what was never saved. */
const HOW = ['by the route', 'before this story'] as const;

async function away(how: (typeof HOW)[number]) {
  const context = await setUp();
  const { world, clock, retire } = context;
  const member =
    how === 'by the route'
      ? world.kid
      : await seedMember(world.familyA.id, { name: 'Vera', retired: true });
  const pet = await seedBaby(member.id, { last_updated_at: TEST_NOW - 3400 * MINUTE });
  if (how === 'by the route') await retire();
  clock.advance(AWAY);
  const saved = await stored(pet.id);
  const unchanged = { saved, facts: await facts() };
  return { ...context, member, pet, unchanged };
}

describe.each(HOW)('a refused reactivation, retired %s', (how) => {
  it('E02-REQ-114, E02-REQ-118: `family_full` leaves the Carogotchis as they were', async () => {
    const { world, phoneOf, member, pet, unchanged } = await away(how);
    await fillFamily(world.familyA.id);

    const response = await reactivateMember(await phoneOf('admin'), member.id);

    await expectEnvelope(response, 409, 'family_full');
    expect({ saved: await stored(pet.id), facts: await facts() }).toEqual(unchanged);
  });

  it('E02-REQ-114, E02-REQ-118: `name_taken` too, and another name brings them back', async () => {
    const { world, phoneOf, member, pet, unchanged } = await away(how);
    await seedMember(world.familyA.id, { name: member.display_name });
    const admin = await phoneOf('admin');

    await expectEnvelope(await reactivateMember(admin, member.id), 409, 'name_taken');

    expect({ saved: await stored(pet.id), facts: await facts() }).toEqual(unchanged);
    const again = await reactivateMember(admin, member.id, { displayName: 'Lalo' });
    await expectOk(again, temporaryPinResponseSchema);
    expect(await stored(pet.id)).toMatchObject({ version: Number(unchanged.saved.version) + 1 });
  });
});

it('E02-REQ-113: `state_changed` for an active Member leaves their Carogotchis', async () => {
  const { world, clock, phoneOf } = await setUp();
  const pet = await seedBaby(world.kid.id);
  clock.advance(5 * MINUTE);

  const response = await reactivateMember(await phoneOf('admin'), world.kid.id);

  await expectEnvelope(response, 409, 'state_changed');
  expect(await stored(pet.id)).toEqual(pet);
});

it('E02-REQ-112: no name in the facts, the security record or the log', async () => {
  const { world, clock, phoneOf } = await setUp();
  const from = TEST_NOW - 3400 * MINUTE;
  const pet = await seedBaby(world.kid.id, { name: 'Zarzamora', last_updated_at: from });
  const admin = await phoneOf('admin');
  const logs = captureConsole();

  expect((await retireMember(admin, world.kid.id)).status).toBe(200);
  await reactivateMember(admin, world.other.id);
  clock.advance(MINUTE);
  await expectOk(await reactivateMember(admin, world.kid.id), temporaryPinResponseSchema);

  const names = ['Zarzamora', world.kid.display_name];
  const kept = JSON.stringify([await facts(), await rows('security_events')]);
  for (const name of names) expect(kept).not.toContain(name);
  expect(await facts()).toHaveLength(2);
  const records = logs.lines.flat() as Record<string, unknown>[];
  expect(records.length).toBeGreaterThanOrEqual(3);
  const allowed: string[] = Object.values(LOG_KEYS);
  for (const record of records) {
    expect(Object.keys(record).filter((key) => !allowed.includes(key))).toEqual([]);
  }
  for (const secret of [...names, pet.id]) expect(logs.text()).not.toContain(secret);
});
