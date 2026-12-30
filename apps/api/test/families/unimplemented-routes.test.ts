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

/** Those of story 6.1. */
const PENDING: string[] = [
  'GET /api/carogotchis/:id',
  'GET /api/clan',
  'POST /api/carogotchis/:id/visit',
];

type World = Awaited<ReturnType<typeof seedRoles>>;

/** What `:id` stands for in each route. Of a Carogotchi, one of the caller and one of somebody else. */
async function targetsOf(path: string, world: World): Promise<readonly string[]> {
  if (path.startsWith('/api/members')) return [world.kid.id];
  if (path.startsWith('/api/eggs')) return [(await seedPendingEgg(world.admin.id)).id];
  if (path.startsWith('/api/carogotchis')) {
    // A route of an owner refuses the second, and one of a visitor, the first: neither would show
    // that it has no logic with the one that it refuses.
    const own = await seedCarogotchi(world.admin.id);
    const ofAnother = await seedCarogotchi(world.kid.id, { stage: 'baby' });
    return [own.id, ofAnother.id];
  }
  return [world.familyB.id];
}

describe('the routes without logic', () => {
  it('E01-REQ-93: are the pending ones and no other', async () => {
    captureConsole();
    const unimplemented = new Set<string>();

    for (const { method, path, caller } of registeredRoutes()) {
      if (caller === 'operator') continue;
      await resetDatabase();
      // The clan admin with a recent PIN is allowed to call every one of them.
      const world = await seedRoles();
      const phone = newBrowser();
      await signInAs(phone, world.admin, world.codeA.id);
      const example = exampleBody(path);
      // A command that says who the screen shows has to say who calls.
      const body = 'memberId' in example ? { ...example, memberId: world.admin.id } : example;
      for (const id of await targetsOf(path, world)) {
        const url = path.replace(':id', id);
        const response = method === 'GET' ? await phone.get(url) : await phone.post(url, body);
        if (response.status === 500) unimplemented.add(`${method} ${path}`);
      }
    }

    expect([...unimplemented].sort()).toEqual(PENDING.sort());
  });
});
