/**
 * Which routes of story 1.2 still have no logic: those of slice B, administration. Its test track
 * empties this list as it writes their tests.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser } from '../support/browser';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { exampleBody } from '../support/examples';
import { seedRoles, signInAs } from '../support/families';
import { registeredRoutes } from '../support/seams';

beforeEach(resetDatabase);

const SLICE_B = [
  'POST /api/clan/rename',
  'GET /api/admin/families',
  'POST /api/families',
  'POST /api/families/:id/code/issue',
  'POST /api/families/:id/code/annul',
  'POST /api/families/:id/sessions/close',
  'GET /api/families/:id/members',
  'POST /api/members/:id/role',
];

describe('the routes without logic', () => {
  it('E01-REQ-93: are exactly those of slice B', async () => {
    captureConsole();
    const unimplemented: string[] = [];

    for (const { method, path, caller } of registeredRoutes()) {
      if (caller === 'operator') continue;
      await resetDatabase();
      // The clan admin with a recent PIN is allowed to call every one of them.
      const world = await seedRoles();
      const phone = newBrowser();
      await signInAs(phone, world.admin, world.codeA.id);
      const id = path.startsWith('/api/members') ? world.kid.id : world.familyB.id;
      const url = path.replace(':id', id);
      const response =
        method === 'GET' ? await phone.get(url) : await phone.post(url, exampleBody(path));
      if (response.status === 500) unimplemented.push(`${method} ${path}`);
    }

    expect(unimplemented.sort()).toEqual([...SLICE_B].sort());
  });
});
