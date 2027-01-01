/**
 * Story 9.2: what the build puts in `/sw.js`, without a build: the list, its weight and the version
 * (CONTRACTS-9.2.md, R482, R484, R487 to R491 and R516). What the worker does with it is in
 * `worker.test.ts`.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  CONTENT_TYPES,
  cacheNameOf,
  PRECACHE_MAX_BYTES,
  readWorker,
  type SwBuild,
  writeWorker,
} from '../../../../web/scripts/sw/build-line.ts';
import { workerCode } from '../../../../web/scripts/sw/compile.ts';
import { swBuild } from '../../../../web/scripts/sw/list.ts';
import { serviceWorker } from '../../../../web/scripts/sw/plugin.ts';
import { ROOT, walk } from '../../support/repo';

type Files = Readonly<Record<string, string | Uint8Array>>;

const CODE = 'self.addEventListener("fetch", () => {});\n';
const HEADERS = "/*\n  Content-Security-Policy: default-src 'self'\n";

/** An invented output, with a file of each kind. */
const OUTPUT: Files = {
  _headers: HEADERS,
  'index.html': '<!doctype html><script type="module" src="/assets/index-1a2b.js"></script>',
  'assets/index-1a2b.js': 'console.log("one");',
  'assets/index-3c4d.css': 'body { margin: 0 }',
  'assets/letters-5e6f.woff2': new Uint8Array([1, 2, 3]),
  'icons/icon-192.png': new Uint8Array([4, 5, 6]),
  'manifest.webmanifest': '{}',
  'sprites/brote.png': new Uint8Array([7, 8, 9]),
  'sprites/sprites.css': '.brote { width: 1px }',
};
const PATHS = [
  '/',
  '/assets/index-1a2b.js',
  '/assets/index-3c4d.css',
  '/assets/letters-5e6f.woff2',
  '/icons/icon-192.png',
  '/manifest.webmanifest',
  '/sprites/brote.png',
  '/sprites/sprites.css',
];

const build = (files: Files = OUTPUT, { code = CODE, disabled = false } = {}): SwBuild =>
  swBuild(new Map(Object.entries(files)), code, disabled);
const listOf = (files: Files) => build(files).precache;
const without = (name: string): Files =>
  Object.fromEntries(Object.entries(OUTPUT).filter(([file]) => file !== name));

/* ---------- The line ---------- */

describe('the first line of `/sw.js` (R484)', () => {
  it('E09-REQ-21 (R484): is the build as JSON, with its three fields in order, and then the code as it is', () => {
    const text = writeWorker(build(), CODE);
    const [first, ...rest] = text.split('\n');

    const json = /^const BUILD = (\{.*\});$/.exec(first ?? '')?.[1];
    expect(Object.keys(JSON.parse(json ?? '{}'))).toEqual(['version', 'precache', 'disabled']);
    expect(rest.join('\n')).toBe(CODE);
    expect(readWorker(text)).toEqual({ build: build(), code: CODE });
  });

  it('E09-REQ-21 (R482, R484): what is not the worker, as the page that a missing path answers, is not read as one', () => {
    expect(() => readWorker('<!doctype html><title>Caromagotchi</title>')).toThrow();
    expect(() => readWorker(CODE)).toThrow();
  });

  it('E09-REQ-21 (R484): the code is always the same, and imports nothing', async () => {
    const code = await workerCode();

    expect(await workerCode()).toBe(code);
    expect(code).not.toMatch(/^\s*(import|export)\b/m);
    expect(code).not.toMatch(/\bimport\s*\(|\bimportScripts\b|\brequire\s*\(/);
    // A classic script: as a module it would compile with these too.
    expect(() => new Function(writeWorker(build(), code))).not.toThrow();
  });

  it('E09-REQ-21 (R484, R491): the same sources give the same bytes, in whatever order they come', () => {
    const backwards = Object.fromEntries(Object.entries(OUTPUT).reverse());

    expect(writeWorker(build(backwards), CODE)).toBe(writeWorker(build(), CODE));
  });
});

/* ---------- The list ---------- */

describe('the list (R487, R488)', () => {
  it('E09-REQ-23, E09-REQ-37 (R487): has every file by its path, and the page as `/`', () => {
    expect(listOf(OUTPUT)).toEqual(PATHS);
  });

  it('E09-REQ-23 (R487): is sorted by code unit once the page is `/`, each path once', () => {
    // A locale would put «a» before «Z» and ignore the hyphen.
    const names = ['assets/Zeta.js', 'assets/alfa.js', 'assets/al-fa.js', 'assets/é.js', 'a.js'];
    const files = Object.fromEntries(names.map((name) => [name, 'x']));

    expect(listOf({ ...files, 'index.html': 'x' })).toEqual([
      '/',
      '/a.js',
      '/assets/Zeta.js',
      '/assets/al-fa.js',
      '/assets/alfa.js',
      '/assets/é.js',
    ]);
  });

  it.each([
    ['the headers', '_headers'],
    ['the worker itself', 'sw.js'],
    ['a hidden file', '.DS_Store'],
    ['a hidden file in a folder', 'sprites/.DS_Store'],
    ['a hidden file with a known type', 'sprites/.old.png'],
    ['what is in a hidden folder', '.well-known/invented.js'],
    ['what is in a hidden folder inside another', 'assets/.cache/old.js'],
    ['the API', 'api/me'],
    ['the API, with a known type', 'api/health.js'],
  ])(
    'E09-REQ-23, E09-REQ-25 (R488, R489): %s, `%s`, is never there and breaks nothing',
    (_, name) => {
      expect(listOf({ ...OUTPUT, [name]: 'x' })).toEqual(PATHS);
    },
  );

  it('E09-REQ-23 (R488): `/index.html`, which answers with a redirect, is never there', () => {
    expect(listOf(OUTPUT)).toContain('/');
    expect(listOf(OUTPUT)).not.toContain('/index.html');
  });

  it.each(['apis/one.js', 'assets/api.js', 'assets/sw.js', 'assets/api/one.js', 'a.b/one.js'])(
    'E09-REQ-23 (R487, R488): `%s`, which only looks like one of those, is there',
    (name) => {
      expect(listOf({ ...OUTPUT, [name]: 'x' })).toContain(`/${name}`);
    },
  );

  it('E09-REQ-23, E09-REQ-37 (R487, R489): every file of `apps/web/public` has a type and is there, but for the headers', () => {
    const files = Object.fromEntries(
      walk('apps/web/public').map((file) => [
        path.posix.relative('apps/web/public', file),
        readFileSync(path.join(ROOT, file)),
      ]),
    );
    const visible = Object.keys(files).filter((name) => !/(^|\/)\./.test(name));
    expect(visible, 'control').toEqual(
      expect.arrayContaining(['_headers', 'manifest.webmanifest', 'sprites/sprites.css']),
    );

    expect([...listOf({ ...files, 'index.html': 'x' })].sort()).toEqual(
      ['/', ...visible.filter((name) => name !== '_headers').map((name) => `/${name}`)].sort(),
    );
  });
});

/* ---------- What breaks the build ---------- */

describe('what breaks the build (R489, R490)', () => {
  it.each(Object.keys(CONTENT_TYPES))('E09-REQ-23 (R489): `.%s` has a type', (extension) => {
    expect(listOf({ ...OUTPUT, [`assets/one.${extension}`]: 'x' })).toContain(
      `/assets/one.${extension}`,
    );
  });

  it.each(['assets/photo.jpg', 'LICENCE', 'assets/one.js.map', 'v1.2/LICENCE', 'other/page.html'])(
    'E09-REQ-23 (R489): `%s` has none, and its name is said',
    (name) => {
      const escaped = name.replaceAll('.', '\\.');
      expect(() => build({ ...OUTPUT, [name]: 'x' })).toThrow(new RegExp(escaped));
      expect(() => build({ ...OUTPUT, [name]: 'x' }, { disabled: true })).toThrow();
    },
  );

  it('E09-REQ-23 (R489): there is no page', () => {
    expect(() => build(without('index.html'))).toThrow();
  });

  const weightOf = (files: Files) =>
    Object.entries(files)
      .filter(([name]) => name !== '_headers')
      .reduce((sum, [, content]) => sum + Buffer.from(content as string).length, 0);
  /** The output with one file more, so that the list weighs exactly that. */
  const weighing = (bytes: number, filler: (room: number) => string | Uint8Array): Files => {
    const files = { ...OUTPUT, 'assets/filler.js': filler(bytes - weightOf(OUTPUT)) };
    expect(weightOf(files), 'control').toBe(bytes);
    return files;
  };
  const FILLERS = [
    ['text', (room: number) => 'x'.repeat(room)],
    ['text with an accent, which takes two bytes', (room: number) => `é${'x'.repeat(room - 2)}`],
    ['bytes', (room: number) => new Uint8Array(room)],
  ] as const;

  it.each(FILLERS)('E09-REQ-21 (R490, D-E09-10): 786 432 bytes of %s fit', (_, filler) => {
    expect(PRECACHE_MAX_BYTES).toBe(786_432);
    expect(listOf(weighing(786_432, filler))).toContain('/assets/filler.js');
  });

  it.each(FILLERS)(
    'E09-REQ-21 (R490, D-E09-10): one more byte of %s does not, and both figures are said',
    (_, filler) => {
      const files = weighing(786_433, filler);

      expect(() => build(files)).toThrow(/786\D?433/);
      expect(() => build(files)).toThrow(/786\D?432/);
    },
  );

  it('E09-REQ-21 (R490): what is not in the list does not weigh', () => {
    const heavy = 'x'.repeat(PRECACHE_MAX_BYTES);

    expect(listOf({ ...OUTPUT, _headers: heavy, '.old.js': heavy, 'sw.js': heavy })).toEqual(PATHS);
  });
});

/* ---------- The version ---------- */

describe('the version (R491)', () => {
  const version = (files: Files = OUTPUT, options = {}) => build(files, options).version;

  it('E09-REQ-24 (R491): is 12 hexadecimal characters, and names the only cache', () => {
    expect(version()).toMatch(/^[0-9a-f]{12}$/);
    expect(cacheNameOf('0123456789ab')).toBe('caromagotchi-0123456789ab');
  });

  it.each(Object.keys(OUTPUT))('E09-REQ-24 (R491): changes with the content of `%s`', (name) => {
    const content = OUTPUT[name] as string | Uint8Array;
    // As long as before.
    const changed =
      typeof content === 'string'
        ? `${content.slice(0, -1)}~`
        : Uint8Array.from(content, (byte, at) => (at ? byte : byte + 1));

    expect(version({ ...OUTPUT, [name]: changed })).not.toBe(version());
  });

  it.each([
    [
      'the name of a file',
      { ...without('sprites/brote.png'), 'sprites/brisa.png': OUTPUT['sprites/brote.png'] },
    ],
    ['one file more', { ...OUTPUT, 'assets/two.js': 'x' }],
    ['an empty file more', { ...OUTPUT, 'assets/two.js': '' }],
    ['one file less', without('sprites/brote.png')],
    [
      'two contents that change places',
      {
        ...OUTPUT,
        'sprites/brote.png': OUTPUT['icons/icon-192.png'],
        'icons/icon-192.png': OUTPUT['sprites/brote.png'],
      },
    ],
  ] as [string, Files][])('E09-REQ-24 (R491): changes with %s', (_, files) => {
    expect(version(files)).not.toBe(version());
  });

  it('E09-REQ-24 (R491): changes when a letter goes from the end of a file to the start of the next', () => {
    const pair = (one: string, two: string) =>
      version({ ...OUTPUT, 'assets/one.js': one, 'assets/two.js': two });

    expect(pair('ab', 'c')).not.toBe(pair('a', 'bc'));
  });

  it('E09-REQ-24 (R491): changes with the code of the worker', () => {
    expect(version(OUTPUT, { code: `${CODE}// another\n` })).not.toBe(version());
  });

  it.each([
    ['a hidden file', { ...OUTPUT, 'sprites/.DS_Store': 'x' }],
    ['the order of the files', Object.fromEntries(Object.entries(OUTPUT).reverse())],
  ] as [string, Files][])('E09-REQ-24 (R491): stays with %s', (_, files) => {
    expect(version(files)).toBe(version());
  });

  it('E09-REQ-24, E09-REQ-31 (R491, R516): stays with the switch-off, whose bytes are others all the same', () => {
    const off = build(OUTPUT, { disabled: true });

    expect(off.version).toBe(version());
    expect([build().disabled, off.disabled]).toEqual([false, true]);
    expect(writeWorker(off, CODE)).not.toBe(writeWorker(build(), CODE));
  });
});

/* ---------- In the build ---------- */

describe('what the build publishes (R482, R484, R490)', () => {
  const folder = mkdtempSync(path.join(tmpdir(), 'sw-public-'));
  writeFileSync(path.join(folder, 'manifest.webmanifest'), '{}');
  writeFileSync(path.join(folder, '_headers'), HEADERS);
  afterAll(() => rmSync(folder, { recursive: true }));

  interface Emitted {
    readonly type: string;
    readonly fileName: string;
    readonly source: string;
  }
  /** Runs the step of the build that writes the worker, with that script in the output. */
  async function publish(disabled: boolean, script = 'console.log("one");') {
    const emitted: Emitted[] = [];
    const generate = serviceWorker(disabled).generateBundle as unknown as (
      this: object,
      options: object,
      bundle: object,
    ) => Promise<void>;
    await generate.call(
      {
        environment: { config: { publicDir: folder } },
        emitFile: (file: Emitted) => emitted.push(file),
      },
      {},
      {
        'index.html': { type: 'asset', source: '<!doctype html>' },
        'assets/index-1a2b.js': { type: 'chunk', code: script },
      },
    );
    return emitted;
  }

  it.each([false, true])(
    'E09-REQ-21, E09-REQ-31 (R482, R484, R516): one file, `sw.js`, with the switch-off %s',
    async (disabled) => {
      const emitted = await publish(disabled);

      expect(emitted.map(({ type, fileName }) => [type, fileName])).toEqual([['asset', 'sw.js']]);
      const { build: written, code } = readWorker(emitted[0]?.source ?? '');
      expect(written.disabled).toBe(disabled);
      expect(written.precache).toEqual(['/', '/assets/index-1a2b.js', '/manifest.webmanifest']);
      expect(code).toBe(await workerCode());
    },
  );

  it('E09-REQ-21 (R490): a list that weighs too much breaks it', async () => {
    await expect(publish(false, 'x'.repeat(PRECACHE_MAX_BYTES))).rejects.toThrow(/786\D?432/);
  });
});
