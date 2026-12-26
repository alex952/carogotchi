/**
 * Inserts invented Families and Members beside a Clan that the operator has already bootstrapped
 * (E01-REQ-151), and prints once the codes and PINs to enter with.
 *
 *   pnpm seed:invented --local
 *   AUTH_PEPPER=… pnpm seed:invented --env preview --remote
 *
 * Any other target is refused: production must never hold invented data. `AUTH_PEPPER` must be the
 * one of the Worker, or the codes and PINs will not work; `--local` reads it from `.dev.vars`.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { unstable_readConfig as readConfig } from 'wrangler';
import {
  createPepperedCrypto,
  newFamilyCode,
  newPinSalt,
  newTemporaryPin,
} from '../src/features/clan/crypto.ts';
import { formatFamilyCode } from '../src/features/clan/family-code.ts';
import { nameKey } from '../src/features/clan/names.ts';

const API = path.resolve(import.meta.dirname, '..');
const PREVIEW_DATABASE = 'caromagotchi-preview';

const FAMILIES = [
  { name: 'Los Pinos', members: ['Pina', 'Brote', 'Semilla'] },
  { name: 'Los Robles', members: ['Bellota', 'Corteza', 'Musgo'] },
];
/** They join the Family of the Clan admin, so that its profile list has more than one. */
const NEIGHBOURS = ['Nube', 'Brisa'];

type Value = string | number;

const target = process.argv.slice(2).join(' ');
if (target !== '--local' && target !== '--env preview --remote') {
  fail("only '--local' or '--env preview --remote' can receive invented data.");
}
if (target !== '--local') requirePreviewDatabase();
const authPepper = readPepper();

const [admin] = query(
  "SELECT family_id, clan_id FROM members JOIN families ON families.id = family_id WHERE role = 'clan_admin'",
);
if (!admin) fail('there is no Clan yet. Call POST /api/operator/bootstrap first.');
const names = FAMILIES.map(({ name }) => literal(name));
if (query(`SELECT id FROM families WHERE name IN (${names})`).length > 0) {
  fail('the invented Families are already there.');
}

const peppered = createPepperedCrypto(authPepper);
const now = Date.now();
const statements: string[] = [];
const credentials: Array<Record<'family' | 'code' | 'member' | 'pin', string>> = [];

for (const { name, members } of FAMILIES) {
  const familyId = crypto.randomUUID();
  const code = newFamilyCode();
  insert('families', {
    id: familyId,
    clan_id: admin.clan_id as string,
    name,
    name_key: nameKey(name),
    created_at: now,
    version: 1,
  });
  insert('family_codes', {
    id: crypto.randomUUID(),
    family_id: familyId,
    code_hmac: await peppered.hashFamilyCode(code),
    status: 'active',
    created_at: now,
    version: 1,
  });
  // The first Member of each Family administers it.
  for (const [index, member] of members.entries()) {
    const role = index === 0 ? 'family_admin' : 'member';
    const pin = await insertMember(familyId, member, role, index);
    credentials.push({ family: name, code: formatFamilyCode(code), member, pin });
  }
}
for (const [index, member] of NEIGHBOURS.entries()) {
  const pin = await insertMember(admin.family_id as string, member, 'member', index);
  credentials.push({ family: '(the admin one)', code: '(its own)', member, pin });
}

query(statements.join(' '));
console.table(credentials);

async function insertMember(familyId: string, name: string, role: string, index: number) {
  const id = crypto.randomUUID();
  const salt = newPinSalt();
  const pin = newTemporaryPin();
  insert('members', {
    id,
    family_id: familyId,
    display_name: name,
    display_name_key: nameKey(name),
    avatar_id: `avatar-${index + 2}`,
    role,
    status: 'active',
    pin_salt: salt,
    pin_hmac: await peppered.hashPin({ memberId: id, salt, pin }),
    pin_temporary: 0,
    // One after another, because the profile list follows this order.
    created_at: now + index,
    version: 1,
  });
  return pin;
}

function insert(table: string, row: Record<string, Value>): void {
  const values = Object.values(row).map(literal);
  statements.push(`INSERT INTO ${table} (${Object.keys(row)}) VALUES (${values});`);
}

/** Only for the values of this file: Wrangler takes no bound parameters. */
function literal(value: Value): string {
  return typeof value === 'number' ? String(value) : `'${value.replaceAll("'", "''")}'`;
}

function query(sql: string): Array<Record<string, unknown>> {
  const output = wrangler(
    'd1',
    'execute',
    'DB',
    '--yes',
    '--json',
    ...target.split(' '),
    '--command',
    sql,
  );
  return JSON.parse(output)[0].results;
}

function wrangler(...args: string[]): string {
  return execFileSync(path.join(API, 'node_modules/.bin/wrangler'), args, {
    cwd: API,
    encoding: 'utf8',
  });
}

function readPepper(): string {
  const pepper =
    target === '--local'
      ? /^AUTH_PEPPER=(\S+)$/m.exec(readFileSync(path.join(API, '.dev.vars'), 'utf8'))?.[1]
      : process.env.AUTH_PEPPER;
  if (!pepper || !/^[0-9a-f]{64}$/i.test(pepper)) {
    fail('AUTH_PEPPER must hold the 64 hexadecimal characters of the Worker.');
  }
  return pepper;
}

/** The configured id decides which database is written, so its real name is asked for. */
function requirePreviewDatabase(): void {
  const { d1_databases } = readConfig({ config: path.join(API, 'wrangler.jsonc'), env: 'preview' });
  const id = d1_databases.find(({ binding }) => binding === 'DB')?.database_id;
  const databases: Array<{ uuid: string; name: string }> = JSON.parse(
    wrangler('d1', 'list', '--json'),
  );
  const name = databases.find(({ uuid }) => uuid === id)?.name;
  if (name !== PREVIEW_DATABASE) fail(`the database is '${name}', not '${PREVIEW_DATABASE}'.`);
}

function fail(reason: string): never {
  console.error(`Refused: ${reason}`);
  process.exit(1);
}
