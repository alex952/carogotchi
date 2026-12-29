/**
 * No route is left without logic, except those of a story that is being built: whoever gives one its
 * logic takes it out of `PENDING`.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser } from '../support/browser';
import { seedCarogotchi, seedPendingEgg } from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { exampleBody } from '../support/examples';
import { seedRoles, signInAs } from '../support/families';
import { registeredRoutes } from '../support/seams';

beforeEach(resetDatabase);

const PENDING: string[] = [
  // Story 5.3.
  'GET /api/carodex',
  'GET /api/carodex/family',
];

describe('the routes without logic', () => {
  it('E01-REQ-93: are the pending ones and no other', async () => {
    captureConsole();
    const unimplemented: string[] = [];

    for (const { method, path, caller } of registeredRoutes()) {
      if (caller === 'operator') continue;
      await resetDatabase();
      // The clan admin with a recent PIN is allowed to call every one of them.
      const world = await seedRoles();
      const phone = newBrowser();
      await signInAs(phone, world.admin, world.codeA.id);
      const own = await seedCarogotchi(world.admin.id);
      const egg = await seedPendingEgg(world.admin.id);
      const id = path.startsWith('/api/members')
        ? world.kid.id
        : path.startsWith('/api/carogotchis')
          ? own.id
          : path.startsWith('/api/eggs')
            ? egg.id
            : world.familyB.id;
      const url = path.replace(':id', id);
      const response =
        method === 'GET' ? await phone.get(url) : await phone.post(url, exampleBody(path));
      if (response.status === 500) unimplemented.push(`${method} ${path}`);
    }

    expect(unimplemented.sort()).toEqual(PENDING.sort());
  });
});
