/**
 * Reads stored state, and recomputes the constructions of AD-27 without using the
 * implementation, so that what D1 holds is checked against the design.
 */
import { TABLES } from './database';
import { testEnv } from './env';
import { TEST_SECRETS } from './secrets';

export type Row = Record<string, string | number | null>;

export async function rows(table: string): Promise<Row[]> {
  const result = await testEnv.DB.prepare(`SELECT * FROM ${table} ORDER BY 1, 2`).all<Row>();
  return result.results;
}

export async function onlyRow(table: string): Promise<Row> {
  const found = await rows(table);
  if (found.length !== 1) throw new Error(`expected one row in ${table}, found ${found.length}`);
  return found[0] as Row;
}

export async function rowById(table: string, id: string): Promise<Row | undefined> {
  return (await rows(table)).find((row) => row.id === id);
}

/** Every domain row, to prove that a denied command wrote nothing. */
export async function snapshot(): Promise<Record<string, Row[]>> {
  const entries = await Promise.all(TABLES.map(async (t) => [t, await rows(t)] as const));
  return Object.fromEntries(entries);
}

/**
 * The same snapshot without the `version` of the passes. Step 7 of "Orden de una petición" renews
 * the pass of every authorised request, whatever the command then answers, and AD-25 says that each
 * request changes that `version`. Only for requests that `authorise` accepts: a denied one stops at
 * step 6 and must leave `snapshot()` identical.
 */
export async function snapshotExceptPassRenewal(): Promise<Record<string, Row[]>> {
  const all = await snapshot();
  const passes = (all.device_passes ?? []).map(({ version: _renewed, ...rest }) => rest);
  return { ...all, device_passes: passes };
}

/**
 * The same for a request with a session: step 7 renews it too, and AD-25 says that each request
 * changes the `version` of `sessions` and of `device_passes`. Every other column still counts.
 */
export async function snapshotExceptRenewal(): Promise<Record<string, Row[]>> {
  const all = await snapshotExceptPassRenewal();
  const sessions = (all.sessions ?? []).map(({ version: _renewed, ...rest }) => rest);
  return { ...all, sessions };
}

/** Every value of every table of the database, whatever a migration added. */
export async function everyStoredValue(): Promise<string[]> {
  const tables = await testEnv.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_cf%' ESCAPE '\\' AND name NOT LIKE 'sqlite%'",
  ).all<{ name: string }>();
  const values: string[] = [];
  for (const { name } of tables.results) {
    const found = await testEnv.DB.prepare(`SELECT * FROM "${name}"`).all<Row>();
    for (const row of found.results) values.push(...Object.values(row).map(String));
  }
  return values;
}

export async function update(table: string, id: string, values: Row): Promise<void> {
  const columns = Object.keys(values);
  await testEnv.DB.prepare(`UPDATE ${table} SET ${columns.map((c) => `${c} = ?`)} WHERE id = ?`)
    .bind(...Object.values(values), id)
    .run();
}

const hex = (bytes: ArrayBuffer) =>
  [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

const utf8 = (text: string) => new TextEncoder().encode(text);

async function hmac(message: string): Promise<string> {
  const pepper = Uint8Array.from(TEST_SECRETS.AUTH_PEPPER.match(/../g) ?? [], (b) =>
    Number.parseInt(b, 16),
  );
  const key = await crypto.subtle.importKey(
    'raw',
    pepper,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return hex(await crypto.subtle.sign('HMAC', key, utf8(message)));
}

export const expectedCodeHmac = (code: string) => hmac(`code:v1:${code.replaceAll('-', '')}`);

export const expectedPinHmac = (memberId: string, salt: string, pin: string) =>
  hmac(`pin:v1:${memberId}${salt}${pin}`);

export const sha256 = async (text: string) =>
  hex(await crypto.subtle.digest('SHA-256', utf8(text)));
