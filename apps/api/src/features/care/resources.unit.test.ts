import { env } from 'cloudflare:workers';
import { beforeEach, expect, it } from 'vitest';
import { seedCarogotchi } from '../../../test/support/carogotchis';
import { resetDatabase } from '../../../test/support/database';
import { seedRoles } from '../../../test/support/families';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import { loadVisibleCarogotchi } from './resources';

beforeEach(resetDatabase);

it('finds a Carogotchi with its owner, and nothing if its owner is retired', async () => {
  const { other, retired } = await seedRoles();
  const store = createD1Store(env.DB);
  const { id } = await seedCarogotchi(other.id, { version: 7 });
  const hidden = await seedCarogotchi(retired.id);

  expect(await loadVisibleCarogotchi(store, id)).toEqual({
    carogotchiId: id,
    memberId: other.id,
    familyId: other.family_id,
    resting: false,
    version: 7,
  });
  for (const unknown of [hidden.id, crypto.randomUUID(), 'not-an-id', '']) {
    expect(await loadVisibleCarogotchi(store, unknown)).toEqual({});
  }
});
