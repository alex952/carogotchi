import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser } from '../../test/support/browser';
import { resetDatabase } from '../../test/support/database';
import { exampleBody } from '../../test/support/examples';
import { seedRoles, signInAs } from '../../test/support/families';
import { outcome } from '../../test/support/pin-session';
import { AN_UNKNOWN_ID } from '../../test/support/world';

beforeEach(resetDatabase);

const FAMILY_ROUTES = [
  ['POST', '/api/families/:id/code/issue'],
  ['POST', '/api/families/:id/code/annul'],
  ['POST', '/api/families/:id/sessions/close'],
  ['GET', '/api/families/:id/members'],
] as const;

const ROLE = '/api/members/:id/role';

/** The error code that one of the seeded people gets, or `ok`. */
async function as(
  who: 'admin' | 'tutor' | 'kid',
  pin: 'recent' | 'stale' = 'recent',
  world?: Awaited<ReturnType<typeof seedRoles>>,
) {
  const seeded = world ?? (await seedRoles());
  const browser = newBrowser();
  await signInAs(browser, seeded[who], seeded.codeA.id, pin);
  const call = async (method: 'GET' | 'POST', path: string, id: string) => {
    const url = path.replace(':id', id);
    return outcome(
      await (method === 'GET' ? browser.get(url) : browser.post(url, exampleBody(path))),
    );
  };
  return { world: seeded, call };
}

const DENIALS = ['unauthenticated', 'forbidden', 'not_found', 'pin_required'];

describe('the `{id}` of a route reaches the policy', () => {
  it.each(FAMILY_ROUTES)('%s %s finds the Families that exist', async (method, path) => {
    const { world, call } = await as('admin');
    expect(await call(method, path, AN_UNKNOWN_ID)).toBe('not_found');
    expect(await call(method, path, 'not-a-uuid')).toBe('not_found');
    expect(await call(method, path, world.kid.id), 'the id of a Member').toBe('not_found');
    expect(DENIALS).not.toContain(await call(method, path, world.familyB.id));
  });

  it('a family admin lists the Members of their own Family only', async () => {
    const { world, call } = await as('tutor');
    const list = (id: string) => call('GET', '/api/families/:id/members', id);
    expect(DENIALS).not.toContain(await list(world.familyA.id));
    expect(await list(world.familyB.id)).toBe('forbidden');
    expect(await list(AN_UNKNOWN_ID)).toBe('not_found');
  });

  it('the role changes for active Members other than oneself', async () => {
    const { world, call } = await as('admin');
    for (const id of [AN_UNKNOWN_ID, 'not-a-uuid', world.retired.id, world.familyA.id]) {
      expect(await call('POST', ROLE, id)).toBe('not_found');
    }
    expect(await call('POST', ROLE, world.admin.id)).toBe('forbidden');
    expect(DENIALS).not.toContain(await call('POST', ROLE, world.other.id));
  });

  it('a stale PIN is asked for only when the rest allows the action', async () => {
    const { world, call } = await as('admin', 'stale');
    expect(await call('POST', ROLE, world.other.id)).toBe('pin_required');
    expect(await call('POST', ROLE, world.retired.id)).toBe('not_found');
    expect(await call('POST', ROLE, world.admin.id)).toBe('forbidden');

    const kid = await as('kid', 'stale', world);
    expect(await kid.call('POST', ROLE, world.other.id)).toBe('forbidden');
    expect(await kid.call('POST', ROLE, AN_UNKNOWN_ID)).toBe('forbidden');
  });

  it.each(['rename', 'reset-pin'])('%s finds active Members only', async (command) => {
    const path = `/api/members/:id/${command}`;
    const { world, call } = await as('admin');
    for (const id of [AN_UNKNOWN_ID, 'not-a-uuid', world.retired.id, world.familyA.id]) {
      expect(await call('POST', path, id)).toBe('not_found');
    }
    expect(DENIALS).not.toContain(await call('POST', path, world.otherTutor.id));

    const tutor = await as('tutor', 'recent', world);
    expect(DENIALS).not.toContain(await tutor.call('POST', path, world.kid.id));
    for (const id of [world.other.id, world.otherTutor.id, world.admin.id, world.tutor.id]) {
      expect(await tutor.call('POST', path, id)).toBe('forbidden');
    }
    expect(await tutor.call('POST', path, world.retired.id)).toBe('not_found');
  });

  it('retiring reaches a retired Member only for whoever could manage them', async () => {
    const path = '/api/members/:id/retire';
    const { world, call } = await as('admin');
    expect(await call('POST', path, AN_UNKNOWN_ID)).toBe('not_found');
    expect(DENIALS).not.toContain(await call('POST', path, world.retired.id));

    // `retired` is of the other Family.
    const tutor = await as('tutor', 'recent', world);
    expect(await tutor.call('POST', path, world.retired.id)).toBe('not_found');
    expect(await tutor.call('POST', path, world.other.id)).toBe('forbidden');
  });

  it('reactivating reaches a retired Member, and only the clan admin reactivates', async () => {
    const path = '/api/members/:id/reactivate';
    const { world, call } = await as('admin');
    expect(await call('POST', path, AN_UNKNOWN_ID)).toBe('not_found');
    expect(DENIALS).not.toContain(await call('POST', path, world.retired.id));

    const tutor = await as('tutor', 'recent', world);
    expect(await tutor.call('POST', path, world.retired.id)).toBe('forbidden');
    expect(await tutor.call('GET', '/api/members/retired', '')).toBe('forbidden');
  });
});
