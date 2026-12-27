/**
 * E01-REQ-165: no tracked file of the applications, the packages or the browser tests has one of
 * the names that used to be built in. The brands of the product do not match the word. The
 * contract notes of the test track record history and are left out, like this file.
 */
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { exists, ROOT, read } from '../support/repo';

// The old name of the Clan, which the old Family names and the example domain also carried.
const BUILT_IN = /\bcaro\b/i;

const SELF = 'apps/api/test/node/no-built-in-names.test.ts';
const HISTORY = /^apps\/api\/test\/CONTRACTS-[\d.]+\.md$/;

function trackedFiles(): string[] {
  const result = spawnSync('git', ['ls-files', '-z', '--', 'apps', 'packages', 'e2e'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error(`git ls-files failed: ${result.stderr}`);
  return result.stdout.split('\0').filter(Boolean);
}

/** `file:line` of every match, in the path or in the content. */
function occurrences(file: string, content: string): string[] {
  const inPath = BUILT_IN.test(file) ? [`${file} (path)`] : [];
  const inContent = content
    .split('\n')
    .flatMap((line, index) => (BUILT_IN.test(line) ? [`${file}:${index + 1}`] : []));
  return [...inPath, ...inContent];
}

describe('no built-in names', () => {
  it('E01-REQ-165: the scan finds the old names and not the brands', () => {
    const planted = ['Caro', 'Caro Uno', "'CARO DOS'", 'https://caro.example.test', 'los-caro'];
    for (const text of planted) expect(occurrences('a.ts', text), text).toEqual(['a.ts:1']);
    const brands = 'Caromagotchi Carogotchi Carodex @caromagotchi/contracts';
    expect(occurrences('a.ts', brands)).toEqual([]);
  });

  it('E01-REQ-165: no tracked file under apps, packages or e2e has one', () => {
    const files = trackedFiles();
    expect(files, 'control: the list has the files of every folder').toEqual(
      expect.arrayContaining([
        'apps/api/test/support/world.ts',
        'e2e/support/clan.ts',
        'packages/contracts/src/clan.ts',
      ]),
    );

    const found = files
      .filter((file) => file !== SELF && !HISTORY.test(file))
      // A file deleted and not yet staged is still listed.
      .filter((file) => exists(file))
      .flatMap((file) => occurrences(file, read(file)));

    expect(found).toEqual([]);
  });
});
