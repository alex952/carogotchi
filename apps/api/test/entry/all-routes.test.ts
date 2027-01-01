/**
 * E01-REQ-93: every registered route without a session, with another Member and with another
 * Family. The calls are the examples of contract.yaml. A route that a later story registers
 * fails the first test until it is added to `CALLS`.
 */
import { meSchema, profilesResponseSchema } from '@caromagotchi/contracts/auth';
import { beforeEach, describe, expect, it } from 'vitest';
import { ORIGIN, operatorHeaders } from '../support/app';
import { type Browser, newBrowser } from '../support/browser';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { exampleBody, exampleQuery } from '../support/examples';
import { snapshot } from '../support/inspect';
import { INVENTED_CLAN_NAME, INVENTED_FAMILY_NAMES } from '../support/invented-names';
import { registeredRoutes } from '../support/seams';
import {
  AN_UNKNOWN_ID,
  CODE_A,
  expectOk,
  OTHER_PIN,
  PIN,
  seedWorld,
  withPass,
  withSession,
} from '../support/world';

beforeEach(resetDatabase);

type Caller = 'operator' | 'anyone' | 'pass' | 'session';

interface Call {
  method: 'GET' | 'POST';
  /** As registered. An `:id` is sent as one that does not exist. */
  path: string;
  action: string;
  caller: Caller;
  body?: unknown;
  /** Status and code for a request without any cookie; no code when it succeeds. */
  anonymous: [number, string?];
}

const CALLS: Call[] = [
  {
    method: 'GET',
    path: '/api/health',
    action: 'health.read',
    caller: 'anyone',
    anonymous: [200],
  },
  {
    method: 'POST',
    path: '/api/operator/bootstrap',
    action: 'operator.bootstrap',
    caller: 'operator',
    body: {
      clanName: INVENTED_CLAN_NAME,
      familyName: INVENTED_FAMILY_NAMES[0],
      adminDisplayName: 'Inventado',
      adminAvatarId: 'avatar-1',
    },
    anonymous: [404, 'not_found'],
  },
  {
    method: 'POST',
    path: '/api/operator/reset-clan-admin',
    action: 'operator.resetClanAdmin',
    caller: 'operator',
    body: {},
    anonymous: [404, 'not_found'],
  },
  {
    method: 'POST',
    path: '/api/device-pass/redeem',
    action: 'devicePass.redeem',
    caller: 'anyone',
    body: { code: 'zzzzzzzzzz' },
    anonymous: [401, 'family_code_invalid'],
  },
  {
    method: 'GET',
    path: '/api/profiles',
    action: 'profiles.list',
    caller: 'pass',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/session/login',
    action: 'session.login',
    caller: 'pass',
    body: { memberId: AN_UNKNOWN_ID, pin: PIN },
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/session/logout',
    action: 'session.logout',
    caller: 'anyone',
    body: {},
    anonymous: [200],
  },
  {
    method: 'GET',
    path: '/api/me',
    action: 'me.read',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/me/pin/choose',
    action: 'me.choosePin',
    caller: 'session',
    body: { newPin: PIN },
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/device-pass/release',
    action: 'devicePass.release',
    caller: 'anyone',
    body: exampleBody('/api/device-pass/release'),
    anonymous: [200],
  },
  {
    method: 'POST',
    path: '/api/profiles',
    action: 'profiles.create',
    caller: 'pass',
    body: exampleBody('/api/profiles'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/me/profile',
    action: 'me.updateProfile',
    caller: 'session',
    body: exampleBody('/api/me/profile'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/me/pin/verify',
    action: 'me.verifyPin',
    caller: 'session',
    body: exampleBody('/api/me/pin/verify'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/me/pin/change',
    action: 'me.changePin',
    caller: 'session',
    body: exampleBody('/api/me/pin/change'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/clan/rename',
    action: 'clan.rename',
    caller: 'session',
    body: exampleBody('/api/clan/rename'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/admin/families',
    action: 'families.listForAdmin',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/families',
    action: 'families.create',
    caller: 'session',
    body: exampleBody('/api/families'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/families/:id/code/issue',
    action: 'familyCode.issue',
    caller: 'session',
    body: exampleBody('/api/families/:id/code/issue'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/families/:id/code/annul',
    action: 'familyCode.annul',
    caller: 'session',
    body: exampleBody('/api/families/:id/code/annul'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/families/:id/sessions/close',
    action: 'familySessions.close',
    caller: 'session',
    body: exampleBody('/api/families/:id/sessions/close'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/families/:id/members',
    action: 'familyMembers.list',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/members/:id/role',
    action: 'member.setRole',
    caller: 'session',
    body: exampleBody('/api/members/:id/role'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/families/:id/members',
    action: 'familyMembers.add',
    caller: 'session',
    body: exampleBody('/api/families/:id/members'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/members/:id/rename',
    action: 'member.rename',
    caller: 'session',
    body: exampleBody('/api/members/:id/rename'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/members/:id/reset-pin',
    action: 'member.resetPin',
    caller: 'session',
    body: exampleBody('/api/members/:id/reset-pin'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/members/:id/retire',
    action: 'member.retire',
    caller: 'session',
    body: exampleBody('/api/members/:id/retire'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/members/retired',
    action: 'retiredMembers.list',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/members/:id/reactivate',
    action: 'member.reactivate',
    caller: 'session',
    body: exampleBody('/api/members/:id/reactivate'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/carogotchis',
    action: 'carogotchis.listMine',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/carogotchis/adopt',
    action: 'carogotchi.adopt',
    caller: 'session',
    body: exampleBody('/api/carogotchis/adopt'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/care',
    action: 'carogotchi.care',
    caller: 'session',
    body: exampleBody('/api/carogotchis/:id/care'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/hatch',
    action: 'carogotchi.hatch',
    caller: 'session',
    body: exampleBody('/api/carogotchis/:id/hatch'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/evolve',
    action: 'carogotchi.evolve',
    caller: 'session',
    body: exampleBody('/api/carogotchis/:id/evolve'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/rest',
    action: 'carogotchi.rest',
    caller: 'session',
    body: exampleBody('/api/carogotchis/:id/rest'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/come-home',
    action: 'carogotchi.comeHome',
    caller: 'session',
    body: exampleBody('/api/carogotchis/:id/come-home'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/eggs/:id/claim',
    action: 'egg.claim',
    caller: 'session',
    body: exampleBody('/api/eggs/:id/claim'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/rename',
    action: 'carogotchi.rename',
    caller: 'session',
    body: exampleBody('/api/carogotchis/:id/rename'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/members/:id/carogotchis',
    action: 'memberCarogotchis.list',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/carodex',
    action: 'carodex.readMine',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/carodex/family',
    action: 'carodex.readFamily',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/items',
    action: 'items.listMine',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/clan',
    action: 'clan.read',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/carogotchis/:id',
    action: 'carogotchi.read',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/visit',
    action: 'carogotchi.visit',
    caller: 'session',
    body: exampleBody('/api/carogotchis/:id/visit'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/help',
    action: 'carogotchi.help',
    caller: 'session',
    body: exampleBody('/api/carogotchis/:id/help'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/gift',
    action: 'carogotchi.gift',
    caller: 'session',
    body: exampleBody('/api/carogotchis/:id/gift'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/emote',
    action: 'carogotchi.emote',
    caller: 'session',
    body: exampleBody('/api/carogotchis/:id/emote'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/carogotchis/:id/date',
    action: 'carogotchi.date',
    caller: 'session',
    body: exampleBody('/api/carogotchis/:id/date'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/admin/metrics',
    action: 'metrics.read',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/wall',
    action: 'wall.read',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/while-away',
    action: 'whileAway.read',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'POST',
    path: '/api/while-away/seen',
    action: 'whileAway.markSeen',
    caller: 'session',
    body: exampleBody('/api/while-away/seen'),
    anonymous: [401, 'unauthenticated'],
  },
  {
    method: 'GET',
    path: '/api/ranking',
    action: 'ranking.read',
    caller: 'session',
    anonymous: [401, 'unauthenticated'],
  },
];

const POSTS = CALLS.filter((c) => c.method === 'POST');

const urlOf = (call: Call) => call.path.replace(':id', AN_UNKNOWN_ID) + exampleQuery(call.path);

const send = (browser: Browser, call: Call, headers: Record<string, string> = {}) =>
  call.method === 'GET'
    ? browser.get(urlOf(call), headers)
    : browser.post(urlOf(call), call.body, headers);

describe('every registered route', () => {
  it('E01-REQ-93: is one that this walk covers, with its action', () => {
    const registered = registeredRoutes()
      .map((r) => `${r.method} ${r.path} ${r.action}`)
      .sort();

    expect(registered).toEqual(CALLS.map((c) => `${c.method} ${c.path} ${c.action}`).sort());
  });

  it.each(CALLS)(
    'E01-REQ-93, E01-REQ-14: $method $path without a session changes nothing',
    async (call) => {
      await seedWorld();
      const before = await snapshot();

      const response = await send(newBrowser(), call);

      const [status, code] = call.anonymous;
      expect(response.headers.get('cache-control')).toBe('no-store');
      if (code) await expectEnvelope(response, status, code);
      else expect(response.status).toBe(status);
      expect(await snapshot()).toEqual(before);
    },
  );

  it.each(CALLS.filter((c) => c.caller === 'operator'))(
    'E01-REQ-93, E01-REQ-10: $method $path is not_found for every signed-in role',
    async (call) => {
      const world = await seedWorld();
      for (const member of [world.kid, world.admin, world.other]) {
        const browser = newBrowser();
        await withSession(browser, member, world.codeA.id);
        const before = await snapshot();

        await expectEnvelope(await send(browser, call), 404, 'not_found');
        expect(await snapshot()).toEqual(before);
      }
    },
  );

  it('E01-REQ-93: another Member reads only their own data and cannot choose a PIN for anyone', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    await withSession(phone, world.kid, world.codeA.id);

    const me = await expectOk(await phone.get('/api/me'), meSchema);
    expect(me.id).toBe(world.kid.id);

    const before = await snapshot();
    const response = await phone.post('/api/me/pin/choose', { newPin: OTHER_PIN });
    await expectEnvelope(response, 409, 'state_changed');
    expect((await snapshot()).members).toEqual(before.members);
  });

  it('E01-REQ-93: another Family sees nothing of the first one', async () => {
    const world = await seedWorld();
    const phone = newBrowser();
    await withSession(phone, world.other, world.codeB.id);

    const me = await expectOk(await phone.get('/api/me'), meSchema);
    expect(me.family.id).toBe(world.familyB.id);
    const list = await expectOk(await phone.get('/api/profiles'), profilesResponseSchema);
    expect(list.profiles.map((p) => p.id)).toEqual([world.other.id]);

    const stranger = newBrowser();
    await withPass(stranger, world.familyB.id, world.codeB.id);
    const before = await snapshot();
    const login = await stranger.post('/api/session/login', {
      memberId: world.kid.id,
      pin: PIN,
    });
    await expectEnvelope(login, 404, 'not_found');
    expect((await snapshot()).members).toEqual(before.members);
    expect((await snapshot()).sessions).toEqual(before.sessions);
  });
});

/** Requests that would succeed with the right `Origin`, each with what it needs. */
async function ready(call: Call) {
  const world = await seedWorld();
  const browser = newBrowser();
  await withSession(browser, world.kid, world.codeA.id);
  const body =
    call.action === 'devicePass.redeem'
      ? { code: CODE_A }
      : call.action === 'session.login'
        ? { memberId: world.kid.id, pin: PIN }
        : call.body;
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    cookie: [...browser.jar].map(([name, value]) => `${name}=${value}`).join('; '),
    ...(call.caller === 'operator' ? operatorHeaders() : {}),
  };
  return { app: browser.app, init: { method: 'POST', body: JSON.stringify(body) }, headers };
}

const FOREIGN: ReadonlyArray<[string, Record<string, string>]> = [
  ['no Origin', {}],
  ['a foreign Origin', { origin: 'https://evil.example' }],
  ['the null Origin', { origin: 'null' }],
  ['an Origin that only starts alike', { origin: `${ORIGIN}.evil.example` }],
  ['another scheme', { origin: 'https://localhost:5173' }],
  ['another port', { origin: 'http://localhost:4173' }],
];

describe.each(POSTS)('$method $path', (call) => {
  it.each(FOREIGN)('E01-REQ-16: is forbidden with %s and changes nothing', async (_n, origin) => {
    const { app, init, headers } = await ready(call);
    const before = await snapshot();

    const response = await app.request(urlOf(call), {
      ...init,
      headers: { ...headers, ...origin },
    });

    await expectEnvelope(response, 403, 'forbidden');
    expect(response.headers.getSetCookie()).toEqual([]);
    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-16: does not take the Host as its origin', async () => {
    const { app, init, headers } = await ready(call);
    const before = await snapshot();

    const response = await app.request(`http://evil.example${urlOf(call)}`, {
      ...init,
      headers: { ...headers, host: 'evil.example', origin: 'http://evil.example' },
    });

    await expectEnvelope(response, 403, 'forbidden');
    expect(await snapshot()).toEqual(before);
  });
});
