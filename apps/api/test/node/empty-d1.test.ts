/**
 * Runs the real script with a fake `pnpm` first in the PATH, so nothing reaches Wrangler.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { ROOT } from '../support/repo';

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'empty-d1-'));
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

/** `databaseName` is the name that Cloudflare gives to the configured database id. */
function emptyD1(args: string[], databaseName = 'caromagotchi-preview') {
  const log = path.join(dir, 'calls.log');
  const databases = JSON.stringify([
    { uuid: 'another-id', name: 'caromagotchi-preview-old' },
    { uuid: 'configured-id', name: databaseName },
  ]);
  writeFileSync(
    path.join(dir, 'pnpm'),
    `#!/usr/bin/env bash
echo "$*" >> '${log}'
case "$*" in
  *readConfig*) echo configured-id ;;
  *'d1 list'*) echo '${databases}' ;;
  *sqlite_master*) echo '[{"results":[{"name":"things"}]}]' ;;
esac
`,
    { mode: 0o755 },
  );
  const result = spawnSync(path.join(ROOT, '.github/scripts/empty-d1.sh'), args, {
    encoding: 'utf8',
    env: { ...process.env, PATH: `${dir}:${process.env.PATH}` },
  });
  return {
    status: result.status,
    output: `${result.stdout}${result.stderr}`,
    calls: existsSync(log) ? readFileSync(log, 'utf8') : '',
  };
}

it.each([
  [[]],
  [['--remote']],
  [['--env', 'production', '--remote']],
  [['--env', 'preview']],
  [['--env', 'preview', '--remote', '--env', 'production']],
  [['--local', '--remote']],
])('refuses the target %j without calling Wrangler', (args) => {
  const { status, calls } = emptyD1(args);
  expect(status).not.toBe(0);
  expect(calls).toBe('');
});

it.each(['caromagotchi', ''])('refuses preview when its database is named "%s"', (name) => {
  const { status, calls, output } = emptyD1(['--env', 'preview', '--remote'], name);
  expect(status).not.toBe(0);
  expect(output).toContain('caromagotchi-preview');
  expect(calls).not.toMatch(/d1 execute/);
});

it.each([[['--local']], [['--env', 'preview', '--remote']]])('empties %j', (args) => {
  const { status, calls, output } = emptyD1(args);
  expect(status, output).toBe(0);
  expect(calls).toMatch(new RegExp(`d1 execute DB .*${args.join(' ')} .*DROP TABLE "things"`));
});
