/**
 * E01-REQ-151: the operator command `pnpm seed:invented`. It runs the real script in a copy of
 * `apps/api` in a temporary folder, because the script writes to the D1 beside it and the one of
 * this checkout belongs to whoever develops here.
 */
import { type SpawnSyncReturns, spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { unstable_startWorker as startWorker } from 'wrangler';
import { INVENTED_CLAN_NAME, INVENTED_FAMILY_NAMES } from '../support/invented-names';
import { parseJsonc, ROOT, read } from '../support/repo';
import { TEST_SECRETS } from '../support/secrets';

const ORIGIN = 'http://localhost:5173';
const API = path.join(ROOT, 'apps/api');
// Read, not written here: a person replaces it when the database of `preview` exists.
const PREVIEW_ID = parseJsonc<{
  env: { preview: { d1_databases: { database_id: string }[] } };
}>(read('apps/api/wrangler.jsonc')).env.preview.d1_databases[0]?.database_id;

let dir: string;
let api: string;

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'seed-invented-'));
  api = path.join(dir, 'api');
  for (const name of ['migrations', 'package.json', 'scripts', 'src', 'wrangler.jsonc']) {
    cpSync(path.join(API, name), path.join(api, name), { recursive: true });
  }
  // One link per package, so that a test can replace `.bin/wrangler` without touching the real one.
  mkdirSync(path.join(api, 'node_modules/.bin'), { recursive: true });
  for (const name of readdirSync(path.join(API, 'node_modules'))) {
    if (name.startsWith('.')) continue;
    symlinkSync(path.join(API, 'node_modules', name), path.join(api, 'node_modules', name));
  }
  symlinkSync(path.join(API, 'node_modules/.bin/wrangler'), wranglerPath());
  // The folder of assets that wrangler.jsonc names.
  mkdirSync(path.join(dir, 'web/dist/client'), { recursive: true });
  writeFileSync(path.join(dir, 'web/dist/client/index.html'), '<!doctype html>');
  writeDevVars(TEST_SECRETS);
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

const wranglerPath = () => path.join(api, 'node_modules/.bin/wrangler');

function writeDevVars(values: Partial<typeof TEST_SECRETS>) {
  const lines = Object.entries(values).map(([name, value]) => `${name}=${value}\n`);
  writeFileSync(path.join(api, '.dev.vars'), lines.join(''));
}

function succeeded(result: SpawnSyncReturns<string>): string {
  expect(result.status, `${result.stdout}${result.stderr}`).toBe(0);
  return result.stdout;
}

const wrangler = (...args: string[]) =>
  succeeded(spawnSync(wranglerPath(), args, { cwd: api, encoding: 'utf8' }));

const migrate = () => wrangler('d1', 'migrations', 'apply', 'DB', '--local');

const select = (sql: string): Record<string, unknown>[] =>
  JSON.parse(wrangler('d1', 'execute', 'DB', '--local', '--json', '--command', sql))[0].results;

function seed(args: string[], env: Record<string, string> = {}) {
  const { AUTH_PEPPER: _own, ...inherited } = process.env;
  return spawnSync(process.execPath, [path.join(api, 'scripts/seed-invented.ts'), ...args], {
    encoding: 'utf8',
    env: { ...inherited, ...env },
  });
}

type Post = (path: string, body: unknown, headers?: Record<string, string>) => Promise<Reply>;
type Reply = Awaited<ReturnType<Awaited<ReturnType<typeof startWorker>>['fetch']>>;

/** Runs the real Worker over the D1 of the copy. */
async function withWorker(
  use: (post: Post, get: (p: string, cookie: string) => Promise<Reply>) => Promise<void>,
) {
  const worker = await startWorker({
    config: path.join(api, 'wrangler.jsonc'),
    dev: { server: { port: 0 }, inspector: false, watch: false, logLevel: 'error' },
  });
  try {
    await use(
      (route, body, headers = {}) =>
        worker.fetch(`${ORIGIN}${route}`, {
          method: 'POST',
          headers: { origin: ORIGIN, 'content-type': 'application/json', ...headers },
          body: JSON.stringify(body),
        }),
      (route, cookie) => worker.fetch(`${ORIGIN}${route}`, { headers: { cookie } }),
    );
  } finally {
    await worker.dispose();
  }
}

/** The table that the command prints once. */
const printed = (output: string) =>
  [...output.matchAll(/'([^']+)'\s*│\s*'([^']+)'\s*│\s*'([^']+)'\s*│\s*'(\d{4})'/g)].map(
    ([, family = '', code = '', member = '', pin = '']) => ({ family, code, member, pin }),
  );

const cookieOf = (reply: Reply, name: string) =>
  reply.headers
    .getSetCookie()
    .map((header) => header.split(';')[0] as string)
    .find((pair) => pair.startsWith(`${name}=`)) as string;

describe('against a local D1', () => {
  it('E01-REQ-151: adds invented Families and Members to the Clan, and its codes and PINs let them in', async () => {
    migrate();
    await withWorker(async (post) => {
      const started = await post(
        '/api/operator/bootstrap',
        {
          clanName: INVENTED_CLAN_NAME,
          familyName: INVENTED_FAMILY_NAMES[0],
          adminDisplayName: 'Alba',
          adminAvatarId: 'avatar-1',
        },
        { authorization: `Bearer ${TEST_SECRETS.OPERATOR_TOKEN}` },
      );
      expect(started.status).toBe(201);
    });
    const [admin] = select("SELECT * FROM members WHERE role = 'clan_admin'");

    const output = succeeded(seed(['--local']));

    const credentials = printed(output);
    const members = select('SELECT * FROM members');
    expect(members).toHaveLength(credentials.length + 1);
    expect(members).toContainEqual(admin);
    expect(select('SELECT id FROM clans')).toHaveLength(1);
    expect(select('SELECT id FROM families').length).toBeGreaterThan(1);
    const stored = JSON.stringify([members, select('SELECT * FROM family_codes')]);
    const withCode = credentials.filter(({ code }) => /^[0-9A-Z]{5}-[0-9A-Z]{5}$/.test(code));
    expect(withCode.length).toBeGreaterThan(1);
    for (const { code } of withCode) {
      expect(stored).not.toContain(code);
      expect(stored).not.toContain(code.replace('-', ''));
    }

    await withWorker(async (post, get) => {
      for (const { family, code, member, pin } of withCode) {
        const redeemed = await post('/api/device-pass/redeem', { code });
        expect(redeemed.status, `code of ${family}`).toBe(200);
        const cookie = cookieOf(redeemed, '__Host-device');
        const { profiles } = (await (await get('/api/profiles', cookie)).json()) as {
          profiles: { id: string; displayName: string }[];
        };
        const memberId = profiles.find(({ displayName }) => displayName === member)?.id;
        const entered = await post('/api/session/login', { memberId, pin }, { cookie });
        expect(entered.status, `PIN of ${member}`).toBe(200);
        expect(await entered.json()).toMatchObject({
          displayName: member,
          family: { name: family },
        });
      }
    });

    const again = seed(['--local']);
    expect(again.status, 'a second run').not.toBe(0);
    expect(again.stderr).toContain('Refused');
    expect(select('SELECT id FROM members')).toHaveLength(members.length);
  }, 120_000);

  it('E01-REQ-151: refuses when no Clan was started, and writes nothing', () => {
    migrate();

    const { status, stdout, stderr } = seed(['--local']);

    expect(status).not.toBe(0);
    expect(stderr).toMatch(/Refused: .*Clan/);
    expect(stderr, 'no stack trace').not.toMatch(/\n\s+at /);
    expect(printed(stdout)).toEqual([]);
    for (const table of ['clans', 'families', 'family_codes', 'members']) {
      expect(select(`SELECT id FROM ${table}`), table).toEqual([]);
    }
  }, 60_000);
});

describe('before it writes', () => {
  /** Replaces Wrangler: nothing here may reach Cloudflare. */
  function fakeWrangler(databaseName = 'caromagotchi-preview') {
    const log = path.join(dir, 'calls.log');
    const databases = JSON.stringify([{ uuid: PREVIEW_ID, name: databaseName }]);
    rmSync(wranglerPath());
    writeFileSync(
      wranglerPath(),
      `#!/usr/bin/env bash
echo "$*" >> '${log}'
case "$*" in
  *'d1 list'*) echo '${databases}' ;;
  *clan_admin*) echo '[{"results":[{"family_id":"family-a","clan_id":"clan-a"}]}]' ;;
  *) echo '[{"results":[]}]' ;;
esac
`,
      { mode: 0o755 },
    );
    return () => (existsSync(log) ? readFileSync(log, 'utf8') : '');
  }

  const PREVIEW = ['--env', 'preview', '--remote'];
  const { AUTH_PEPPER } = TEST_SECRETS;

  it.each([
    [[]],
    [['--remote']],
    [['--env', 'production', '--remote']],
    [['--env', 'preview']],
    [['--local', '--remote']],
    [[...PREVIEW, '--env', 'production']],
  ])('E01-REQ-151: refuses the target %j without calling Wrangler', (args) => {
    const calls = fakeWrangler();

    const { status, stderr } = seed(args, { AUTH_PEPPER });

    expect(status).not.toBe(0);
    expect(stderr).toContain('Refused');
    expect(calls()).toBe('');
  });

  it('E01-REQ-151: refuses preview when the configured database is another one', () => {
    const calls = fakeWrangler('caromagotchi');

    const { status, stderr } = seed(PREVIEW, { AUTH_PEPPER });

    expect(status).not.toBe(0);
    expect(stderr).toContain('Refused');
    expect(calls()).not.toMatch(/d1 execute/);
  });

  it.each([
    ['preview without AUTH_PEPPER', PREVIEW, {}],
    ['preview with a malformed AUTH_PEPPER', PREVIEW, { AUTH_PEPPER: 'abc' }],
    ['a local .dev.vars without AUTH_PEPPER', ['--local'], { AUTH_PEPPER }],
  ])('E01-REQ-144, E01-REQ-151: refuses %s', (_name, args, env) => {
    writeDevVars({ OPERATOR_TOKEN: TEST_SECRETS.OPERATOR_TOKEN });
    const calls = fakeWrangler();

    const { status, stderr } = seed(args, env);

    expect(status).not.toBe(0);
    expect(stderr).toMatch(/Refused: .*AUTH_PEPPER/);
    expect(calls()).not.toMatch(/d1 execute/);
  });

  it('E01-REQ-151: writes only to the remote preview, and never the pepper', () => {
    const calls = fakeWrangler();

    succeeded(seed(PREVIEW, { AUTH_PEPPER }));

    const executed = calls()
      .split('\n')
      .filter((call) => call.includes('d1 execute'));
    expect(executed.some((call) => call.includes('INSERT INTO members'))).toBe(true);
    for (const call of executed) expect(call).toContain('--env preview --remote');
    expect(calls()).not.toContain(AUTH_PEPPER);
  });
});

it('E01-REQ-151: is the command that the operator guide names', () => {
  expect(JSON.parse(read('package.json')).scripts['seed:invented']).toBe(
    'node apps/api/scripts/seed-invented.ts',
  );
});
