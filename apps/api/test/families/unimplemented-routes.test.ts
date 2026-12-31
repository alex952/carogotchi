/**
 * No route is left without logic, except those of a story that is being built: whoever gives one its
 * logic takes it out of `PENDING`.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser } from '../support/browser';
import { seedCarogotchi, seedPendingEgg } from '../support/carogotchis';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { exampleBody, exampleQuery } from '../support/examples';
import { seedRoles, signInAs } from '../support/families';
import { PENDING } from '../support/pending';
import { registeredRoutes } from '../support/seams';

beforeEach(resetDatabase);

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

/** Whoever is told one of these has not reached the logic of the route: it may have none. */
const TURNED_AWAY = [401, 403, 404, 422];

describe('the routes without logic', () => {
  it('E01-REQ-93: are the pending ones and no other', async () => {
    captureConsole();
    const unimplemented = new Set<string>();
    const unreached: string[] = [];

    for (const { method, path, caller } of registeredRoutes()) {
      if (caller === 'operator') continue;
      await resetDatabase();
      // The clan admin with a recent PIN is allowed to call every one of them.
      const world = await seedRoles();
      const phone = newBrowser();
      await signInAs(phone, world.admin, world.codeA.id);
      const example = exampleBody(path);
      const targets = await targetsOf(path, world);
      const body = {
        ...example,
        // A command that says who the screen shows has to say who calls, and a date, one of theirs.
        ...('memberId' in example && { memberId: world.admin.id }),
        ...('withCarogotchiId' in example && { withCarogotchiId: targets[0] }),
      };
      const statuses: number[] = [];
      for (const id of targets) {
        const url = path.replace(':id', id) + exampleQuery(path);
        const response = method === 'GET' ? await phone.get(url) : await phone.post(url, body);
        if (response.status === 500) unimplemented.add(`${method} ${path}`);
        statuses.push(response.status);
      }
      if (caller === 'session' && statuses.every((status) => TURNED_AWAY.includes(status))) {
        unreached.push(`${method} ${path}: ${statuses.join(', ')}`);
      }
    }

    expect([...unimplemented].sort()).toEqual([...PENDING].sort());
    // A new route without its body in `exampleBody`, or without its target here, would look finished.
    expect(unreached).toEqual([]);
  });
});
