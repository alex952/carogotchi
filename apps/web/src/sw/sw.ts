/**
 * The service worker: one classic script, without `import` or `export`. Contracts:
 * `apps/api/test/CONTRACTS-9.2.md`. It keeps the shell, which is the same for everybody, and nothing of
 * `/api`. Nothing that fails here is told to anybody (R523).
 */

/** The first line of `/sw.js`, which the build writes (AD-82). As `SwBuild` of `scripts/sw/build-line.ts`. */
declare const BUILD: {
  readonly version: string;
  readonly precache: readonly string[];
  readonly disabled: boolean;
};

const sw = self as unknown as ServiceWorkerGlobalScope;
const PREFIX = 'caromagotchi-';
const CACHE = `${PREFIX}${BUILD.version}`;
const NETWORK_TIMEOUT_MS = 4000;
const STORAGE_TIMEOUT_MS = 3000;
const DOWNLOADS_AT_ONCE = 6;

/** As that of `scripts/sw/build-line.ts`, which a script without imports cannot read. */
const PRECACHE_MAX_BYTES = 768 * 1024;

/** As `CONTENT_TYPES` of `scripts/sw/build-line.ts`, which a script without imports cannot read. */
const TYPES: ReadonlyMap<string, readonly string[]> = new Map([
  ['css', ['text/css']],
  ['js', ['text/javascript', 'application/javascript']],
  ['png', ['image/png']],
  ['svg', ['image/svg+xml']],
  ['webmanifest', ['application/manifest+json']],
  ['woff', ['font/woff']],
  ['woff2', ['font/woff2']],
]);

/** `/` is the only HTML: a path that does not exist answers 200 with the page. */
const typesOf = (path: string): readonly string[] =>
  path === '/' ? ['text/html'] : (TYPES.get(path.slice(path.lastIndexOf('.') + 1)) ?? []);

function mayKeep(response: Response, path: string): boolean {
  const [type = ''] = (response.headers.get('content-type') ?? '').split(';');
  return (
    response.status === 200 &&
    response.type === 'basic' &&
    !response.redirected &&
    typesOf(path).includes(type.trim().toLowerCase())
  );
}

/** Fails if the browser says that there is less room than the heaviest shell takes. */
async function needRoom(): Promise<void> {
  // Some browsers cannot say, and then it is tried.
  const { quota, usage } = (await sw.navigator.storage?.estimate?.().catch(() => undefined)) ?? {};
  if (quota !== undefined && usage !== undefined && quota - usage < PRECACHE_MAX_BYTES) {
    throw new Error('there is no room');
  }
}

/** The path from the network, past the cache of the browser. Fails if it cannot be kept. */
async function download(path: string): Promise<Response> {
  const response = await fetch(path, { cache: 'reload' });
  if (!mayKeep(response, path)) throw new Error(`${path} cannot be kept`);
  return response;
}

/**
 * An install that fails is tried again each time that the person comes back: the page goes first, which
 * tells a deploy half way through, and the rest stops at the first file that fails.
 */
async function precache(): Promise<void> {
  await needRoom();
  const cache = await caches.open(CACHE);
  const page = await download('/');
  const named = (await page.clone().text()).match(/\/assets\/[^"'`\s<>()?#]+/g) ?? [];
  // The page of one version with the list of another, or one that is not of the game.
  if (!named.length || named.some((path) => !BUILD.precache.includes(path))) {
    throw new Error('the page is of another version');
  }
  await cache.put('/', page);
  const rest = BUILD.precache.filter((path) => path !== '/');
  for (let from = 0; from < rest.length; from += DOWNLOADS_AT_ONCE) {
    await Promise.all(
      rest
        .slice(from, from + DOWNLOADS_AT_ONCE)
        .map(async (path) => cache.put(path, await download(path))),
    );
  }
  // Another version that was taking over meanwhile deletes every cache but its own.
  if (!(await caches.has(CACHE))) throw new Error('the cache has been deleted');
}

async function install(): Promise<void> {
  if (!BUILD.disabled) {
    try {
      await precache();
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  }
  await sw.skipWaiting();
}

/** As that of `app/within.ts`, which a script without imports cannot read. */
const within = <Result>(ms: number, promise: Promise<Result>): Promise<Result | undefined> =>
  Promise.race([
    promise,
    new Promise<undefined>((resolve) => {
      setTimeout(resolve, ms);
    }),
  ]);

/** A storage that fails, or that never answers, holds nobody up. */
const tryToDeleteCaches = (isOld: (name: string) => boolean): Promise<void> =>
  within(STORAGE_TIMEOUT_MS, deleteCaches(isOld)).catch(() => {});

async function deleteCaches(isOld: (name: string) => boolean): Promise<void> {
  const names = await caches.keys();
  await Promise.all(names.filter(isOld).map((name) => caches.delete(name)));
}

async function activate(): Promise<void> {
  if (BUILD.disabled) {
    await Promise.all([sw.registration.unregister(), tryToDeleteCaches(() => true)]);
  } else {
    await tryToDeleteCaches((name) => name.startsWith(PREFIX) && name !== CACHE);
    await sw.clients.claim();
  }
}

/** Nothing if the network fails. */
const askNetwork = (request: Request): Promise<Response | undefined> =>
  fetch(request).catch(() => undefined);

/** `path` has no query, as what is kept. Nothing if there is no copy, and also if the storage of the browser fails (R501). */
async function copyOf(path: string): Promise<Response | undefined> {
  try {
    const cache = await caches.open(CACHE);
    return await cache.match(path);
  } catch {
    return undefined;
  }
}

async function keep(path: string, response: Response): Promise<void> {
  try {
    const cache = await caches.open(CACHE);
    await cache.put(path, response);
  } catch {
    // No room, or no storage: the page has its answer, and the next time it is asked for again.
  }
}

/** The network, unless it fails or takes too long and there is a copy. Its answer is never kept. */
async function networkFirst(
  request: Request,
  path: string,
  onCopy: () => void = () => {},
): Promise<Response> {
  const network = askNetwork(request);
  const inTime = await within(NETWORK_TIMEOUT_MS, network);
  if (inTime) return inTime;
  const copy = await copyOf(path);
  if (copy) onCopy();
  // Without a copy, a network that is only slow still counts.
  return copy ?? (await network) ?? Response.error();
}

/**
 * The pages that have come from the cache, by the id of their client. In memory: the files that hold up
 * what is painted are asked for right after the page, before the browser can stop the worker.
 */
const pagesOfTheCache = new Set<string>();

const navigate = ({ request, resultingClientId }: FetchEvent): Promise<Response> =>
  networkFirst(request, '/', () => {
    // Some browsers do not say which page it is.
    if (resultingClientId) pagesOfTheCache.add(resultingClientId);
  });

/**
 * A page of the cache takes its files from there too: they are of its version, and the network that did
 * not give the page would hold up each of them again (R545).
 */
async function withoutHash({ request, clientId }: FetchEvent, path: string): Promise<Response> {
  const copy = pagesOfTheCache.has(clientId) ? await copyOf(path) : undefined;
  return copy ?? networkFirst(request, path);
}

async function copyFirst(event: FetchEvent, path: string): Promise<Response> {
  const copy = await copyOf(path);
  if (copy) return copy;
  const response = await askNetwork(event.request);
  if (!response) return Response.error();
  if (mayKeep(response, path)) event.waitUntil(keep(path, response.clone()));
  return response;
}

const hasNoHash = (path: string): boolean =>
  path === '/manifest.webmanifest' ||
  path === '/sw.js' ||
  path.startsWith('/icons/') ||
  path.startsWith('/sprites/');

sw.addEventListener('install', (event) => event.waitUntil(install()));
sw.addEventListener('activate', (event) => event.waitUntil(activate()));
// Without `respondWith` the browser does as if there were no worker.
sw.addEventListener('fetch', (event) => {
  const { request } = event;
  if (BUILD.disabled || request.method !== 'GET') return;
  const { origin, pathname: path } = new URL(request.url);
  if (origin !== sw.location.origin) return;
  // Before the navigations: an address of the API typed by hand is not for the shell.
  if (path === '/api' || path.startsWith('/api/')) return;
  if (request.mode === 'navigate') event.respondWith(navigate(event));
  else if (path.startsWith('/assets/')) event.respondWith(copyFirst(event, path));
  else if (hasNoHash(path)) event.respondWith(withoutHash(event, path));
});
