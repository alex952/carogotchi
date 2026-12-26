/** What the tests of story 1.4 share. Every number comes from the design, not from the code. */
import { pinIncorrectDetailsSchema, pinLockedDetailsSchema } from '@caromagotchi/contracts/auth';
import { expect } from 'vitest';
import { type Browser, newBrowser, setCookies } from './browser';
import type { TestClock } from './clock';
import { testEnv } from './env';
import { expectEnvelope } from './envelope';
import { rowById, rows } from './inspect';
import { seedMember } from './seed';
import { login, pinOtherThan, seedWorld, withPass } from './world';

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;

export type Role = 'member' | 'family_admin' | 'clan_admin';

/** AD-13: what the failure number `failures` in a row starts. `null` is nothing. */
export function consequenceOf(role: Role, failures: number): { wait: number } | 'block' | null {
  if (failures < 5) return null;
  if (failures === 5) return { wait: 15 * MINUTE };
  if (failures < 10) return { wait: 60 * MINUTE };
  return role === 'clan_admin' ? { wait: 24 * HOUR } : 'block';
}

/**
 * Fails the PIN `times` times in a row from a profile without failures, and moves the clock past
 * the wait of every failure but the last. Returns the answer to each one; the clock stays at the
 * instant of the last.
 */
export async function failPin(
  browser: Browser,
  member: { id: string; role: Role },
  pin: string,
  times: number,
): Promise<Response[]> {
  const responses: Response[] = [];
  for (let failures = 1; failures <= times; failures += 1) {
    responses.push(await login(browser, member.id, pinOtherThan(pin)));
    const consequence = consequenceOf(member.role, failures);
    if (failures === times || consequence === null || consequence === 'block') continue;
    clockOf(browser).advance(consequence.wait);
  }
  return responses;
}

export const clockOf = (browser: Browser): TestClock => browser.app.clock;

export interface SecurityEventRow {
  id: string;
  type: string;
  member_id: string | null;
  family_id: string | null;
  device_pass_id: string | null;
  occurred_at: number;
}

/** Oldest first; those of the same instant, by type. */
export async function securityEvents(): Promise<SecurityEventRow[]> {
  const { results } = await testEnv.DB.prepare(
    'SELECT * FROM security_events ORDER BY occurred_at, type',
  ).all<SecurityEventRow>();
  return results;
}

/** Which Members entered with which pass, and when they last did. */
export const devicePassMembers = () => rows('device_pass_members');

/** As if the Member had entered with that pass at `lastEnteredAt`. */
export async function seedEntry(devicePassId: string, memberId: string, lastEnteredAt: number) {
  await testEnv.DB.prepare(
    'INSERT INTO device_pass_members (device_pass_id, member_id, last_entered_at) VALUES (?, ?, ?)',
  )
    .bind(devicePassId, memberId, lastEnteredAt)
    .run();
}

export const ROLES: readonly Role[] = ['member', 'family_admin', 'clan_admin'];

/** A new world and a phone with a pass, at the PIN screen of a profile of that role. */
export async function atPinScreenOf(role: Role = 'member') {
  const world = await seedWorld();
  const phone = newBrowser();
  const pass = await withPass(phone, world.familyA.id, world.codeA.id);
  const seeded =
    role === 'member'
      ? world.kid
      : role === 'clan_admin'
        ? world.admin
        : await seedMember(world.familyA.id, { name: 'Tutora', role });
  return { world, phone, pass, target: { id: seeded.id, role, familyId: world.familyA.id } };
}

/** What a Member row says about the lock (E01-REQ-28 to 32). */
export async function lockState(memberId: string) {
  const row = await rowById('members', memberId);
  return { count: row?.pin_failed_count, lockedUntil: row?.pin_locked_until };
}

/** 401 `pin_incorrect` without `details` (E01-REQ-86). */
export async function expectIncorrect(response: Response, message = 'pin_incorrect') {
  const { error } = await expectEnvelope(response, 401, 'pin_incorrect');
  expect(error.details, `${message}: no details`).toBeUndefined();
}

/**
 * How many attempts the answer to the failure number `failures` in a row announces (E01-REQ-152):
 * two after the third and one after the fourth. `null` is that it says nothing.
 */
export const attemptsLeftAt = (failures: number): 1 | 2 | null =>
  failures === 3 ? 2 : failures === 4 ? 1 : null;

/** 401 `pin_incorrect` whose `details` are exactly `attemptsLeft` (E01-REQ-152). */
export async function expectWarned(response: Response, attemptsLeft: 1 | 2, message = 'warned') {
  const { error } = await expectEnvelope(response, 401, 'pin_incorrect');
  expect(pinIncorrectDetailsSchema.parse(error.details), message).toEqual({ attemptsLeft });
}

/** The wrong PIN that is failure number `failures` in a row and starts no wait. */
export async function expectWrongPin(response: Response, failures: number, message?: string) {
  const attemptsLeft = attemptsLeftAt(failures);
  if (attemptsLeft === null) await expectIncorrect(response, message);
  else await expectWarned(response, attemptsLeft, message);
}

/** 423 `pin_locked` with a wait of exactly `seconds` left (E01-REQ-87). */
export async function expectWait(response: Response, seconds: number) {
  const { error } = await expectEnvelope(response, 423, 'pin_locked');
  expect(pinLockedDetailsSchema.parse(error.details)).toEqual({
    reason: 'wait',
    retryAfterSeconds: seconds,
  });
}

/** 423 `pin_locked` until somebody resets the PIN (E01-REQ-87). */
export async function expectBlocked(response: Response, resetBy: 'family' | 'clan') {
  const { error } = await expectEnvelope(response, 423, 'pin_locked');
  expect(pinLockedDetailsSchema.parse(error.details)).toEqual({ reason: 'reset', resetBy });
}

/**
 * Everything a client can tell from an answer, without what differs between any two requests: the
 * `requestId` and the value of a renewed pass cookie, which does not change.
 */
export async function visibleAnswer(response: Response) {
  const text = await response.text();
  return {
    status: response.status,
    body: text.replace(/"requestId":"[^"]*"/, '"requestId":"-"'),
    headers: [...response.headers].filter(([name]) => !['date', 'set-cookie'].includes(name)),
    cookies: setCookies(response),
  };
}

/** The error code of an answer, or `ok`. */
export async function outcome(response: Response): Promise<string> {
  if (response.ok) return 'ok';
  const body = (await response.clone().json()) as { error: { code: string } };
  return body.error.code;
}
