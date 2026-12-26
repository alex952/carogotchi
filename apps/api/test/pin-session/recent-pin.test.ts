/**
 * The recent PIN of an administration action (E01-REQ-62), on a test route with the action
 * `families.create`: the real ones arrive with story 1.2.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../support/app';
import { Browser, SESSION } from '../support/browser';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { update } from '../support/inspect';
import { clockOf, MINUTE, type Role } from '../support/pin-session';
import type { Route } from '../support/seams';
import { seedMember, seedSession } from '../support/seed';
import { login, OTHER_PIN, PIN, seedWorld, withPass } from '../support/world';

beforeEach(resetDatabase);

async function setUp(role: Role = 'clan_admin') {
  const handler = vi.fn(() => ({ body: { ok: true } }));
  const route: Route = {
    method: 'GET',
    path: '/api/test/admin',
    action: 'families.create',
    handler,
  };
  const world = await seedWorld();
  const member =
    role === 'clan_admin'
      ? world.admin
      : role === 'member'
        ? world.kid
        : await seedMember(world.familyA.id, { name: 'Tutora', role });
  const phone = new Browser(buildApp({ routes: [route] }));
  const pass = await withPass(phone, world.familyA.id, world.codeA.id);
  const act = () => phone.get('/api/test/admin');
  const sessionWith = async (pinVerifiedAt: number) => {
    const session = await seedSession(member.id, pass.id, { pinVerifiedAt });
    phone.jar.set(SESSION, session.token);
  };
  return { world, member, phone, act, handler, sessionWith };
}

async function expectPinRequired(response: Response) {
  const { error } = await expectEnvelope(response, 403, 'pin_required');
  expect(error.details).toBeUndefined();
}

describe('an administration action', () => {
  it.each([
    ['just written', 0],
    ['9 minutes old', 9 * MINUTE],
    ['exactly 10 minutes old', 10 * MINUTE],
  ])('E01-REQ-62: runs with a PIN %s', async (_name, age) => {
    const { act, handler, sessionWith } = await setUp();
    await sessionWith(TEST_NOW - age);

    expect((await act()).status).toBe(200);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['10 minutes and 1 ms old', 10 * MINUTE + 1],
    ['11 minutes old', 11 * MINUTE],
  ])('E01-REQ-62: answers pin_required with a PIN %s', async (_name, age) => {
    const { act, handler, sessionWith } = await setUp();
    await sessionWith(TEST_NOW - age);

    await expectPinRequired(await act());
    expect(handler).not.toHaveBeenCalled();
  });

  it('E01-REQ-62: a login counts as writing the PIN, and using the session does not', async () => {
    const { member, phone, act } = await setUp();
    expect((await login(phone, member.id, PIN)).status).toBe(200);

    for (let minute = 5; minute <= 10; minute += 5) {
      clockOf(phone).advance(5 * MINUTE);
      expect((await act()).status, `${minute} minutes after the PIN`).toBe(200);
    }
    clockOf(phone).advance(1);
    await expectPinRequired(await act());
    expect((await phone.get('/api/me')).status, 'the session goes on').toBe(200);

    expect((await login(phone, member.id, PIN)).status).toBe(200);
    expect((await act()).status).toBe(200);
  });

  it('E01-REQ-62: a wrong PIN does not count as writing it', async () => {
    const { member, phone, act, sessionWith } = await setUp();
    await sessionWith(TEST_NOW - 11 * MINUTE);

    await login(phone, member.id, OTHER_PIN);

    await expectPinRequired(await act());
  });

  it('E01-REQ-62: choosing a PIN counts as writing it', async () => {
    const { member, phone, act, sessionWith } = await setUp();
    await update('members', member.id, { pin_temporary: 1 });
    await sessionWith(TEST_NOW - 11 * MINUTE);
    // While the PIN is temporary the action is not allowed at all.
    await expectEnvelope(await act(), 403, 'forbidden');

    expect((await phone.post('/api/me/pin/choose', { newPin: OTHER_PIN })).status).toBe(200);

    expect((await act()).status).toBe(200);
  });

  it.each(['member', 'family_admin'] as const)(
    'E01-REQ-62: a %s is forbidden whatever the age of the PIN, never asked for it',
    async (role) => {
      const { act, handler, sessionWith } = await setUp(role);

      for (const age of [0, 11 * MINUTE]) {
        await sessionWith(TEST_NOW - age);
        await expectEnvelope(await act(), 403, 'forbidden');
      }
      expect(handler).not.toHaveBeenCalled();
    },
  );

  it('E01-REQ-62: without a session it is unauthenticated', async () => {
    const { act } = await setUp();

    await expectEnvelope(await act(), 401, 'unauthenticated');
  });

  it('E01-REQ-62, E01-REQ-34: an expired session is unauthenticated, not asked for its PIN', async () => {
    const { phone, act, sessionWith } = await setUp();
    await sessionWith(TEST_NOW);

    clockOf(phone).advance(91 * 24 * 60 * MINUTE);

    await expectEnvelope(await act(), 401, 'unauthenticated');
  });
});
