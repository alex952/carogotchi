import { env } from 'cloudflare:workers';
import { beforeEach, expect, it } from 'vitest';
import {
  seedAdoptionGrant,
  seedCarogotchi,
  seedPendingEgg,
} from '../../../test/support/carogotchis';
import { TEST_NOW } from '../../../test/support/clock';
import { resetDatabase } from '../../../test/support/database';
import { seedRoles } from '../../../test/support/families';
import { rows, update } from '../../../test/support/inspect';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import { listPendingEggKeys, listPendingEggs, loadEggGrant } from './grants';

beforeEach(resetDatabase);

it('lists the eggs of the Member that wait, from the oldest to the newest', async () => {
  const { kid, other } = await seedRoles();
  const pet = await seedCarogotchi(kid.id);
  await seedAdoptionGrant(kid.id, pet.id);
  await seedPendingEgg(other.id);
  const late = await seedPendingEgg(kid.id, { reason: 'evolve', created_at: TEST_NOW + 1 });
  const early = await seedPendingEgg(kid.id, { content_id: 'invented' });

  expect(await listPendingEggs(createD1Store(env.DB), kid.id)).toEqual([
    { grantId: early.id, speciesId: 'invented', reason: 'streak' },
    { grantId: late.id, speciesId: late.content_id, reason: 'evolve' },
  ]);
});

it('R336: gives the keys of the eggs of the Member that wait, and no other grant', async () => {
  const { kid, other } = await seedRoles();
  const pet = await seedCarogotchi(kid.id);
  await seedAdoptionGrant(kid.id, pet.id);
  // No item waits today, but the table would take one.
  const item = await seedPendingEgg(kid.id);
  await update('grants', String(item.id), { kind: 'item' });
  await seedPendingEgg(other.id);
  const waiting = [
    await seedPendingEgg(kid.id, { content_id: 'invented', reason: 'friendship' }),
    await seedPendingEgg(kid.id),
  ];

  const found = await listPendingEggKeys(createD1Store(env.DB), kid.id);

  expect(found).toHaveLength(2);
  expect(found).toEqual(
    expect.arrayContaining(
      waiting.map(({ id, grant_key: key, content_id: speciesId }) => ({
        grantId: id,
        key,
        speciesId,
      })),
    ),
  );
});

it('finds the grant of an egg with its Member, also once it is at home, and nothing else', async () => {
  const { kid, retired } = await seedRoles();
  const store = createD1Store(env.DB);
  const pet = await seedCarogotchi(kid.id);
  const waiting = await seedPendingEgg(kid.id);
  const delivered = await seedAdoptionGrant(kid.id, pet.id);
  const hidden = await seedPendingEgg(retired.id);
  const item = (await rows('grants')).find(({ kind }) => kind === 'item');

  for (const { id } of [waiting, delivered]) {
    expect(await loadEggGrant(store, id)).toEqual({ grantId: id, memberId: kid.id, version: 1 });
  }
  for (const id of [hidden.id, String(item?.id), pet.id, crypto.randomUUID(), 'not-an-id', '']) {
    expect(await loadEggGrant(store, id)).toEqual({});
  }
});
