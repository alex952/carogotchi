/** What every route of slice A refuses, and what no refusal tells (E01-REQ-15, 24, 93, 161). */
import { beforeEach, describe, expect, it } from 'vitest';
import { ORIGIN } from '../support/app';
import { type Browser, newBrowser } from '../support/browser';
import { resetDatabase } from '../support/database';
import {
  createProfile,
  expectCode,
  expectInvalid,
  NEW_PROFILE,
  signedInAs,
} from '../support/entry-and-me';
import { expectExpiredReason, SESSION_LIMITS, sessionPast } from '../support/entry-notices';
import { snapshot, update } from '../support/inspect';
import { INVENTED_CLAN_NAME } from '../support/invented-names';
import { PIN, THIRD_PIN } from '../support/world';

beforeEach(resetDatabase);

/** Each with a body that would succeed for the kid of the first Family. */
const ROUTES = [
  { path: '/api/device-pass/release', body: {}, caller: 'anyone' },
  { path: '/api/profiles', body: NEW_PROFILE, caller: 'pass' },
  { path: '/api/me/profile', body: { avatarId: 'avatar-6' }, caller: 'session' },
  { path: '/api/me/pin/verify', body: { pin: PIN }, caller: 'session' },
  { path: '/api/me/pin/change', body: { currentPin: PIN, newPin: THIRD_PIN }, caller: 'session' },
] as const;

const SESSION_ROUTES = ROUTES.filter((route) => route.caller === 'session');

const send = (browser: Browser, body: string, path: string, headers: Record<string, string>) =>
  browser.app.request(path, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      cookie: [...browser.jar].map(([name, value]) => `${name}=${value}`).join('; '),
      ...headers,
    },
    body,
  });

describe.each(ROUTES)('POST $path', ({ path, body }) => {
  it.each([
    ['no Origin', {}],
    ['a foreign Origin', { origin: 'https://evil.example' }],
  ] as [string, Record<string, string>][])(
    'E01-REQ-16: is forbidden with %s and changes nothing',
    async (_name, origin) => {
      const { phone } = await signedInAs('kid');
      const before = await snapshot();

      const response = await send(phone, JSON.stringify(body), path, origin);

      expect(response.headers.getSetCookie()).toEqual([]);
      await expectCode(response, 403, 'forbidden');
      expect(await snapshot()).toEqual(before);
    },
  );

  it.each([
    ['not JSON', '{"pin":'],
    ['a list', '[]'],
    ['a text', '"4071"'],
    ['more than 4 KiB', JSON.stringify({ ...body, filler: 'x'.repeat(5000) })],
  ])('E01-REQ-93: rejects a body that is %s with validation_failed', async (_name, text) => {
    const { phone } = await signedInAs('kid');
    const before = await snapshot();

    await expectInvalid(await send(phone, text, path, { origin: ORIGIN }), []);

    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-93: rejects an unknown field', async () => {
    const { phone } = await signedInAs('kid');
    const before = await snapshot();

    await expectInvalid(await phone.post(path, { ...body, familyId: 'x' }), ['familyId']);

    expect(await snapshot()).toEqual(before);
  });
});

describe('a session route', () => {
  it.each(SESSION_ROUTES)(
    'E01-REQ-93: $path without a session is unauthenticated, even with a pass',
    async ({ path, body }) => {
      const { phone } = await signedInAs('kid');
      phone.jar.delete('__Host-session');
      const before = await snapshot();

      await expectCode(await phone.post(path, body), 401, 'unauthenticated');

      expect(await snapshot()).toEqual(before);
    },
  );

  it.each(SESSION_ROUTES)(
    'E01-REQ-24, E01-REQ-15: $path is forbidden while the PIN is temporary',
    async ({ path, body }) => {
      for (const who of ['kid', 'admin'] as const) {
        await resetDatabase();
        const { phone, member } = await signedInAs(who);
        await update('members', member.id, { pin_temporary: 1 });
        const before = await snapshot();

        await expectCode(await phone.post(path, body), 403, 'forbidden');

        expect(await snapshot()).toEqual(before);
      }
    },
  );

  it.each(SESSION_LIMITS)(
    'E01-REQ-161: past the limit «%s», every one says expired and writes nothing',
    async (limit) => {
      const { phone } = await sessionPast(limit);
      const before = await snapshot();

      for (const { path, body } of SESSION_ROUTES) {
        await expectExpiredReason(await phone.post(path, body), path);
      }

      expect(await snapshot()).toEqual(before);
    },
  );
});

describe('a route that asks for no session', () => {
  it.each(SESSION_LIMITS)(
    'E01-REQ-161, E01-REQ-47: past the limit «%s», «Soy nuevo» still works with the pass',
    async (limit) => {
      const { phone } = await sessionPast(limit);

      expect((await createProfile(phone)).status).toBe(201);
    },
  );

  it('E01-REQ-48: without a pass an expired session adds no reason', async () => {
    const { phone } = await sessionPast('unused');
    phone.jar.delete('__Host-device');

    await expectCode(await createProfile(phone), 401, 'unauthenticated');
  });

  it('E01-REQ-24, E01-REQ-47: a temporary-PIN session does not stop «Soy nuevo»', async () => {
    const { phone, member } = await signedInAs('kid');
    await update('members', member.id, { pin_temporary: 1 });

    expect((await createProfile(phone)).status).toBe(201);
  });
});

describe('what a refusal tells (INV-1)', () => {
  it('E01-REQ-93, E01-REQ-15: no error of these routes names the Clan, a Family or a Member', async () => {
    const { world, phone, member } = await signedInAs('kid');
    const answers: Response[] = [
      await newBrowser().post('/api/profiles', NEW_PROFILE),
      await phone.post('/api/profiles', { ...NEW_PROFILE, displayName: 'Alba' }),
      await phone.post('/api/me/profile', { displayName: 'Alba' }),
      await phone.post('/api/me/pin/verify', { pin: THIRD_PIN }),
      await phone.post('/api/me/pin/change', { currentPin: PIN, newPin: '1234' }),
    ];
    await update('members', member.id, { pin_temporary: 1 });
    answers.push(await phone.post('/api/me/profile', { avatarId: 'avatar-2' }));

    const secrets = [
      INVENTED_CLAN_NAME,
      'Olivo',
      'Alba',
      'Bruno',
      'Clara',
      world.familyA.id,
      world.familyB.id,
      world.other.id,
      world.admin.id,
    ];
    for (const answer of answers) {
      expect(answer.status).toBeGreaterThanOrEqual(400);
      const text = await answer.text();
      for (const secret of secrets) expect(text).not.toContain(secret);
    }
  });

  it('E01-REQ-47, E01-REQ-58: an answer with Me names only the Clan and the own Family', async () => {
    const { world, phone } = await signedInAs('kid');
    for (const response of [
      await phone.post('/api/me/profile', { avatarId: 'avatar-2' }),
      await createProfile(phone),
    ]) {
      const text = await response.text();
      for (const secret of [world.familyB.name, world.familyB.id, 'Clara', world.other.id]) {
        expect(text).not.toContain(secret);
      }
    }
  });
});
