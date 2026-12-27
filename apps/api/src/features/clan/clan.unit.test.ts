import { env } from 'cloudflare:workers';
import type { Me } from '@caromagotchi/contracts/auth';
import type { BootstrapResponse, ResetClanAdminResponse } from '@caromagotchi/contracts/clan';
import { beforeEach, describe, expect, it } from 'vitest';
import { type AppOptions, buildApp, operatorHeaders } from '../../../test/support/app';
import { resetDatabase } from '../../../test/support/database';
import { DAY } from '../../../test/support/world';
import { createD1Store } from '../../platform/cloudflare/d1-store';
import type { Store } from '../../store/store';
import { renewAccess } from './access';

// What the acceptance tests cannot see from outside: races and the state each command leaves.

const INPUT = {
  clanName: 'Los Olivos',
  familyName: 'Olivo Uno',
  adminDisplayName: 'Inventado',
  adminAvatarId: 'avatar-1',
};

beforeEach(resetDatabase);

const one = async <Row>(sql: string) => (await env.DB.prepare(sql).first<Row>()) as Row;
const run = (sql: string) => env.DB.prepare(sql).run();
const codeOf = async (response: Response) =>
  (await response.json<{ error: { code: string } }>()).error.code;

/** The cookies that a browser would send after `response`. */
const cookieOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .filter((cookie) => !cookie.includes('Max-Age=0'))
    .map((cookie) => cookie.split(';')[0])
    .join('; ');

/** Once armed, runs `interfere` one time between the read and the next batch that has guards. */
function interfering(interfere: () => Promise<unknown>) {
  const store = createD1Store(env.DB);
  let armed = false;
  return {
    arm: () => {
      armed = true;
    },
    store: {
      ...store,
      commitBatch: async (batch) => {
        if (armed && batch.guards.length > 0) {
          armed = false;
          await interfere();
        }
        return store.commitBatch(batch);
      },
    } satisfies Store,
  };
}

async function bootstrap() {
  const response = await buildApp().post('/api/operator/bootstrap', INPUT, operatorHeaders());
  expect(response.status).toBe(201);
  return response.json<BootstrapResponse>();
}

async function redeemed(options: AppOptions = {}) {
  const clan = await bootstrap();
  const app = buildApp(options);
  const response = await app.post('/api/device-pass/redeem', { code: clan.familyCode });
  expect(response.status).toBe(200);
  const cookie = cookieOf(response);
  const login = (pin = clan.temporaryPin, cookies = cookie) =>
    app.post('/api/session/login', { memberId: clan.memberId, pin }, { cookie: cookies });
  return { ...clan, app, cookie, login };
}

describe('bootstrap', () => {
  it('of two at once, one creates the Clan and the other finds it', async () => {
    const send = () => buildApp().post('/api/operator/bootstrap', INPUT, operatorHeaders());

    const responses = await Promise.all([send(), send()]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    const loser = responses.find(({ status }) => status === 409) as Response;
    expect(await codeOf(loser)).toBe('state_changed');
    expect(await one('SELECT COUNT(*) AS n FROM families')).toEqual({ n: 1 });
  });

  it.each([
    ['without a Clan name', undefined],
    ['with a Clan name of 25 characters', 'a'.repeat(25)],
  ])('%s is refused and creates nothing', async (_name, clanName) => {
    const body = { ...INPUT, clanName };

    const response = await buildApp().post('/api/operator/bootstrap', body, operatorHeaders());

    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({
      error: { code: 'validation_failed', details: { fields: ['clanName'] } },
    });
    expect(await one('SELECT COUNT(*) AS n FROM clans')).toEqual({ n: 0 });
    expect(await one('SELECT COUNT(*) AS n FROM families')).toEqual({ n: 0 });
  });

  it('stores the Clan name of the operator, normalised, and Me says it', async () => {
    const sent = { ...INPUT, clanName: '  Los   Olivos ' };
    const started = await buildApp().post('/api/operator/bootstrap', sent, operatorHeaders());
    const clan = await started.json<BootstrapResponse>();
    const app = buildApp();
    const redeem = await app.post('/api/device-pass/redeem', { code: clan.familyCode });
    const login = await app.post(
      '/api/session/login',
      { memberId: clan.memberId, pin: clan.temporaryPin },
      { cookie: cookieOf(redeem) },
    );

    expect(clan.clanName).toBe('Los Olivos');
    expect(await one('SELECT name FROM clans')).toEqual({ name: 'Los Olivos' });
    expect((await login.json<Me>()).clanName).toBe('Los Olivos');
  });
});

describe('reset-clan-admin', () => {
  const reset = (body: object, options?: AppOptions) =>
    buildApp(options).post('/api/operator/reset-clan-admin', body, operatorHeaders());

  it('without a Clan answers state_changed', async () => {
    expect(await codeOf(await reset({}))).toBe('state_changed');
  });

  it('unlocks, closes the sessions and leaves the code alone', async () => {
    const { login, familyCode, app } = await redeemed();
    await login();
    await run('UPDATE members SET pin_failed_count = 7, pin_locked_until = 1');

    const body = await (await reset({})).json<ResetClanAdminResponse>();

    expect(Object.keys(body)).toEqual(['temporaryPin']);
    expect(
      await one('SELECT pin_failed_count, pin_locked_until, pin_temporary FROM members'),
    ).toEqual({ pin_failed_count: 0, pin_locked_until: null, pin_temporary: 1 });
    expect(await one('SELECT COUNT(*) AS n FROM sessions')).toEqual({ n: 0 });
    expect((await login(body.temporaryPin)).status).toBe(200);
    expect((await app.post('/api/device-pass/redeem', { code: familyCode })).status).toBe(200);
  });

  it('with issueFamilyCode replaces the code and keeps the passes', async () => {
    const { login, familyCode, app } = await redeemed();

    const body = await (await reset({ issueFamilyCode: true })).json<ResetClanAdminResponse>();

    expect(await codeOf(await app.post('/api/device-pass/redeem', { code: familyCode }))).toBe(
      'family_code_invalid',
    );
    const renewed = await app.post('/api/device-pass/redeem', { code: body.familyCode });
    expect(renewed.status).toBe(200);
    expect((await login(body.temporaryPin)).status).toBe(200);
  });

  it('issues a code even when the Family has none', async () => {
    await bootstrap();
    await run("UPDATE family_codes SET status = 'annulled', ended_at = 1");

    expect((await reset({ issueFamilyCode: true })).status).toBe(200);

    expect(await one("SELECT COUNT(*) AS n FROM family_codes WHERE status = 'active'")).toEqual({
      n: 1,
    });
  });

  it('starts again when the Family changed after it was read', async () => {
    await bootstrap();
    const { store, arm } = interfering(() => run('UPDATE families SET version = version + 1'));
    arm();

    expect((await reset({ issueFamilyCode: true }, { store })).status).toBe(200);

    expect(await one('SELECT version FROM families')).toEqual({ version: 3 });
  });
});

describe('redeem', () => {
  it('releases the previous pass and closes the session of that browser', async () => {
    const { login, familyCode, app, cookie } = await redeemed();
    const session = cookieOf(await login());

    const again = await app.post(
      '/api/device-pass/redeem',
      { code: familyCode },
      { cookie: session },
    );

    expect(again.status).toBe(200);
    expect(again.headers.getSetCookie()).toContainEqual(
      expect.stringMatching(/^__Host-session=; Max-Age=0;/),
    );
    expect((await app.request('/api/me', { headers: { cookie: session } })).status).toBe(401);
    expect((await app.request('/api/profiles', { headers: { cookie } })).status).toBe(401);
    const { results } = await env.DB.prepare('SELECT status FROM device_passes').all();
    expect(results.map(({ status }) => status).sort()).toEqual(['active', 'released']);
  });

  it('gives no pass when the code is annulled at the same time', async () => {
    const { familyCode } = await bootstrap();
    const { store, arm } = interfering(() =>
      run("UPDATE family_codes SET status = 'annulled', ended_at = 1, version = version + 1"),
    );
    arm();

    const response = await buildApp({ store }).post('/api/device-pass/redeem', {
      code: familyCode,
    });

    expect(await codeOf(response)).toBe('family_code_invalid');
    expect(await one('SELECT COUNT(*) AS n FROM device_passes')).toEqual({ n: 0 });
  });
});

describe('device pass', () => {
  it('lasts 180 days since its last use, and using it renews it', async () => {
    const { app, cookie } = await redeemed();
    const list = () => app.request('/api/profiles', { headers: { cookie } });

    app.clock.advance(180 * DAY - 1);
    expect((await list()).status).toBe(200);
    app.clock.advance(180 * DAY - 1);
    expect((await list()).status).toBe(200);
    app.clock.advance(180 * DAY);
    expect((await list()).status).toBe(401);
  });

  it('is renewed by a session too', async () => {
    const { app, cookie, login } = await redeemed();
    const session = cookieOf(await login());

    // More than the 180 days of the pass, and never the 90 of the session.
    for (let visit = 0; visit < 3; visit += 1) {
      app.clock.advance(89 * DAY);
      expect((await app.request('/api/me', { headers: { cookie: session } })).status).toBe(200);
    }

    expect((await app.request('/api/profiles', { headers: { cookie } })).status).toBe(200);
  });
});

describe('renewal', () => {
  it.each(['annulled', 'released'])(
    'does not touch a pass that was %s meanwhile',
    async (status) => {
      await redeemed();
      const pass = await one<{ id: string; familyId: string }>(
        'SELECT id, family_id AS familyId FROM device_passes',
      );
      await run(`UPDATE device_passes SET status = '${status}', ended_at = 1`);
      const read = () => one('SELECT status, last_used_at, version FROM device_passes');
      const before = await read();

      await renewAccess(createD1Store(env.DB), { pass }, Date.UTC(2030, 0));

      expect(await read()).toEqual(before);
    },
  );
});

describe('login', () => {
  const failures = () => one<{ n: number }>('SELECT pin_failed_count AS n FROM members');
  const wrong = (pin: string) => (pin === '0000' ? '0001' : '0000');

  it('counts every wrong PIN, also simultaneous ones, and a right one resets', async () => {
    const { login, temporaryPin } = await redeemed();

    const attempts = await Promise.all([1, 2, 3].map(() => login(wrong(temporaryPin))));

    for (const response of attempts) expect(await codeOf(response)).toBe('pin_incorrect');
    expect(await failures()).toEqual({ n: 3 });
    expect((await login()).status).toBe(200);
    expect(await failures()).toEqual({ n: 0 });
  });

  it('does not count an attempt on a Member of another Family', async () => {
    const { login, app, cookie } = await redeemed();
    await run(`INSERT INTO families SELECT 'other', clan_id, 'Otra', 'otra', 1, 1 FROM families`);
    await run("UPDATE members SET family_id = 'other'");

    expect(await codeOf(await login())).toBe('not_found');

    expect(await failures()).toEqual({ n: 0 });
    const list = await app.request('/api/profiles', { headers: { cookie } });
    expect(await list.json()).toEqual({ profiles: [] });
  });

  it('replaces the session of that browser', async () => {
    const { login, app } = await redeemed();
    const first = cookieOf(await login());

    const second = cookieOf(await login(undefined, first));

    expect((await app.request('/api/me', { headers: { cookie: first } })).status).toBe(401);
    expect((await app.request('/api/me', { headers: { cookie: second } })).status).toBe(200);
  });

  it.each([
    ['the PIN is reset', "UPDATE members SET pin_hmac = 'ff'", 'pin_incorrect'],
    [
      'the Member is retired',
      "UPDATE members SET status = 'retired', pin_hmac = NULL, pin_salt = NULL",
      'not_found',
    ],
    [
      'the pass is annulled',
      "UPDATE device_passes SET status = 'annulled', ended_at = 1",
      'unauthenticated',
    ],
  ])('opens no session when %s at the same time', async (_, sql, code) => {
    const { store, arm } = interfering(() => run(sql));
    const { login } = await redeemed({ store });
    arm();

    expect(await codeOf(await login())).toBe(code);

    expect(await one('SELECT COUNT(*) AS n FROM sessions')).toEqual({ n: 0 });
  });
});

describe('choose PIN', () => {
  it('keeps only the session that chooses, and the old PIN stops working', async () => {
    const { login, app, temporaryPin, familyCode } = await redeemed();
    const tablet = cookieOf(await app.post('/api/device-pass/redeem', { code: familyCode }));
    const other = cookieOf(await login(temporaryPin, tablet));
    const mine = cookieOf(await login());
    const newPin = temporaryPin === '4071' ? '4072' : '4071';

    const choose = () => app.post('/api/me/pin/choose', { newPin }, { cookie: mine });
    expect((await choose()).status).toBe(200);

    expect(await codeOf(await choose())).toBe('state_changed');
    expect((await app.request('/api/me', { headers: { cookie: other } })).status).toBe(401);
    const me = await app.request('/api/me', { headers: { cookie: mine } });
    expect((await me.json<Me>()).mustChoosePin).toBe(false);
    expect(await codeOf(await login())).toBe('pin_incorrect');
    expect((await login(newPin)).status).toBe(200);
  });

  it('of two at once with one session, only one wins', async () => {
    const { login, app } = await redeemed();
    const cookie = cookieOf(await login());
    const choose = (newPin: string) => app.post('/api/me/pin/choose', { newPin }, { cookie });

    const responses = await Promise.all([choose('4071'), choose('6284')]);

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
    const winner = responses[0]?.status === 200 ? '4071' : '6284';
    expect((await login(winner)).status).toBe(200);
  });
});
