import { env } from 'cloudflare:workers';
import { beforeEach, expect, it } from 'vitest';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { historyOf, passesOf } from '../../../test/support/families';
import { rowById } from '../../../test/support/inspect';
import { seedEntry } from '../../../test/support/pin-session';
import { seedDevicePass } from '../../../test/support/seed';
import { seedWorld } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Statement } from '../../store/store';
import { hashToken } from './crypto';
import { annulFamilyPasses, inheritPassHistory, releasePass } from './device-pass';

beforeEach(resetDatabase);

const LATER = TEST_NOW + 5000;
const commit = (statement: Statement) =>
  createD1Store(env.DB).commitBatch({ guards: [], statements: [statement] });

it('releases an active pass and leaves one that already ended as it is', async () => {
  const { familyA, codeA } = await seedWorld();
  const active = await seedDevicePass(familyA.id, codeA.id);
  const annulled = await seedDevicePass(familyA.id, codeA.id, 'annulled');

  for (const { token } of [active, annulled])
    await commit(releasePass(await hashToken(token), LATER));

  expect(await rowById('device_passes', active.id)).toMatchObject({
    status: 'released',
    ended_at: LATER,
    version: 2,
  });
  expect(await rowById('device_passes', annulled.id)).toMatchObject({
    status: 'annulled',
    ended_at: TEST_NOW,
    version: 1,
  });
});

it('annuls every pass of one Family and keeps when the released ones ended', async () => {
  const { familyA, familyB, codeA, codeB } = await seedWorld();
  const active = await seedDevicePass(familyA.id, codeA.id);
  const released = await seedDevicePass(familyA.id, codeA.id, 'released');
  await seedDevicePass(familyB.id, codeB.id);

  await commit(annulFamilyPasses(familyA.id, LATER));

  const ends = (await passesOf(familyA.id)).map((row) => [row.id, row.status, row.ended_at]);
  expect(ends).toHaveLength(2);
  expect(ends).toContainEqual([active.id, 'annulled', LATER]);
  expect(ends).toContainEqual([released.id, 'annulled', TEST_NOW]);
  expect(await passesOf(familyB.id)).toMatchObject([{ status: 'active', version: 1 }]);
});

it.each(['active', 'released', 'annulled'] as const)(
  'gives a new pass the history of a previous one that is %s',
  async (status) => {
    const { familyA, codeA, admin, kid } = await seedWorld();
    const previous = await seedDevicePass(familyA.id, codeA.id, status);
    const unrelated = await seedDevicePass(familyA.id, codeA.id);
    await seedEntry(previous.id, admin.id, TEST_NOW - 2000);
    await seedEntry(previous.id, kid.id, TEST_NOW - 1000);
    await seedEntry(unrelated.id, kid.id, TEST_NOW);
    const next = await seedDevicePass(familyA.id, codeA.id);

    await commit(inheritPassHistory(await hashToken(previous.token), next.id));

    const inherited = (await historyOf(next.id)).map((row) => [row.member_id, row.last_entered_at]);
    expect(inherited).toHaveLength(2);
    expect(inherited).toContainEqual([admin.id, TEST_NOW - 2000]);
    expect(inherited).toContainEqual([kid.id, TEST_NOW - 1000]);
    expect(await historyOf(previous.id)).toHaveLength(2);
  },
);
