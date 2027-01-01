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
const NAVIGATION_TIMEOUT_MS = 4000;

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

async function precache(): Promise<void> {
  const cache = await caches.open(CACHE);
  await Promise.all(
    BUILD.precache.map(async (path) => {
      const response = await fetch(path, { cache: 'reload' });
      if (!mayKeep(response, path)) throw new Error(`${path} cannot be kept`);
      await cache.put(path, response);
    }),
  );
  // A deploy half way through can give the page of one version and the list of another.
  const page = await (await cache.match('/', { ignoreVary: true }))?.text();
  const named = page?.match(/\/assets\/[^"'`\s<>()?#]+/g) ?? [];
  if (!page || named.some((path) => !BUILD.precache.includes(path))) {
    throw new Error('the page is of another version');
  }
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

async function deleteCaches(isOld: (name: string) => boolean): Promise<void> {
  const names = await caches.keys();
  await Promise.all(names.filter(isOld).map((name) => caches.delete(name)));
}

async function activate(): Promise<void> {
  // With a storage that fails the worker has to take over, or to go away, all the same.
  if (BUILD.disabled) {
    await deleteCaches(() => true).catch(() => {});
    await sw.registration.unregister();
  } else {
    await deleteCaches((name) => name.startsWith(PREFIX) && name !== CACHE).catch(() => {});
    await sw.clients.claim();
  }
}

/** Nothing if the network fails. */
const askNetwork = (request: Request): Promise<Response | undefined> =>
  fetch(request).catch(() => undefined);

/** Nothing if there is no copy, and also if the storage of the browser fails (R501). */
async function copyOf(path: string): Promise<Response | undefined> {
  try {
    const cache = await caches.open(CACHE);
    return await cache.match(path, { ignoreSearch: true, ignoreVary: true });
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

/** The answer of the network is never kept: the page is that of the install, with its own files. */
async function navigate(request: Request): Promise<Response> {
  const network = askNetwork(request);
  const late = new Promise<undefined>((resolve) => {
    setTimeout(resolve, NAVIGATION_TIMEOUT_MS);
  });
  const inTime = await Promise.race([network, late]);
  // Without a copy, a network that is only slow still counts.
  return inTime ?? (await copyOf('/')) ?? (await network) ?? Response.error();
}

async function copyFirst(event: FetchEvent, path: string): Promise<Response> {
  const copy = await copyOf(path);
  if (copy) return copy;
  const response = await askNetwork(event.request);
  if (!response) return Response.error();
  if (mayKeep(response, path)) event.waitUntil(keep(path, response.clone()));
  return response;
}

const networkFirst = async (request: Request, path: string): Promise<Response> =>
  (await askNetwork(request)) ?? (await copyOf(path)) ?? Response.error();

const isNetworkFirst = (path: string): boolean =>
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
  if (request.mode === 'navigate') event.respondWith(navigate(request));
  else if (path.startsWith('/assets/')) event.respondWith(copyFirst(event, path));
  else if (isNetworkFirst(path)) event.respondWith(networkFirst(request, path));
});
