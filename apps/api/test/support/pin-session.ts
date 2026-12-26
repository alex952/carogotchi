/** What the tests of story 1.4 share. Every number comes from the design, not from the code. */
import type { Browser } from './browser';
import type { TestClock } from './clock';
import { testEnv } from './env';
import { rows } from './inspect';
import { login, pinOtherThan } from './world';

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
