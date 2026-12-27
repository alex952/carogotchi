/** No route of story 1.2 is left without logic: each one has its acceptance tests. */
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser } from '../support/browser';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { exampleBody } from '../support/examples';
import { seedRoles, signInAs } from '../support/families';
import { registeredRoutes } from '../support/seams';

beforeEach(resetDatabase);

describe('the routes without logic', () => {
  it('E01-REQ-93: are none', async () => {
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

    expect(unimplemented).toEqual([]);
  });
});
