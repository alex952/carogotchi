/** What the tests of story 1.7 share: sessions past a limit, and sessions that somebody closed. */
import { unauthenticatedDetailsSchema } from '@caromagotchi/contracts/auth';
import { errorEnvelopeSchema } from '@caromagotchi/contracts/errors';
import { expect } from 'vitest';
import { newBrowser, SESSION } from './browser';
import { TEST_NOW } from './clock';
import { testEnv } from './env';
import { expectEnvelope } from './envelope';
import { MINUTE, seedEntry, visibleAnswer } from './pin-session';
import { seedSession } from './seed';
import { DAY, seedWorld, withPass } from './world';

/** The limits of a session (AD-14), each one passed by an instant at `TEST_NOW`. */
const PAST = {
  /** Personal device, 91 days without use. */
  unused: { createdAt: TEST_NOW - 100 * DAY, lastUsedAt: TEST_NOW - 91 * DAY },
  /** Used just now, but opened 366 days ago. */
  age: { createdAt: TEST_NOW - 366 * DAY, lastUsedAt: TEST_NOW },
  /** Shared device, 31 minutes without use. */
  shared: { createdAt: TEST_NOW - DAY, lastUsedAt: TEST_NOW - 31 * MINUTE },
} as const;

export type SessionLimit = keyof typeof PAST;

export const SESSION_LIMITS = Object.keys(PAST) as SessionLimit[];

/**
 * A new world, and a phone of the kid of the first Family whose session exists and is already past
 * that limit. The clock does not have to move. The phone also holds a valid pass.
 */
export async function sessionPast(limit: SessionLimit) {
  const world = await seedWorld();
  const phone = newBrowser();
  const pass = await withPass(phone, world.familyA.id, world.codeA.id);
  const times = PAST[limit];
  const session = await seedSession(world.kid.id, pass.id, times);
  phone.jar.set(SESSION, session.token);
  await seedEntry(pass.id, world.kid.id, times.lastUsedAt);
  if (limit === 'shared') await seedEntry(pass.id, world.admin.id, times.lastUsedAt);
  return { world, phone, pass, session };
}

/**
 * Closes a session as every command that closes one does: its row goes away and the browser keeps
 * the cookie. It stands for the commands whose routes come later (change of role, reset by an
 * administrator, closing the sessions of a Family) and for the weekly clean-up.
 */
export async function closeSession(sessionId: string): Promise<void> {
  await testEnv.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(sessionId).run();
}

/**
 * The whole answer of an error without `details`, byte for byte as before story 1.7. The
 * `requestId` is the only thing that differs between two of them.
 */
export async function expectBare(response: Response, status: number, code: string, where = code) {
  await expectEnvelope(response.clone(), status, code);
  const { body, cookies } = await visibleAnswer(response);
  expect(body, where).toBe(`{"error":{"code":"${code}","requestId":"-"}}`);
  return cookies;
}

/** 401 `unauthenticated` whose `details` are exactly the reason `expired` (E01-REQ-161). */
export async function expectExpiredReason(response: Response, where = 'expired') {
  const { error } = await expectEnvelope(response.clone(), 401, 'unauthenticated');
  errorEnvelopeSchema.parse(await response.json());
  expect(Object.keys(error).sort(), where).toEqual(['code', 'details', 'requestId']);
  expect(unauthenticatedDetailsSchema.parse(error.details), where).toEqual({ reason: 'expired' });
}
