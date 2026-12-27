/**
 * Who each administration route of story 1.2 refuses (E01-REQ-15, 24, 45, 62, 93 and 102). Matrix
 * and order of the refusals: «Matriz de permisos» of the design and CONTRACTS-1.2.md.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  asClanAdmin,
  expectAnswer,
  NEW_CLAN_NAME,
  NEW_FAMILY,
  phoneOf,
  type Roles,
} from '../support/admin';
import { ORIGIN } from '../support/app';
import { type Browser, newBrowser } from '../support/browser';
import { resetDatabase } from '../support/database';
import { expectCode, expectInvalid, verifyPin } from '../support/entry-and-me';
import { seedRoles, signInAs } from '../support/families';
import { snapshot, snapshotExceptRenewal, update } from '../support/inspect';
import { MINUTE } from '../support/pin-session';
import { AN_UNKNOWN_ID, PIN } from '../support/world';

beforeEach(resetDatabase);

interface AdminRoute {
  name: string;
  method: 'GET' | 'POST';
  /** A request that the clan admin with a recent PIN can make on `seedRoles`. */
  path: (world: Roles) => string;
  body?: object;
  ok: number;
  recentPin: boolean;
}

const family = (suffix: string) => (world: Roles) => `/api/families/${world.familyB.id}${suffix}`;

const ROUTES: AdminRoute[] = [
  {
    name: 'clan.rename',
    method: 'POST',
    path: () => '/api/clan/rename',
    body: { clanName: NEW_CLAN_NAME },
    ok: 200,
    recentPin: true,
  },
  {
    name: 'families.listForAdmin',
    method: 'GET',
    path: () => '/api/admin/families',
    ok: 200,
    recentPin: false,
  },
  {
    name: 'families.create',
    method: 'POST',
    path: () => '/api/families',
    body: { name: NEW_FAMILY },
    ok: 201,
    recentPin: true,
  },
  {
    name: 'familyCode.issue',
    method: 'POST',
    path: family('/code/issue'),
    body: {},
    ok: 200,
    recentPin: true,
  },
  {
    name: 'familyCode.annul',
    method: 'POST',
    path: family('/code/annul'),
    body: {},
    ok: 200,
    recentPin: true,
  },
  {
    name: 'familySessions.close',
    method: 'POST',
    path: family('/sessions/close'),
    body: {},
    ok: 200,
    recentPin: true,
  },
  {
    name: 'familyMembers.list',
    method: 'GET',
    path: family('/members'),
    ok: 200,
    recentPin: false,
  },
  {
    name: 'member.setRole',
    method: 'POST',
    path: (world) => `/api/members/${world.other.id}/role`,
    body: { role: 'family_admin' },
    ok: 200,
    recentPin: true,
  },
];

const POSTS = ROUTES.filter((route) => route.method === 'POST');

const send = (browser: Browser, route: AdminRoute, world: Roles) =>
  route.method === 'GET'
    ? browser.get(route.path(world))
    : browser.post(route.path(world), route.body);

/** Refused, and not one row has changed: a denied request renews nothing. */
async function expectDenied(
  browser: Browser,
  route: AdminRoute,
  world: Roles,
  status: number,
  code: string,
) {
  const before = await snapshot();
  await expectCode(await send(browser, route, world), status, code, route.name);
  expect(await snapshot()).toEqual(before);
}

describe.each(ROUTES)('$name', (route) => {
  it('E01-REQ-93: answers the clan admin with a recent PIN', async () => {
    const { world, admin } = await asClanAdmin();

    expect((await send(admin, route, world)).status).toBe(route.ok);
  });

  it('E01-REQ-15, E01-REQ-93: is unauthenticated without a session, also with a pass', async () => {
    const { world, admin, adminPass } = await asClanAdmin();

    await expectDenied(newBrowser(), route, world, 401, 'unauthenticated');

    const passOnly = newBrowser();
    passOnly.jar.set('__Host-device', adminPass.token);
    expect(admin.jar.size).toBe(2);
    await expectDenied(passOnly, route, world, 401, 'unauthenticated');
  });

  it('E01-REQ-15, E01-REQ-45: is forbidden to a member, of the Family concerned or not', async () => {
    const world = await seedRoles();
    for (const [member, code] of [
      [world.kid, world.codeA.id],
      // `other` is the target of the role change and of the Family of the routes with an id.
      [world.other, world.codeB.id],
    ] as const) {
      const phone = newBrowser();
      await signInAs(phone, member, code);
      await expectDenied(phone, route, world, 403, 'forbidden');
    }
  });

  it('E01-REQ-15, E01-REQ-45: is forbidden to the family admin of another Family', async () => {
    const world = await seedRoles();
    const phone = newBrowser();
    await signInAs(phone, world.tutor, world.codeA.id);

    await expectDenied(phone, route, world, 403, 'forbidden');
  });

  it('E01-REQ-15, E01-REQ-45: for the family admin of the Family itself only the member list opens', async () => {
    const world = await seedRoles();
    const phone = newBrowser();
    await signInAs(phone, world.otherTutor, world.codeB.id);

    if (route.name === 'familyMembers.list') {
      expect((await send(phone, route, world)).status).toBe(200);
    } else {
      await expectDenied(phone, route, world, 403, 'forbidden');
    }
  });

  it('E01-REQ-24: is forbidden to a clan admin whose PIN is temporary', async () => {
    const { world, admin } = await asClanAdmin();
    await update('members', world.admin.id, { pin_temporary: 1 });

    await expectDenied(admin, route, world, 403, 'forbidden');
  });

  it(`E01-REQ-62, E01-REQ-102: ${route.recentPin ? 'asks for the PIN after 10 minutes and runs once it is written' : 'does not ask for a recent PIN'}`, async () => {
    const { world, admin } = await asClanAdmin();
    admin.app.clock.advance(10 * MINUTE + 1);

    if (!route.recentPin) {
      expect((await send(admin, route, world)).status).toBe(route.ok);
      return;
    }
    await expectDenied(admin, route, world, 403, 'pin_required');
    expect((await verifyPin(admin, PIN)).status).toBe(200);
    expect((await send(admin, route, world)).status).toBe(route.ok);
  });

  it('E01-REQ-62: still runs 10 minutes after the PIN', async () => {
    const { world, admin } = await asClanAdmin();
    admin.app.clock.advance(10 * MINUTE);

    expect((await send(admin, route, world)).status).toBe(route.ok);
  });

  it('E01-REQ-15: a role and a temporary PIN are judged before the age of the PIN', async () => {
    const world = await seedRoles();
    const phone = newBrowser();
    await signInAs(phone, world.tutor, world.codeA.id, 'stale');

    await expectDenied(phone, route, world, 403, 'forbidden');
  });
});

describe.each(POSTS)('POST $name', (route) => {
  it.each([
    ['no Origin', {}],
    ['a foreign Origin', { origin: 'https://evil.example' }],
  ] as [string, Record<string, string>][])(
    'E01-REQ-93: is forbidden to the clan admin with %s',
    async (_name, origin) => {
      const { world, admin } = await asClanAdmin();
      const before = await snapshot();

      const response = await admin.app.request(route.path(world), {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: [...admin.jar].map(([name, value]) => `${name}=${value}`).join('; '),
          ...origin,
        },
        body: JSON.stringify(route.body),
      });

      await expectCode(response, 403, 'forbidden');
      expect(await snapshot()).toEqual(before);
    },
  );

  it('E01-REQ-93: rejects an unknown field and changes nothing', async () => {
    const { world, admin } = await asClanAdmin();
    const before = await snapshotExceptRenewal();

    await expectInvalid(
      await admin.post(route.path(world), { ...route.body, familyId: world.familyA.id }),
      ['familyId'],
    );

    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E01-REQ-93: a body sent from the own Origin is what the route takes', async () => {
    const { world, admin } = await asClanAdmin();

    const response = await admin.post(route.path(world), route.body, { origin: ORIGIN });

    expect(response.status).toBe(route.ok);
  });
});

/** Every route with an `{id}`, with the id that the test chooses. */
const WITH_ID = [
  ['familyCode.issue', 'POST', (id: string) => `/api/families/${id}/code/issue`, {}],
  ['familyCode.annul', 'POST', (id: string) => `/api/families/${id}/code/annul`, {}],
  ['familySessions.close', 'POST', (id: string) => `/api/families/${id}/sessions/close`, {}],
  ['familyMembers.list', 'GET', (id: string) => `/api/families/${id}/members`, undefined],
  ['member.setRole', 'POST', (id: string) => `/api/members/${id}/role`, { role: 'family_admin' }],
] as const;

describe.each(WITH_ID)('%s with an id of nothing', (name, method, path, body) => {
  const call = (browser: Browser, id: string) =>
    method === 'GET' ? browser.get(path(id)) : browser.post(path(id), body);

  it.each([AN_UNKNOWN_ID, 'not-a-uuid', '1'])(
    'E01-REQ-93: «%s» is not_found for the clan admin, before the PIN is asked for',
    async (id) => {
      const { admin } = await asClanAdmin({}, 'stale');
      const before = await snapshot();

      await expectCode(await call(admin, id), 404, 'not_found');

      expect(await snapshot()).toEqual(before);
    },
  );

  it('E01-REQ-15: is forbidden to a member, and to a family admin except on the member list', async () => {
    const world = await seedRoles();
    for (const member of [world.kid, world.tutor]) {
      const phone = newBrowser();
      await signInAs(phone, member, world.codeA.id);
      const tells = name === 'familyMembers.list' && member === world.tutor;
      await expectAnswer(
        await call(phone, AN_UNKNOWN_ID),
        tells ? '404 not_found' : '403 forbidden',
      );
    }
  });
});

describe('member.setRole and whom it reaches', () => {
  it.each(['recent', 'stale'] as const)(
    'E01-REQ-53: nobody changes their own role (PIN %s)',
    async (pin) => {
      const { world, admin } = await asClanAdmin({}, pin);
      const before = await snapshot();

      await expectCode(
        await admin.post(`/api/members/${world.admin.id}/role`, { role: 'member' }),
        403,
        'forbidden',
      );

      expect(await snapshot()).toEqual(before);
    },
  );

  it('E01-REQ-53: a retired Member is not_found for the clan admin and forbidden to others', async () => {
    const { world, admin } = await asClanAdmin();
    const { phone } = await phoneOf(admin, world.otherTutor, world.codeB.id);
    const path = `/api/members/${world.retired.id}/role`;
    const before = await snapshot();

    await expectCode(await phone.post(path, { role: 'family_admin' }), 403, 'forbidden');
    await expectCode(await admin.post(path, { role: 'family_admin' }), 404, 'not_found');

    expect((await snapshot()).members).toEqual(before.members);
    expect((await snapshot()).security_events).toEqual([]);
  });

  it('E01-REQ-53: a family admin cannot name an administrator in their own Family', async () => {
    const world = await seedRoles();
    const phone = newBrowser();
    await signInAs(phone, world.otherTutor, world.codeB.id);
    const before = await snapshot();

    await expectCode(
      await phone.post(`/api/members/${world.other.id}/role`, { role: 'family_admin' }),
      403,
      'forbidden',
    );

    expect(await snapshot()).toEqual(before);
  });
});
