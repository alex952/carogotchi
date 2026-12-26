/** The limit per IP address: who is limited, by which key, and before what (E01-REQ-33). */
import { rateLimitedDetailsSchema } from '@caromagotchi/contracts/auth';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLIENT_HEADER, operatorHeaders } from '../support/app';
import { newBrowser, setCookies } from '../support/browser';
import { resetDatabase } from '../support/database';
import { callWorker, testEnv } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { everyStoredValue, snapshot, update } from '../support/inspect';
import { atPinScreenOf, failPin, lockState, visibleAnswer } from '../support/pin-session';
import {
  AN_UNKNOWN_ID,
  CODE_A,
  login,
  OTHER_PIN,
  PIN,
  seedWorld,
  withPass,
  withSession,
} from '../support/world';

beforeEach(resetDatabase);
afterEach(() => {
  vi.restoreAllMocks();
});

async function expectLimited(response: Response) {
  const { error } = await expectEnvelope(response, 429, 'rate_limited');
  expect(rateLimitedDetailsSchema.parse(error.details)).toEqual({ retryAfterSeconds: 60 });
}

const redeem = (browser: ReturnType<typeof newBrowser>, code: unknown, client?: string) =>
  browser.post('/api/device-pass/redeem', { code }, client ? { [CLIENT_HEADER]: client } : {});

describe('which requests are limited', () => {
  it('E01-REQ-33: redeem and login count one key for each client, the same for both', async () => {
    const { world, phone } = await atPinScreenOf();
    const headers = { [CLIENT_HEADER]: 'client-a' };

    await redeem(phone, 'ZZZZZZZZZZ', 'client-a');
    await phone.post('/api/session/login', { memberId: world.kid.id, pin: PIN }, headers);

    expect(phone.app.limiter.keys).toHaveLength(2);
    expect(new Set(phone.app.limiter.keys).size, 'one counter for both').toBe(1);
    await redeem(phone, 'ZZZZZZZZZZ', 'client-b');
    expect(phone.app.limiter.keys[2]).not.toBe(phone.app.limiter.keys[0]);
  });

  it('E01-REQ-33: a refused client is refused and another one is not', async () => {
    const { world, phone } = await atPinScreenOf();
    phone.app.limiter.refused.add('client-a');
    const body = { memberId: world.kid.id, pin: PIN };

    await expectLimited(
      await phone.post('/api/session/login', body, { [CLIENT_HEADER]: 'client-a' }),
    );
    await expectLimited(await redeem(phone, CODE_A, 'client-a'));
    const other = await phone.post('/api/session/login', body, { [CLIENT_HEADER]: 'client-b' });
    expect(other.status).toBe(200);
  });

  it('E01-REQ-33: no other route is limited, even while the limiter refuses everybody', async () => {
    const world = await seedWorld();
    await update('members', world.kid.id, { pin_temporary: 1 });
    const phone = newBrowser();
    await withSession(phone, world.kid, world.codeA.id);
    phone.app.limiter.allow = false;

    const answers = [
      await phone.get('/api/health'),
      await phone.get('/api/me'),
      await phone.get('/api/profiles'),
      await phone.post('/api/me/pin/choose', { newPin: OTHER_PIN }),
      await phone.post('/api/session/logout'),
      await phone.post('/api/operator/reset-clan-admin', {}, operatorHeaders()),
    ];

    expect(answers.map((a) => a.status)).toEqual([200, 200, 200, 200, 200, 200]);
    expect(phone.app.limiter.keys).toEqual([]);
  });

  it('E01-REQ-33: a request from another origin is forbidden and does not count', async () => {
    const { world, phone } = await atPinScreenOf();
    phone.app.limiter.allow = false;

    const response = await phone.post(
      '/api/session/login',
      { memberId: world.kid.id, pin: PIN },
      { origin: 'https://elsewhere.example' },
    );

    await expectEnvelope(response, 403, 'forbidden');
    expect(phone.app.limiter.keys).toEqual([]);
  });
});

describe('a limited request', () => {
  it('E01-REQ-33, E01-REQ-31: counts no PIN attempt and says nothing about the profile', async () => {
    const { world, phone, target } = await atPinScreenOf();
    await failPin(phone, target, PIN, 4);
    phone.app.limiter.allow = false;
    const before = await snapshot();
    const verify = vi.spyOn(crypto.subtle, 'verify');

    const answers: Awaited<ReturnType<typeof visibleAnswer>>[] = [];
    for (const [memberId, pin] of [
      [target.id, PIN],
      [target.id, OTHER_PIN],
      [world.other.id, PIN],
      [AN_UNKNOWN_ID, PIN],
    ] as const) {
      const response = await login(phone, memberId, pin);
      await expectLimited(response.clone());
      expect(setCookies(response)).toEqual([]);
      answers.push(await visibleAnswer(response));
    }

    expect(answers).toEqual(answers.map(() => answers[0]));
    expect(verify).not.toHaveBeenCalled();
    expect(await snapshot()).toEqual(before);
    expect((await lockState(target.id)).count).toBe(4);
  });

  it('E01-REQ-33: comes before a locked answer', async () => {
    const { phone, target } = await atPinScreenOf();
    await failPin(phone, target, PIN, 5);
    phone.app.limiter.allow = false;

    await expectLimited(await login(phone, target.id, PIN));
  });

  it('E01-REQ-33: comes before the body and the pass, on both routes', async () => {
    const stranger = newBrowser();
    stranger.app.limiter.allow = false;

    await expectLimited(await stranger.post('/api/session/login', { nonsense: true }));
    await expectLimited(await stranger.post('/api/device-pass/redeem', { nonsense: true }));
    await expectLimited(await login(stranger, AN_UNKNOWN_ID, PIN));
    await expectLimited(await redeem(stranger, CODE_A));
  });

  it('E01-REQ-33: a valid code grants no pass while limited', async () => {
    await seedWorld();
    const phone = newBrowser();
    phone.app.limiter.allow = false;
    const before = await snapshot();

    const response = await redeem(phone, CODE_A);

    await expectLimited(response.clone());
    expect(setCookies(response)).toEqual([]);
    expect(await snapshot()).toEqual(before);
  });
});

describe('a limiter that fails', () => {
  it('E01-REQ-33: lets nobody through: 500, and nothing is counted, checked or stored', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { phone, target } = await atPinScreenOf();
    vi.spyOn(phone.app.limiter, 'limit').mockRejectedValue(new Error('invented failure'));
    const before = await snapshot();
    const verify = vi.spyOn(crypto.subtle, 'verify');

    for (const response of [
      await login(phone, target.id, PIN),
      await login(phone, target.id, OTHER_PIN),
      await redeem(phone, CODE_A),
    ]) {
      await expectEnvelope(response.clone(), 500, 'internal');
      expect(setCookies(response)).toEqual([]);
    }

    expect(verify).not.toHaveBeenCalled();
    expect(await snapshot()).toEqual(before);
  });
});

/**
 * The real Worker with the local simulation of the Cloudflare binding, which counts in fixed
 * minutes of the machine. 121 requests always put 61 in one of them if they take under a minute.
 */
describe('the client key of the Worker', () => {
  const invented = () => crypto.randomUUID().replaceAll('-', '');
  const group = (hex: string, at: number) => hex.slice(at, at + 4);
  /** An invented /64 prefix of the documentation range. */
  const prefix = () => {
    const hex = invented();
    return `2001:db8:${group(hex, 0)}:${group(hex, 4)}`;
  };

  const send = (address: string, forwarded: Record<string, string> = {}) =>
    callWorker('/api/session/login', {
      method: 'POST',
      headers: {
        origin: testEnv.PUBLIC_ORIGIN,
        'content-type': 'application/json',
        'CF-Connecting-IP': address,
        ...forwarded,
      },
      // Invalid on purpose: the limit comes before the schema, so this is cheap.
      body: '{}',
    });

  async function sendUntilLimited(
    address: (i: number) => string,
    forwarded?: (i: number) => Record<string, string>,
  ) {
    for (let i = 0; i < 121; i += 1) {
      const response = await send(address(i), forwarded?.(i));
      if (response.status === 429) return { response, sent: i + 1 };
      await response.arrayBuffer();
    }
    return undefined;
  }

  it('E01-REQ-33: limits one IPv4 address after 60 requests and leaves its neighbour alone', async () => {
    const random = Number.parseInt(invented().slice(0, 2), 16) % 250;
    const address = `203.0.113.${random}`;

    const limited = await sendUntilLimited(() => address);

    expect(limited, 'the address is never limited').toBeDefined();
    expect(limited?.sent).toBeGreaterThan(60);
    await expectLimited(limited?.response as Response);
    const neighbour = await send(`203.0.113.${random + 1}`);
    await expectEnvelope(neighbour, 422, 'validation_failed');
    // Written as IPv6 it is still that one address, not a /64 that every IPv4 address shares.
    await expectLimited(await send(`::ffff:${address}`));
    const mapped = await send(`::ffff:203.0.113.${random + 1}`);
    await expectEnvelope(mapped, 422, 'validation_failed');
  }, 60_000);

  it('E01-REQ-33: limits an IPv6 /64 as one client, however the host part changes', async () => {
    const network = prefix();

    const limited = await sendUntilLimited((i) => `${network}::${(i + 1).toString(16)}`);

    expect(limited, 'addresses of one /64 are never limited together').toBeDefined();
    expect(limited?.sent).toBeGreaterThan(60);
    // Other spellings of the same /64.
    await expectLimited(await send(`${network}:aaaa:bbbb:cccc:dddd`));
    await expectLimited(await send(`${network.toUpperCase().replace(':DB8:', ':0DB8:')}::1`));
    // The next /64 of the same /48 is another client.
    const [, , third, fourth = ''] = network.split(':');
    const sibling = (Number.parseInt(fourth, 16) ^ 1).toString(16);
    await expectEnvelope(await send(`2001:db8:${third}:${sibling}::1`), 422, 'validation_failed');
    await expectEnvelope(await send(`${prefix()}::1`), 422, 'validation_failed');
  }, 60_000);

  it('E01-REQ-33: a forwarded address that the client writes never changes who it is', async () => {
    const claiming = (address: string) => ({
      'X-Forwarded-For': address,
      'X-Real-IP': address,
      'True-Client-IP': address,
      Forwarded: `for="[${address}]"`,
    });
    const address = `${prefix()}::1`;

    const limited = await sendUntilLimited(
      () => address,
      () => claiming(`${prefix()}::1`),
    );

    expect(limited, 'a new forwarded address each time escapes the limit').toBeDefined();
    await expectLimited(await send(address, claiming(`${prefix()}::1`)));
    // Nor can anybody spend the requests of another client by claiming to be it.
    await expectEnvelope(await send(`${prefix()}::1`, claiming(address)), 422, 'validation_failed');
  }, 60_000);

  it('E01-REQ-33, E01-REQ-38: stores the address nowhere and logs it nowhere', async () => {
    const lines: string[] = [];
    for (const method of ['log', 'info', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
        lines.push(JSON.stringify(args));
      });
    }
    const { world, phone } = await atPinScreenOf();
    await withPass(phone, world.familyA.id, world.codeA.id);
    const headers = { [CLIENT_HEADER]: '198.51.100.77' };
    // Six failures, so that the security log has a row.
    for (let i = 0; i < 6; i += 1) {
      await phone.post('/api/session/login', { memberId: world.kid.id, pin: OTHER_PIN }, headers);
    }
    phone.app.limiter.allow = false;
    await phone.post('/api/session/login', { memberId: world.kid.id, pin: PIN }, headers);

    expect((await everyStoredValue()).join('\n')).not.toContain('198.51.100.77');
    expect(lines.join('\n')).not.toContain('198.51.100.77');
  });
});
