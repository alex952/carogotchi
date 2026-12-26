/**
 * A caller that sends its body late cannot choose the instant of its request: the time of AD-30 is
 * the one at which the request is complete.
 */
import { emptySchema } from '@caromagotchi/contracts/clan';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp, ORIGIN } from '../support/app';
import { Browser } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { rowById } from '../support/inspect';
import {
  atPinScreenOf,
  clockOf,
  consequenceOf,
  expectWait,
  failPin,
  HOUR,
  lockState,
  MINUTE,
  outcome,
  SECOND,
  securityEvents,
  seedEntry,
} from '../support/pin-session';
import type { Route } from '../support/seams';
import { login, OTHER_PIN, PIN, seedWorld, withPass, withSession } from '../support/world';

beforeEach(resetDatabase);
afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * Sends the headers with the cookies of `browser`, and returns once the server waits for the body.
 * `finish` sends it and gives the answer, whose cookies are not kept.
 */
async function stalledPost(browser: Browser, path: string, body: unknown) {
  const awaited = Promise.withResolvers<void>();
  const released = Promise.withResolvers<void>();
  const stream = new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        awaited.resolve();
        await released.promise;
        controller.enqueue(new TextEncoder().encode(JSON.stringify(body)));
        controller.close();
      },
    },
    // Nothing is asked of the stream until the server reads it.
    { highWaterMark: 0 },
  );
  const answer = browser.app.request(path, {
    method: 'POST',
    headers: {
      origin: ORIGIN,
      'content-type': 'application/json',
      cookie: [...browser.jar].map(([name, value]) => `${name}=${value}`).join('; '),
    },
    body: stream,
  });
  await awaited.promise;
  return {
    finish: () => {
      released.resolve();
      return answer;
    },
  };
}

const stalledLogin = (browser: Browser, memberId: string, pin: string) =>
  stalledPost(browser, '/api/session/login', { memberId, pin });

describe('a login whose body arrives late', () => {
  it('E01-REQ-28, AD-30: starts its wait when it is complete, not when it was opened', async () => {
    const { phone, target } = await atPinScreenOf();
    await failPin(phone, target, PIN, 4);

    const late = await stalledLogin(phone, target.id, OTHER_PIN);
    clockOf(phone).advance(75 * SECOND);
    const response = await late.finish();

    await expectWait(response, 900);
    const completed = TEST_NOW + 75 * SECOND;
    expect((await lockState(target.id)).lockedUntil).toBe(completed + 15 * MINUTE);
    expect((await securityEvents()).map((e) => e.occurred_at)).toEqual([completed]);
    await expectWait(await login(phone, target.id, PIN), 900);
  });

  it('E01-REQ-28, E01-REQ-32, AD-30: nine opened hours apart and completed together are nine attempts of one instant', async () => {
    const { world, phone, target } = await atPinScreenOf();
    const owner = new Browser(phone.app);
    await withPass(owner, world.familyA.id, world.codeA.id);
    // Each one opens when the wait of the one before would be over.
    const late: Awaited<ReturnType<typeof stalledLogin>>[] = [];
    for (let failure = 1; failure <= 9; failure += 1) {
      late.push(await stalledLogin(phone, target.id, OTHER_PIN));
      const consequence = consequenceOf(target.role, failure);
      clockOf(phone).advance(consequence && consequence !== 'block' ? consequence.wait : SECOND);
    }
    expect((await login(owner, target.id, PIN)).status).toBe(200);
    const verify = vi.spyOn(crypto.subtle, 'verify');

    const outcomes: string[] = [];
    for (const { finish } of late) outcomes.push(await outcome(await finish()));

    expect(outcomes).toEqual([
      ...Array<string>(4).fill('pin_incorrect'),
      ...Array<string>(5).fill('pin_locked'),
    ]);
    expect(verify, 'only five PINs are evaluated').toHaveBeenCalledTimes(5);
    expect(await lockState(target.id)).toEqual({
      count: 5,
      lockedUntil: clockOf(phone).now() + 15 * MINUTE,
    });
  });
});

describe('an administration action whose body arrives late', () => {
  async function setUp() {
    const handler = vi.fn(() => ({ body: { ok: true } }));
    const route: Route = {
      method: 'POST',
      path: '/api/test/admin',
      action: 'families.create',
      schema: emptySchema,
      handler,
    };
    const world = await seedWorld();
    const tablet = new Browser(buildApp({ routes: [route] }));
    const { pass, session } = await withSession(tablet, world.admin, world.codeA.id);
    return { world, tablet, pass, session, handler };
  }

  it('E01-REQ-54, AD-30: does not outrun the 30 minutes of a shared device', async () => {
    const { world, tablet, pass, session, handler } = await setUp();
    await seedEntry(pass.id, world.admin.id, TEST_NOW);
    await seedEntry(pass.id, world.kid.id, TEST_NOW);

    const late = await stalledPost(tablet, '/api/test/admin', {});
    clockOf(tablet).advance(5 * HOUR);

    await expectEnvelope(await late.finish(), 401, 'unauthenticated');
    expect(handler).not.toHaveBeenCalled();
    expect((await rowById('sessions', session.id))?.last_used_at, 'not renewed').toBe(TEST_NOW);
  });

  it('E01-REQ-62, AD-30: does not outrun the 10 minutes of a recent PIN', async () => {
    const { tablet, handler } = await setUp();

    const late = await stalledPost(tablet, '/api/test/admin', {});
    clockOf(tablet).advance(10 * MINUTE + 1);

    await expectEnvelope(await late.finish(), 403, 'pin_required');
    expect(handler).not.toHaveBeenCalled();
  });
});
