/**
 * Reads and changes the local D1 of the dev server, to reach states that would take hours or many
 * attempts through the screens. Only for a local server: see the skip in the specs.
 */
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import path from 'node:path';
import { localSecret } from './operator-token';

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
export const expireClanAdminSessions = () => expireSessions(CLAN_ADMIN);

function expireSessions(members: string): void {
  const then = Date.now() - 91 * 86_400_000;
  localSql(`UPDATE sessions SET last_used_at = ${then} WHERE member_id IN (${members})`);
}

/** As if somebody had closed the sessions of the clan admin: the browser keeps its cookie. */
export function closeClanAdminSessions(): void {
  localSql(`DELETE FROM sessions WHERE member_id IN (${CLAN_ADMIN})`);
}

/** As if the clan admin had written the PIN 11 minutes ago: administering asks for it again. */
export function makeClanAdminPinStale(): void {
  const then = Date.now() - 11 * 60_000;
  localSql(`UPDATE sessions SET pin_verified_at = ${then} WHERE member_id IN (${CLAN_ADMIN})`);
}

/** Removes an invented Family with all that hangs from it. Never the Family of the clan admin. */
export function removeFamily(name: string): void {
  const family =
    `SELECT id FROM families WHERE name_key = '${name.toLowerCase()}' ` +
    `AND id NOT IN (SELECT family_id FROM members WHERE role = 'clan_admin')`;
  const members = `SELECT id FROM members WHERE family_id IN (${family})`;
  const passes = `SELECT id FROM device_passes WHERE family_id IN (${family})`;
  const either = `member_id IN (${members}) OR device_pass_id IN (${passes})`;
  localSql(
    `DELETE FROM device_pass_members WHERE ${either}; ` +
      `DELETE FROM sessions WHERE ${either}; ` +
      `DELETE FROM device_passes WHERE family_id IN (${family}); ` +
      `DELETE FROM members WHERE family_id IN (${family}); ` +
      `DELETE FROM family_codes WHERE family_id IN (${family}); ` +
      `DELETE FROM families WHERE id IN (${family})`,
  );
}

/** An invented profile of the clan admin's Family that enters with a PIN of its own. */
export const NEIGHBOUR = { name: 'Prueba Ana', pin: '7392' };

export function removeNeighbour(): void {
  removeProfiles([NEIGHBOUR.name]);
}

/** Its PIN is stored as AD-27 says: an HMAC with the secret of the local Worker. */
export function addNeighbour(): void {
  removeNeighbour();
  const id = crypto.randomUUID();
  const salt = '0'.repeat(32);
  const pinHmac = createHmac('sha256', Buffer.from(localSecret('AUTH_PEPPER'), 'hex'))
    .update(`pin:v1:${id}${salt}${NEIGHBOUR.pin}`)
    .digest('hex');
  addProfile({ id, name: NEIGHBOUR.name, role: 'member', salt, pinHmac, failedCount: 0 });
}

/** As if the sessions of that profile had been unused for 91 days. */
export function expireNeighbourSessions(): void {
  expireSessions(`SELECT id FROM members WHERE display_name = '${NEIGHBOUR.name}'`);
}

/** Invented profiles of the clan admin's Family, blocked by ten failures. */
export const BLOCKED = {
  family: { name: 'Prueba Diez', role: 'member' },
  clan: { name: 'Prueba Jefa', role: 'family_admin' },
} as const;

export function removeBlockedProfiles(): void {
  removeProfiles(Object.values(BLOCKED).map(({ name }) => name));
}

export function removeProfiles(displayNames: string[]): void {
  const names = displayNames.map((name) => `'${name}'`).join(', ');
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
    const [salt, pinHmac] = ['0'.repeat(32), '0'.repeat(64)];
    addProfile({ id: crypto.randomUUID(), name, role, salt, pinHmac, failedCount: 10 });
  }
}

interface InventedProfile {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly salt: string;
  readonly pinHmac: string;
  readonly failedCount: number;
}

/** In the clan admin's Family, with a PIN that is not temporary. */
function addProfile({ id, name, role, salt, pinHmac, failedCount }: InventedProfile): void {
  localSql(
    'INSERT INTO members (id, family_id, display_name, display_name_key, avatar_id, role, ' +
      'status, pin_salt, pin_hmac, pin_temporary, pin_failed_count, created_at, version) ' +
      `SELECT '${id}', family_id, '${name}', '${name.toLowerCase()}', 'avatar-2', '${role}', ` +
      `'active', '${salt}', '${pinHmac}', 0, ${failedCount}, ${Date.now()}, 1 ` +
      "FROM members WHERE role = 'clan_admin'",
  );
}

const pepper = () => Buffer.from(localSecret('AUTH_PEPPER'), 'hex');

/** A Family of the Clan with an active code, for the tests of story 1.2. Remove it afterwards. */
export function addFamily(name: string, code: string): void {
  removeFamily(name);
  const id = crypto.randomUUID();
  const codeHmac = createHmac('sha256', pepper()).update(`code:v1:${code}`).digest('hex');
  localSql(
    'INSERT INTO families (id, clan_id, name, name_key, created_at, version) ' +
      `SELECT '${id}', id, '${name}', '${name.toLowerCase()}', ${Date.now()}, 1 FROM clans; ` +
      'INSERT INTO family_codes (id, family_id, code_hmac, status, created_at, version) ' +
      `VALUES ('${crypto.randomUUID()}', '${id}', '${codeHmac}', 'active', ${Date.now()}, 1)`,
  );
}

/** Invented Members of that Family who enter with `pin`, written with one command. */
export function addMembers(family: string, names: string[], pin: string): void {
  const rows = names.map((name) => {
    const id = crypto.randomUUID();
    const salt = '0'.repeat(32);
    const pinHmac = createHmac('sha256', pepper())
      .update(`pin:v1:${id}${salt}${pin}`)
      .digest('hex');
    return (
      'INSERT INTO members (id, family_id, display_name, display_name_key, avatar_id, role, ' +
      'status, pin_salt, pin_hmac, pin_temporary, pin_failed_count, created_at, version) ' +
      `SELECT '${id}', id, '${name}', '${name.toLowerCase()}', 'avatar-2', 'member', 'active', ` +
      `'${salt}', '${pinHmac}', 0, 0, ${Date.now()}, 1 ` +
      `FROM families WHERE name_key = '${family.toLowerCase()}'`
    );
  });
  localSql(rows.join('; '));
}

/** As the clan admin does when naming a family admin. The name must be of one Member only. */
export function makeFamilyAdmin(name: string): void {
  localSql(`UPDATE members SET role = 'family_admin' WHERE display_name = '${name}'`);
}
