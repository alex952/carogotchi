/**
 * Story 9.2: what the worker does, without a browser (CONTRACTS-9.2.md, R492 to R501, R517, R522, R523
 * and R545). It runs the code that the build publishes: `startWorker` of `worker-support.ts`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CONTENT_TYPES,
  cacheNameOf,
  PRECACHE_MAX_BYTES,
  type SwBuild,
} from '../../../../web/scripts/sw/build-line.ts';
import { workerCode } from '../../../../web/scripts/sw/compile.ts';
import { stripComments } from '../../support/repo';
import {
  type Answer,
  type AskInit,
  startWorker,
  type WorkerWorld,
  type WorldOptions,
} from './worker-support';

const SCRIPT = '/assets/index-1a2b.js';
const STYLES = '/assets/index-3c4d.css';
const ICON = '/icons/icon-192.png';
const SHEET = '/sprites/brote.png';
const MANIFEST = '/manifest.webmanifest';
const PAGE = `<!doctype html><script src="${SCRIPT}"></script><link href="${STYLES}">`;

const BUILD: SwBuild = {
  version: 'a'.repeat(12),
  precache: ['/', SCRIPT, STYLES, ICON, MANIFEST, SHEET, '/sprites/sprites.css'],
  disabled: false,
};
const OWN = cacheNameOf(BUILD.version);
const BEFORE = cacheNameOf('b'.repeat(12));

const typeOf = (path: string) => CONTENT_TYPES[/\.(\w+)$/.exec(path)?.[1] ?? '']?.[0];
const textOf = (path: string) => (path === '/' ? PAGE : `of the network: ${path}`);

type Site = Readonly<Record<string, Answer | (() => Answer | Promise<Answer>)>>;
/** The site as it answers: what does not exist gives the page with 200, as the real one. */
const site =
  (changes: Site = {}) =>
  (path: string): Answer | Promise<Answer> => {
    const changed = changes[path];
    if (typeof changed === 'function') return changed();
    if (changed) return changed;
    if (/^\/api(\/|$|\?)/.test(path)) return { contentType: 'application/json', body: '{}' };
    const plain = path.split('?')[0] as string;
    const contentType = BUILD.precache.includes(plain) ? typeOf(plain) : undefined;
    return contentType ? { contentType, body: textOf(plain) } : { body: PAGE };
  };
const offline = (): never => {
  throw new TypeError('no connection');
};
const silence = () => new Promise<Answer>(() => {});

/** What no test expects of the worker: that it writes in the console (R523). */
const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((name) => ({
  name,
  spy: vi.spyOn(console, name),
}));
beforeEach(() => {
  for (const { spy } of spies) spy.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  for (const { name, spy } of spies) expect(spy, `console.${name}`).not.toHaveBeenCalled();
});

const start = (options: Partial<WorldOptions> = {}) =>
  startWorker({ build: BUILD, network: site(), ...options });

/** What the cache of that build has once it is installed, each text other than that of the network. */
const fill = (world: WorkerWorld, paths: readonly string[] = BUILD.precache) =>
  world.kept.set(OWN, new Map(paths.map((path) => [path, `kept: ${path}`])));
/** A worker that is already installed. */
async function installed(options: Partial<WorldOptions> = {}) {
  const world = await start(options);
  fill(world);
  return world;
}
const snapshot = ({ kept }: WorkerWorld) =>
  [...kept].map(([name, cache]) => [name, Object.fromEntries(cache)] as const);

/** Counts each time that the worker looks at the caches, whatever for. */
function watchCaches({ kept }: WorkerWorld) {
  let looks = 0;
  for (const name of ['get', 'set', 'keys', 'delete'] as const) {
    const real = (kept[name] as (...given: unknown[]) => unknown).bind(kept);
    Object.defineProperty(kept, name, {
      value: (...given: unknown[]) => {
        looks += 1;
        return real(...given);
      },
    });
  }
  return () => looks;
}

async function textFor(world: WorkerWorld, path: string, init?: AskInit) {
  const answer = await world.request(path, init);
  if (answer === 'untouched') throw new Error(`the worker has left ${path} alone`);
  return { status: answer.status, text: await answer.text() };
}
const NAVIGATION: AskInit = { mode: 'navigate' };

/** Asks with the time of the test. `come` is what has been given so far. */
function asking(world: WorkerWorld, path: string, init?: AskInit) {
  vi.useFakeTimers();
  let came: string | undefined;
  textFor(world, path, init).then(
    ({ text }) => {
      came = text;
    },
    () => {
      came = 'a network error';
    },
  );
  return { come: () => came, pass: (ms: number) => vi.advanceTimersByTimeAsync(ms) };
}
const answersIn = (ms: number) => () =>
  new Promise<Answer>((resolve) => setTimeout(() => resolve({ body: 'late' }), ms));

/* ---------- Installing ---------- */

describe('installing (R492, R493, R499)', () => {
  it('E09-REQ-23 (R492): asks for each path of the list past the cache of the browser, and keeps it under its path', async () => {
    const world = await start();
    await world.install();

    expect([...world.asked].sort((one, two) => (one.path < two.path ? -1 : 1))).toEqual(
      BUILD.precache.map((path) => ({ method: 'GET', path, cache: 'reload' })),
    );
    expect(snapshot(world)).toEqual([
      [OWN, Object.fromEntries(BUILD.precache.map((path) => [path, textOf(path)]))],
    ]);
  });

  it('E09-REQ-23, E09-REQ-24 (R493): takes over at once, but not before everything is kept', async () => {
    const { promise, resolve } = Promise.withResolvers<Answer>();
    const world = await start({ network: site({ [SHEET]: () => promise }) });
    const installing = world.install();
    await vi.waitFor(() => expect(world.asked.some(({ path }) => path === SHEET)).toBe(true));
    await new Promise((done) => setTimeout(done, 20));
    expect(world.calls).toEqual([]);

    resolve({ contentType: 'image/png' });
    await installing;

    expect(world.calls).toEqual(['skipWaiting']);
  });

  const failures: [string, Partial<WorldOptions>][] = [
    ['the network fails for one', { network: site({ [SHEET]: offline }) }],
    ['there is no connection', { network: offline }],
    ['one answers 404', { network: site({ [SHEET]: { status: 404, contentType: 'image/png' } }) }],
    ['one answers 500', { network: site({ [SHEET]: { status: 500, contentType: 'image/png' } }) }],
    ['one answers 206', { network: site({ [SHEET]: { status: 206, contentType: 'image/png' } }) }],
    ['one does not exist, and so gives the page', { network: site({ [SCRIPT]: { body: PAGE } }) }],
    [
      'one comes redirected',
      { network: site({ [SHEET]: { contentType: 'image/png', redirected: true } }) },
    ],
    [
      'one is opaque',
      { network: site({ [SHEET]: { status: 0, type: 'opaque', contentType: 'image/png' } }) },
    ],
    [
      'one comes from another origin',
      { network: site({ [SHEET]: { type: 'cors', contentType: 'image/png' } }) },
    ],
    ['the page is no HTML', { network: site({ '/': { contentType: 'text/plain', body: PAGE } }) }],
    ['the page comes redirected', { network: site({ '/': { body: PAGE, redirected: true } }) }],
    ['the page fails', { network: site({ '/': { status: 500, body: PAGE } }) }],
    [
      'the page names a script that is not in the list: a deploy half way through',
      { network: site({ '/': { body: `${PAGE}<script src="/assets/index-9z9z.js"></script>` } }) },
    ],
    [
      'the page names a style sheet that is not in the list',
      { network: site({ '/': { body: `${PAGE}<link href="/assets/index-9z9z.css">` } }) },
    ],
    [
      'the page names no file: it is not that of the game (R539)',
      { network: site({ '/': { body: 'sign in to this network' } }) },
    ],
    ['there is no room', { storage: 'full' }],
    ['Cache Storage is refused', { storage: 'refused' }],
  ];
  it.each(failures)(
    'E09-REQ-23, E09-REQ-28 (R492, R499, R501): all or nothing: when %s, the version of before stays',
    async (_, options) => {
      const world = await start(options);
      const old = new Map([['/', 'the page of before']]);
      world.kept.set(BEFORE, old);

      await expect(world.install()).rejects.toThrow();

      expect(snapshot(world)).toEqual([[BEFORE, { '/': 'the page of before' }]]);
      expect(world.calls).toEqual([]);
    },
  );

  it('E09-REQ-24 (R492, R494): installed, it still leaves the cache of the version that is in use', async () => {
    const world = await start();
    world.kept.set(BEFORE, new Map([['/', 'the page of before']]));
    await world.install();

    expect([...world.kept.keys()].sort()).toEqual([OWN, BEFORE].sort());
  });

  /** A build with one file of that extension and the page. */
  const withFile = (path: string, contentType: string) =>
    startWorker({
      build: { ...BUILD, precache: ['/', path] },
      network: (asked) =>
        asked === path ? { contentType, body: 'x' } : { body: `<a href="${path}">` },
    });
  const TYPES = Object.entries(CONTENT_TYPES).flatMap(([extension, types]) =>
    types.map((type) => [extension, type] as const),
  );

  it.each(TYPES)(
    'E09-REQ-28 (R499): `.%s` is kept with `%s`, with and without parameters',
    async (extension, type) => {
      for (const given of [type, `${type}; charset=utf-8`, `${type};charset=utf-8`]) {
        const world = await withFile(`/assets/one.${extension}`, given);
        await world.install();
        expect(world.kept.get(OWN)?.get(`/assets/one.${extension}`), given).toBe('x');
      }
    },
  );

  it.each(Object.keys(CONTENT_TYPES))(
    'E09-REQ-28 (R499): `.%s` is not kept with the type of any other, nor as HTML or without one',
    async (extension) => {
      const others = TYPES.filter(([other]) => other !== extension).map(([, type]) => type);
      for (const given of [...others, 'text/html', 'application/octet-stream', '']) {
        const world = await withFile(`/assets/one.${extension}`, given);
        await expect(world.install(), given).rejects.toThrow();
      }
    },
  );
});

describe('an install that fails costs little (R538)', () => {
  const MANY: SwBuild = {
    ...BUILD,
    precache: ['/', SCRIPT, STYLES, ...Array.from({ length: 60 }, (_, at) => `/icons/${at}.png`)],
  };
  const many = (changes: Site = {}) => {
    const answers = site(changes);
    return (path: string) =>
      path.startsWith('/icons/') && !changes[path] ? { contentType: 'image/png' } : answers(path);
  };
  const settle = () => new Promise((done) => setTimeout(done, 20));

  it.each([
    ['it fails', { status: 500, body: PAGE }],
    ['it is of another version', { body: `${PAGE}<script src="/assets/index-9z9z.js"></script>` }],
    ['it is of somebody else', { body: 'sign in to this network' }],
    ['there is no connection', offline],
  ] as [string, Site[string]][])(
    'E09-REQ-23: the page goes first, and if %s nothing else is asked for',
    async (_, page) => {
      const world = await start({ build: MANY, network: many({ '/': page }) });
      await expect(world.install()).rejects.toThrow();
      await settle();

      expect(world.asked.map(({ path }) => path)).toEqual(['/']);
    },
  );

  it('E09-REQ-23: it stops at the first file that fails, each time that the browser tries', async () => {
    const world = await start({ build: MANY, network: many({ [SCRIPT]: { body: PAGE } }) });
    for (let times = 1; times <= 3; times += 1) {
      await expect(world.install()).rejects.toThrow();
      await settle();
      expect(world.asked.length).toBeLessThanOrEqual(7 * times);
    }
    expect(snapshot(world)).toEqual([]);
  });

  it('E09-REQ-23: the whole list, when nothing fails', async () => {
    const world = await start({ build: MANY, network: many() });
    await world.install();

    expect(world.asked).toHaveLength(63);
    expect(world.kept.get(OWN)?.size).toBe(63);
  });

  const room = (free: number) => ({ quota: 5_000_000, usage: 5_000_000 - free });

  it('E09-REQ-23, E09-REQ-28: without room for the heaviest shell it asks for nothing', async () => {
    const world = await start({ room: room(PRECACHE_MAX_BYTES - 1) });
    world.kept.set(BEFORE, new Map([['/', 'the page of before']]));
    await expect(world.install()).rejects.toThrow();

    expect(world.asked).toEqual([]);
    expect(world.calls).toEqual([]);
    expect(snapshot(world)).toEqual([[BEFORE, { '/': 'the page of before' }]]);
  });

  it.each([
    ['there is just enough', room(PRECACHE_MAX_BYTES)],
    ['the browser cannot say', undefined],
    ['the browser fails to say', 'fails' as const],
    ['it gives no figures', {}],
  ])('E09-REQ-23: it gets installed when %s', async (_, given) => {
    const world = await start({ room: given });
    await world.install();

    expect(world.kept.get(OWN)?.size).toBe(BUILD.precache.length);
  });

  it('E09-REQ-31 (R517): the switch-off needs no room', async () => {
    const world = await start({ build: { ...BUILD, disabled: true }, room: room(0) });
    await world.install();

    expect(world.calls).toEqual(['skipWaiting']);
  });
});

it('E09-REQ-23 (R541): a cache that another version deletes while it is being filled is not taken for whole', async () => {
  const world = await start({
    network: site({
      [SHEET]: () => {
        world.kept.delete(OWN);
        return { contentType: 'image/png' };
      },
    }),
  });
  await expect(world.install()).rejects.toThrow();

  expect(world.calls).toEqual([]);
});

/* ---------- Taking over ---------- */

describe('activating (R493, R494)', () => {
  it('E09-REQ-24 (R494): deletes its caches of before and no other, and then takes the pages', async () => {
    const world = await installed();
    for (const name of [BEFORE, 'caromagotchi-', 'another', 'another-caromagotchi-1']) {
      world.kept.set(name, new Map());
    }
    const remove = world.kept.delete.bind(world.kept);
    const callsAsItDeletes: string[] = [];
    world.kept.delete = (name) => {
      callsAsItDeletes.push(...world.calls);
      return remove(name);
    };

    await world.activate();

    expect([...world.kept.keys()].sort()).toEqual(
      [OWN, 'another', 'another-caromagotchi-1'].sort(),
    );
    expect(world.calls).toEqual(['claim']);
    expect(callsAsItDeletes, 'nothing is left to delete as it takes them').toEqual([]);
    expect(world.asked).toEqual([]);
  });

  it('E09-REQ-24 (R493, R494, R501): a second version takes the place of the first one, damaged copies and all', async () => {
    const first = await start();
    await first.install();
    first.kept.get(OWN)?.set(SCRIPT, 'damaged');
    const next = { ...BUILD, version: 'c'.repeat(12) };
    const second = await start({ build: next });
    for (const [name, cache] of first.kept) second.kept.set(name, cache);

    await second.install();
    await second.activate();

    expect([...second.kept.keys()]).toEqual([cacheNameOf(next.version)]);
    expect(second.calls).toEqual(['skipWaiting', 'claim']);
    expect(await textFor(second, SCRIPT)).toEqual({ status: 200, text: textOf(SCRIPT) });
  });

  it('E09-REQ-24 (R494, R501, R528): takes the pages also when the caches of before cannot be deleted', async () => {
    const world = await start({ storage: 'refused' });
    await world.activate();

    expect(world.calls).toEqual(['claim']);
  });
});

/** More than the worker waits for a storage that says nothing, and less than the browser would. */
const LIMIT_MS = 5000;

it('E09-REQ-24 (R494, R540): a storage that never answers does not keep it from taking the pages', async () => {
  const world = await start({ storage: 'silent' });
  vi.useFakeTimers();
  const activated = vi.fn();
  world.activate().then(activated);
  await vi.advanceTimersByTimeAsync(LIMIT_MS);

  expect(world.calls).toEqual(['claim']);
  expect(activated).toHaveBeenCalled();
});

/* ---------- What it leaves alone ---------- */

const OTHER_METHODS = ['HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'];

describe('what it leaves alone (R495, R500)', () => {
  /** The cache has a copy of it, which must not be found. */
  async function expectUntouched(path: string, init: AskInit = {}, build = BUILD) {
    const world = await start({ build });
    fill(world, [...BUILD.precache, path, '/api/me']);
    const before = snapshot(world);
    const looks = watchCaches(world);

    expect(await world.request(path, init), `${init.method ?? 'GET'} ${path}`).toBe('untouched');
    await new Promise((done) => setTimeout(done));

    expect(looks(), 'it does not even look at the caches').toBe(0);
    expect(world.asked).toEqual([]);
    expect(snapshot(world)).toEqual(before);
  }

  it.each(OTHER_METHODS)(
    'E09-REQ-25 (R495, R500): what is asked with %s, a command or not',
    async (method) => {
      for (const path of ['/', SCRIPT, ICON, MANIFEST, '/api/session/login', '/anything']) {
        await expectUntouched(path, { method });
      }
      await expectUntouched('/', { method, ...NAVIGATION });
    },
  );

  it.each([
    '/api',
    '/api/',
    '/api?x=1',
    '/api/me',
    '/api/none',
    '/api/icons/one.png',
    '/api/a?b=/assets/',
  ])('E09-REQ-25, E09-REQ-33 (R495, R500; INV-10): `%s`, also as a navigation', async (path) => {
    await expectUntouched(path);
    await expectUntouched(path, NAVIGATION);
  });

  it.each([
    `https://other.example${SCRIPT}`,
    `https://other.example${ICON}`,
    'https://other.example/',
    `http://game.example${SCRIPT}`,
    `https://game.example:8443${SCRIPT}`,
  ])('E09-REQ-25 (R495): `%s`, of another origin', async (address) => {
    await expectUntouched(address);
    await expectUntouched(address, NAVIGATION);
  });

  it.each([
    '/',
    '/apis',
    '/favicon.ico',
    '/robots.txt',
    '/_headers',
    '/assets',
    '/icons',
    '/sprites',
    '/sw.js.map',
    '/manifest.webmanifest.txt',
    '/other/assets/one.js',
  ])('E09-REQ-25 (R495): `%s`, which is no navigation and nothing that it knows', async (path) => {
    await expectUntouched(path);
  });

  it('E09-REQ-31 (R495, R517): everything, once it is switched off', async () => {
    const off = { ...BUILD, disabled: true };
    for (const path of ['/', SCRIPT, ICON, MANIFEST, '/sw.js', '/api/me', '/anything']) {
      await expectUntouched(path, {}, off);
      await expectUntouched(path, NAVIGATION, off);
    }
  });

  it('E09-REQ-25, E09-REQ-33 (R500; INV-10): of 2000 requests of any shape, none of the API and none that is not a `GET`', async () => {
    // The same ones in every run.
    let seed = 92;
    const random = (below: number) => {
      seed = (Math.imul(seed, 1_103_515_245) + 12_345) >>> 0;
      return Math.floor((seed / 2 ** 32) * below);
    };
    const one = <Item>(of: readonly Item[]) => of[random(of.length)] as Item;
    const PARTS = [
      'assets',
      'icons',
      'sprites',
      'sw.js',
      'me',
      'index.html',
      'a-1b2c.js',
      '..b',
      '%2F',
      'é',
    ];
    const tail = () => Array.from({ length: random(4) }, () => `/${one(PARTS)}`).join('');
    const query = () => one(['', '', '?', '?v=1', '?to=/assets/a.js', '#here']);
    const MODES = ['navigate', 'cors', 'no-cors', 'same-origin', 'websocket'];

    let isUp = false;
    const world = await installed({ network: (path) => (isUp ? site()(path) : offline()) });
    // One of the pages comes from the cache (R545).
    await world.request('/', { ...NAVIGATION, client: 'of the cache' });
    isUp = true;
    const before = snapshot(world);
    const looks = watchCaches(world);
    for (let count = 0; count < 2000; count += 1) {
      const isApi = count % 2 === 0;
      const method = isApi ? one(['GET', 'GET', ...OTHER_METHODS]) : one(OTHER_METHODS);
      const path = `${isApi ? '/api' : one(['', '/api', SCRIPT, ICON])}${tail()}${query()}` || '/';
      const mode = one(MODES);
      const client = one(['', 'of the cache', 'of the network']);
      expect(await world.request(path, { method, mode, client }), `${method} ${path} ${mode}`).toBe(
        'untouched',
      );
    }

    expect([looks(), world.asked.length]).toEqual([0, 1]);
    expect(snapshot(world)).toEqual(before);
  });
});

/* ---------- A navigation ---------- */

describe('a navigation (R496)', () => {
  const PATHS = ['/', '/?from=icon', '/anything', ICON, SCRIPT, MANIFEST, '/apis'];

  it.each(PATHS)(
    'E09-REQ-26 (R495, R496): `%s` goes to the network, and what comes is not kept',
    async (path) => {
      const world = await installed({ network: () => ({ body: 'a newer page' }) });
      const before = snapshot(world);

      expect(await textFor(world, path, NAVIGATION)).toEqual({ status: 200, text: 'a newer page' });

      expect(world.asked.map(({ method, path: asked }) => [method, asked])).toEqual([
        ['GET', path],
      ]);
      expect(snapshot(world)).toEqual(before);
    },
  );

  it.each([
    { status: 500 },
    { status: 503 },
    { status: 429 },
    { status: 404 },
    { redirected: true },
    { status: 0, type: 'opaqueredirect' as const },
  ])('E09-REQ-26 (R496): the answer is given as it comes: %o', async (answer) => {
    const world = await installed({ network: () => ({ ...answer, body: 'as it comes' }) });
    const before = snapshot(world);

    const given = (await world.request('/', NAVIGATION)) as Response;

    expect(given).toMatchObject({ status: 200, type: 'basic', redirected: false, ...answer });
    expect(snapshot(world)).toEqual(before);
  });

  it.each(PATHS)(
    'E09-REQ-26, E09-REQ-32 (R496): `%s` without connection gives the page of the cache',
    async (path) => {
      const world = await installed({ network: offline });

      expect((await textFor(world, path, NAVIGATION)).text).toBe('kept: /');
    },
  );

  it('E09-REQ-26 (R496): without connection and without a copy, it is a network error', async () => {
    const world = await start({ network: offline });

    await expect(world.request('/', NAVIGATION)).rejects.toThrow();
  });

  async function navigating(network: WorldOptions['network'], options: Partial<WorldOptions> = {}) {
    const world = options.storage
      ? await start({ network, ...options })
      : await installed({ network });
    return { world, ...asking(world, '/', NAVIGATION) };
  }

  it('E09-REQ-26 (R496): without an answer it waits for 3999 ms, and at 4 s gives the copy', async () => {
    const { come, pass } = await navigating(silence);
    await pass(3999);
    expect(come()).toBeUndefined();

    await pass(1);
    expect(come()).toBe('kept: /');
  });

  it('E09-REQ-26 (R496): a failure does not wait for the 4 s', async () => {
    const { come, pass } = await navigating(
      () => new Promise((_, reject) => setTimeout(() => reject(new TypeError('cut')), 1000)),
    );
    await pass(999);
    expect(come()).toBeUndefined();
    await pass(1);
    expect(come()).toBe('kept: /');
  });

  it('E09-REQ-26 (R496): an answer at 3999 ms is in time', async () => {
    const { come, pass } = await navigating(answersIn(3999));
    await pass(3999);
    expect(come()).toBe('late');
  });

  it.each([
    ['an answer', answersIn(6000)],
    [
      'a failure',
      () =>
        new Promise<Answer>((_, reject) => setTimeout(() => reject(new TypeError('cut')), 6000)),
    ],
  ] as const)(
    'E09-REQ-26 (R496): what comes later is dropped, whether %s, and is not kept',
    async (_, network) => {
      const { world, come, pass } = await navigating(network);
      const before = snapshot(world);
      await pass(4000);
      expect(come()).toBe('kept: /');

      await pass(10_000);
      expect(come()).toBe('kept: /');
      expect(world.asked, 'nor asked for again').toHaveLength(1);
      expect(snapshot(world)).toEqual(before);
    },
  );

  it('E09-REQ-26 (R496): without a copy it waits for as long as it takes', async () => {
    const world = await start({ network: answersIn(90_000) });
    const { come, pass } = asking(world, '/', NAVIGATION);
    await pass(89_999);
    expect(come()).toBeUndefined();
    await pass(1);
    expect(come()).toBe('late');
  });

  it('E09-REQ-26, E09-REQ-28 (R496, R501): with Cache Storage refused it is as without a copy', async () => {
    const { come, pass } = await navigating(answersIn(8000), { storage: 'refused' });
    await pass(7999);
    expect(come()).toBeUndefined();
    await pass(1);
    expect(come()).toBe('late');
  });
});

/* ---------- With a hash in its name ---------- */

const NEW = '/assets/later-7g8h.js';
const SOUND: Answer = { contentType: 'text/javascript', body: 'new code' };

describe('what has a hash in its name (R497, R499)', () => {
  /** What a `Response` has of an answer, by the same names. */
  const bare = ({ contentType, body, ...rest }: Answer) => rest;

  it('E09-REQ-27 (R497): gives the copy without asking the network', async () => {
    const world = await installed({ network: offline });

    expect((await textFor(world, SCRIPT)).text).toBe(`kept: ${SCRIPT}`);
    expect(world.asked).toEqual([]);
  });

  it('E09-REQ-27 (R497): the browser is told to wait for what is being kept, which the page does not wait for', async () => {
    const world = await installed({ network: site({ [NEW]: SOUND }), storage: 'slow' });

    // `request` waits for nothing but what the worker has given to `waitUntil`.
    await world.request(NEW);

    expect(world.kept.get(OWN)?.get(NEW)).toBe('new code');
  });

  it('E09-REQ-27 (R497): without a copy, asks for it once and keeps it', async () => {
    const world = await installed({ network: site({ [NEW]: SOUND }) });

    expect((await textFor(world, NEW)).text).toBe('new code');
    expect((await textFor(world, NEW)).text).toBe('new code');

    expect(world.asked.map(({ path }) => path)).toEqual([NEW]);
    expect(world.kept.get(OWN)?.get(NEW)).toBe('new code');
  });

  it.each([
    ['it does not exist, and so is the page', { body: PAGE }],
    ['the type is of another extension', { ...SOUND, contentType: 'text/css' }],
    ['it has no type', { ...SOUND, contentType: '' }],
    ['404', { ...SOUND, status: 404 }],
    ['500', { ...SOUND, status: 500 }],
    ['206', { ...SOUND, status: 206 }],
    ['203', { ...SOUND, status: 203 }],
    ['opaque', { ...SOUND, status: 0, type: 'opaque' }],
    ['of another origin', { ...SOUND, type: 'cors' }],
    ['redirected', { ...SOUND, redirected: true }],
  ] as [string, Answer][])(
    'E09-REQ-28 (R497, R499): %s: the page gets it as it comes, and it is not kept',
    async (_, answer) => {
      const world = await installed({ network: site({ [NEW]: answer }) });
      const before = snapshot(world);

      const given = (await world.request(NEW)) as Response;

      expect(given).toMatchObject({
        status: 200,
        type: 'basic',
        redirected: false,
        ...bare(answer),
      });
      expect(snapshot(world)).toEqual(before);
      await world.request(NEW);
      expect(world.asked, 'it is asked for again').toHaveLength(2);
    },
  );

  it('E09-REQ-27 (R497): without a copy and without connection, it is a network error', async () => {
    const world = await installed({ network: offline });

    await expect(world.request(NEW)).rejects.toThrow();
  });
});

/* ---------- Network first ---------- */

describe('the manifest, the worker, the icons and the sheets (R498)', () => {
  const KNOWN = [MANIFEST, ICON, SHEET, '/sprites/sprites.css'];

  it.each([...KNOWN, '/sw.js', `${SHEET}?v=1a2b`, '/icons/later.png'])(
    'E09-REQ-27 (R498): `%s` is of the network, with any status, and is not kept',
    async (path) => {
      for (const status of [200, 404, 500]) {
        const world = await installed({ network: () => ({ status, body: 'newer' }) });
        const before = snapshot(world);

        expect(await textFor(world, path)).toEqual({ status, text: 'newer' });

        expect(world.asked.map(({ path: asked }) => asked)).toEqual([path]);
        expect(snapshot(world)).toEqual(before);
      }
    },
  );

  it.each(KNOWN)(
    'E09-REQ-27, E09-REQ-32 (R498): `%s` without connection is the copy, whatever its query is',
    async (path) => {
      const world = await installed({ network: offline });

      for (const query of ['', '?v=1a2b']) {
        expect((await textFor(world, path + query)).text).toBe(`kept: ${path}`);
      }
    },
  );

  it.each(['/sw.js', '/icons/later.png', '/sprites/later.png?v=1a2b'])(
    'E09-REQ-27 (R498): `%s` without connection and without a copy is a network error',
    async (path) => {
      const world = await installed({ network: offline });

      await expect(world.request(path)).rejects.toThrow();
    },
  );

  it.each(KNOWN)(
    'E09-REQ-27 (R498, R530): for a page of the network, `%s` without an answer waits for 3999 ms, and at 4 s is the copy',
    async (path) => {
      const world = await installed({ network: answersIn(6000) });
      const before = snapshot(world);
      const { come, pass } = asking(world, `${path}?v=1a2b`, { client: 'of the network' });
      await pass(3999);
      expect(come()).toBeUndefined();
      await pass(1);
      expect(come()).toBe(`kept: ${path}`);

      await pass(10_000);
      expect(come(), 'what comes later is dropped').toBe(`kept: ${path}`);
      expect(world.asked, 'nor asked for again').toHaveLength(1);
      expect(snapshot(world)).toEqual(before);
    },
  );

  it.each(KNOWN)('E09-REQ-27 (R498, R530): `%s` at 3999 ms is in time', async (path) => {
    const world = await installed({ network: answersIn(3999) });
    const { come, pass } = asking(world, path);
    await pass(3999);
    expect(come()).toBe('late');
  });

  it.each(['/sw.js', '/icons/later.png'])(
    'E09-REQ-27 (R498, R530): `%s` without a copy is waited for as long as it takes',
    async (path) => {
      const world = await installed({ network: answersIn(90_000) });
      const { come, pass } = asking(world, path);
      await pass(89_999);
      expect(come()).toBeUndefined();
      await pass(1);
      expect(come()).toBe('late');
    },
  );
});

/* ---------- The page of the cache ---------- */

describe('a page that the cache has given takes its files from the cache (R545)', () => {
  const FILES = [MANIFEST, ICON, SHEET, `${SHEET}?v=1a2b`, '/sprites/sprites.css', SCRIPT, STYLES];
  const PAGE_OF_CACHE: AskInit = { client: 'of the cache' };

  /** A worker that has opened one page from its cache. `network` is how the network goes on. */
  async function opened(how: 'silent' | 'cut', network: WorldOptions['network']) {
    let isOpen = false;
    const before = how === 'silent' ? silence : offline;
    const world = await installed({ network: (path) => (isOpen ? network(path) : before()) });
    vi.useFakeTimers();
    const opening = textFor(world, '/', { ...NAVIGATION, ...PAGE_OF_CACHE });
    await vi.advanceTimersByTimeAsync(4000);
    expect((await opening).text).toBe('kept: /');
    vi.useRealTimers();
    isOpen = true;
    return world;
  }

  for (const how of ['silent', 'cut'] as const) {
    it.each(FILES)(
      `E09-REQ-26, E09-REQ-27, E09-REQ-32 (R514, R545): opened with the network ${how}, \`%s\` is the copy at once, without asking`,
      async (path) => {
        const world = await opened(how, silence);

        expect((await textFor(world, path, PAGE_OF_CACHE)).text).toBe(
          `kept: ${path.split('?')[0]}`,
        );
        expect(world.asked, 'only the page').toHaveLength(1);
      },
    );
  }

  it('E09-REQ-27 (R545): also once the network is back with a newer version, and no other page is touched by it', async () => {
    const world = await opened('silent', () => ({ body: 'newer' }));
    const newer = { client: 'of the network' };
    expect((await textFor(world, '/', { ...NAVIGATION, ...newer })).text).toBe('newer');

    for (const path of [MANIFEST, ICON, SHEET, '/sprites/sprites.css']) {
      expect((await textFor(world, path, PAGE_OF_CACHE)).text).toBe(`kept: ${path}`);
      expect((await textFor(world, path, newer)).text).toBe('newer');
      expect((await textFor(world, path)).text, 'of nobody').toBe('newer');
    }
  });

  it('E09-REQ-27 (R501, R545): what has no copy is asked for, and given as it comes', async () => {
    const world = await opened('cut', () => ({ status: 404, body: 'none' }));
    const before = snapshot(world);

    for (const path of ['/sw.js', '/icons/later.png']) {
      expect(await textFor(world, path, PAGE_OF_CACHE)).toEqual({ status: 404, text: 'none' });
    }
    world.kept.get(OWN)?.delete(ICON);
    expect((await textFor(world, ICON, PAGE_OF_CACHE)).text).toBe('none');
    expect(snapshot(world)).toEqual(before.map(([name, { [ICON]: _, ...rest }]) => [name, rest]));
  });

  it('E09-REQ-27 (R530, R545): a browser that does not say which page it opens has the 4 s for each file', async () => {
    const world = await installed({ network: offline });
    await textFor(world, '/', NAVIGATION);

    expect((await textFor(world, SHEET)).text).toBe(`kept: ${SHEET}`);
    expect(
      world.asked.map(({ path }) => path),
      'the network is asked',
    ).toEqual(['/', SHEET]);
  });

  it('E09-REQ-25 (R500, R545): nothing of the API and nothing that is not a `GET` is answered to it', async () => {
    const world = await opened('silent', silence);
    for (const path of ['/api', '/api/me', '/api/sprites/sprites.css']) {
      expect(await world.request(path, PAGE_OF_CACHE)).toBe('untouched');
    }
    for (const method of OTHER_METHODS) {
      expect(await world.request(SHEET, { ...PAGE_OF_CACHE, method })).toBe('untouched');
    }
  });
});

/* ---------- When Cache Storage fails ---------- */

describe('when Cache Storage fails as it answers (R501)', () => {
  const ASKED = [
    ['/', NAVIGATION],
    [SCRIPT, {}],
    [ICON, {}],
  ] as const;

  /** Opens, and then cannot be read. */
  const unreadable = (world: WorkerWorld) => {
    const broken = new Map<string, string>();
    broken[Symbol.iterator] = () => {
      throw new DOMException('damaged', 'UnknownError');
    };
    world.kept.set(OWN, broken);
  };

  for (const [path, init] of ASKED) {
    it.each(['refused', 'full'] as const)(
      `E09-REQ-28 (R496 to R498, R501): \`${path}\` is of the network with the storage %s`,
      async (storage) => {
        const world = await start({ storage });

        expect(await textFor(world, path, init)).toEqual({ status: 200, text: textOf(path) });
        expect(world.asked).toHaveLength(1);
        expect(world.kept.get(OWN)?.size ?? 0).toBe(0);
      },
    );

    it(`E09-REQ-28 (R496 to R498, R501): \`${path}\` is of the network when the cache cannot be read, or has been emptied`, async () => {
      const world = await start();
      unreadable(world);
      expect((await textFor(world, path, init)).text).toBe(textOf(path));

      world.kept.clear();
      expect((await textFor(world, path, init)).text).toBe(textOf(path));
    });

    it(`E09-REQ-28 (R496 to R498, R501): \`${path}\` without connection too is a network error`, async () => {
      const world = await start({ storage: 'refused', network: offline });

      await expect(world.request(path, init)).rejects.toThrow();
    });
  }

  it('E09-REQ-27 (R501): a copy that is damaged cannot be told apart, and is given', async () => {
    const world = await installed({ network: offline });
    world.kept.get(OWN)?.set(SCRIPT, '\u0000');

    expect((await textFor(world, SCRIPT)).text).toBe('\u0000');
  });
});

/* ---------- What is kept, and what never is ---------- */

describe('what is kept (R500, R522)', () => {
  it('E09-REQ-25, E09-REQ-33 (R500; INV-6): after any use, one cache, with the list and what is under `/assets/`', async () => {
    const world = await start({ network: site({ [NEW]: SOUND }) });
    await world.install();
    await world.activate();
    const asked = [
      '/',
      '/anything',
      NEW,
      ICON,
      '/icons/later.png',
      `${SHEET}?v=2`,
      '/sw.js',
      MANIFEST,
    ];
    for (const path of [...asked, '/apis', '/api/me', '/api/carogotchis']) {
      await world.request(path);
      await world.request(path, NAVIGATION);
      await world.request(path, { method: 'POST' });
    }

    expect([...world.kept.keys()]).toEqual([OWN]);
    expect([...(world.kept.get(OWN)?.keys() ?? [])].sort()).toEqual(
      [...BUILD.precache, NEW].sort(),
    );
  });

  it('E09-REQ-25, E09-REQ-29 (R500, R502, R522): nothing is queued, and there are no messages and no other storage', async () => {
    const code = stripComments(await workerCode());

    expect(code).not.toMatch(/\bindexedDB\b|\bpostMessage\b|\bBroadcastChannel\b|\bcookieStore\b/);
    expect(code).not.toMatch(/['"`](message|sync|periodicsync|push|backgroundfetch\w*)['"`]/);
  });
});

describe('what comes with a copy (R483, R496, R497)', () => {
  it('E09-REQ-26, E09-REQ-30: the page of the cache has the policy that it was kept with, and each copy its type', async () => {
    let isOffline = false;
    const world = await start({
      network: (path) => {
        if (isOffline) return offline();
        return path === '/'
          ? { body: PAGE, headers: { 'content-security-policy': "default-src 'self'" } }
          : (site()(path) as Answer);
      },
    });
    await world.install();
    isOffline = true;

    const page = (await world.request('/anything', NAVIGATION)) as Response;
    expect(page.headers.get('content-security-policy')).toBe("default-src 'self'");
    expect(page.headers.get('content-type')).toContain('text/html');
    // Also with the headers of the page that asks for it, which are not those of the install.
    for (const path of [SCRIPT, STYLES, ICON, MANIFEST]) {
      const copy = (await world.request(path)) as Response;
      expect(copy.headers.get('content-type'), path).toBe(typeOf(path));
    }
  });
});

/* ---------- The switch-off ---------- */

describe('switched off (R517)', () => {
  const OFF = { ...BUILD, disabled: true };

  it('E09-REQ-31 (R517): gets installed without asking or keeping anything', async () => {
    // Not even a site that is down stops it.
    const world = await start({ build: OFF, network: offline });
    world.kept.set(BEFORE, new Map([['/', 'the page of before']]));
    await world.install();

    expect(world.asked).toEqual([]);
    expect(world.calls).toEqual(['skipWaiting']);
    expect(world.kept.has(OWN)).toBe(false);
  });

  it('E09-REQ-31 (R517): on activating deletes every cache, whatever its name, and goes away without taking the pages', async () => {
    const world = await start({ build: OFF, network: offline });
    for (const name of [OWN, BEFORE, 'another']) world.kept.set(name, new Map([['/', 'x']]));
    await world.install();
    await world.activate();

    expect([...world.kept.keys()]).toEqual([]);
    expect(world.calls).toEqual(['skipWaiting', 'unregister']);
    expect(world.asked).toEqual([]);
  });

  it('E09-REQ-31 (R517, R528): goes away also when Cache Storage is refused', async () => {
    const world = await start({ build: OFF, network: offline, storage: 'refused' });
    world.kept.set(BEFORE, new Map([['/', 'the page of before']]));
    await world.install();
    await world.activate();

    expect(world.calls).toEqual(['skipWaiting', 'unregister']);
    expect(world.asked).toEqual([]);
  });

  it('E09-REQ-31 (R517, R540): goes away at once with a storage that never answers, and does not wait for it for ever', async () => {
    const world = await start({ build: OFF, network: offline, storage: 'silent' });
    vi.useFakeTimers();
    const activated = vi.fn();
    world.activate().then(activated);
    await vi.advanceTimersByTimeAsync(0);
    expect(world.calls).toEqual(['unregister']);

    await vi.advanceTimersByTimeAsync(LIMIT_MS);
    expect(activated).toHaveBeenCalled();
  });

  it('E09-REQ-31 (R517, R528): goes away also when one cache cannot be deleted, and deletes the others', async () => {
    const world = await start({ build: OFF, network: offline });
    for (const name of [BEFORE, OWN, 'another']) world.kept.set(name, new Map([['/', 'x']]));
    const remove = world.kept.delete.bind(world.kept);
    world.kept.delete = (name) => {
      if (name === BEFORE) throw new DOMException('damaged', 'UnknownError');
      return remove(name);
    };
    await world.install();
    await world.activate();

    expect([...world.kept.keys()]).toEqual([BEFORE]);
    expect(world.calls).toEqual(['skipWaiting', 'unregister']);
  });
});
