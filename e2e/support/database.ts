/**
 * Reads and changes the local D1 of the dev server, to reach states that would take hours or many
 * attempts through the screens. Only for a local server: see the skip in the specs.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const API = path.resolve(import.meta.dirname, '../../apps/api');

function d1(command: string, ...flags: string[]): string {
  return execFileSync(
    path.join(API, 'node_modules/.bin/wrangler'),
    ['d1', 'execute', 'DB', '--local', ...flags, '--command', command],
    { cwd: API, encoding: 'utf8', stdio: 'pipe' },
  );
}

export function localSql(command: string): void {
  d1(command);
}

/** The first row of a query. */
export function localRow(query: string): Record<string, unknown> | undefined {
  return JSON.parse(d1(query, '--json'))[0]?.results[0];
}

/** The failures in a row that the server has counted for the clan admin. */
export const clanAdminFailures = () =>
  localRow("SELECT pin_failed_count FROM members WHERE role = 'clan_admin'")?.pin_failed_count;

const CLAN_ADMIN = "SELECT id FROM members WHERE role = 'clan_admin'";

/** The clan admin has `failedCount` failures and waits for `milliseconds` more. */
export function makeClanAdminWait(failedCount: number, milliseconds: number): void {
  localSql(
    `UPDATE members SET pin_failed_count = ${failedCount}, ` +
      `pin_locked_until = ${Date.now() + milliseconds} WHERE role = 'clan_admin'`,
  );
}

/** As if the wait of the clan admin had elapsed. */
export function endClanAdminWait(): void {
  localSql(`UPDATE members SET pin_locked_until = ${Date.now() - 1000} WHERE role = 'clan_admin'`);
}

/** As if the sessions of the clan admin had been unused for 91 days. */
export function expireClanAdminSessions(): void {
  const then = Date.now() - 91 * 86_400_000;
  localSql(`UPDATE sessions SET last_used_at = ${then} WHERE member_id IN (${CLAN_ADMIN})`);
}

/** As if somebody had closed the sessions of the clan admin: the browser keeps its cookie. */
export function closeClanAdminSessions(): void {
  localSql(`DELETE FROM sessions WHERE member_id IN (${CLAN_ADMIN})`);
}

/** Invented profiles of the clan admin's Family, blocked by ten failures. */
export const BLOCKED = {
  family: { name: 'Prueba Diez', role: 'member' },
  clan: { name: 'Prueba Jefa', role: 'family_admin' },
} as const;

export function removeBlockedProfiles(): void {
  const names = Object.values(BLOCKED)
    .map(({ name }) => `'${name}'`)
    .join(', ');
  const ids = `SELECT id FROM members WHERE display_name IN (${names})`;
  localSql(
    `DELETE FROM device_pass_members WHERE member_id IN (${ids}); ` +
      `DELETE FROM sessions WHERE member_id IN (${ids}); ` +
      `DELETE FROM members WHERE display_name IN (${names})`,
  );
}

/** Their PIN is never evaluated, so the stored hash is a filler. */
export function addBlockedProfiles(): void {
  removeBlockedProfiles();
  for (const { name, role } of Object.values(BLOCKED)) {
    localSql(
      'INSERT INTO members (id, family_id, display_name, display_name_key, avatar_id, role, ' +
        'status, pin_salt, pin_hmac, pin_temporary, pin_failed_count, created_at, version) ' +
        `SELECT '${crypto.randomUUID()}', family_id, '${name}', '${name.toLowerCase()}', ` +
        `'avatar-2', '${role}', 'active', '${'0'.repeat(32)}', '${'0'.repeat(64)}', 0, 10, ` +
        `${Date.now()}, 1 FROM members WHERE role = 'clan_admin'`,
    );
  }
}
