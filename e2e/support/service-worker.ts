/**
 * Steps of the browser tests of story 9.2, and what stands for a deploy. Rules:
 * `apps/api/test/CONTRACTS-9.2.md`. The service worker exists only in the built output, so its spec file
 * runs with `E2E_TARGET=preview` and with `test.use({ serviceWorkers: 'allow' })`.
 */
import {
  createServer,
  type IncomingHttpHeaders,
  type ServerResponse,
  request as send,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import { buffer } from 'node:stream/consumers';
import { cacheNameOf, readWorker, writeWorker } from '../../apps/web/scripts/sw/build-line.ts';
import { localServer, localServerOfWorker, serverPerWorker } from './local-server.ts';
import { test as base, expect, type Page } from './test';

/* ---------- The worker and its caches ---------- */

interface WorkerState {
  /** The worker that answers for the page, or `null`. */
  readonly controller: string | null;
  readonly registrations: number;
  /** Something is being installed, waits or is being activated. */
  readonly changing: boolean;
}

export const workerState = (page: Page): Promise<WorkerState> =>
  page.evaluate(async () => {
    const all = await navigator.serviceWorker.getRegistrations();
    return {
      controller: navigator.serviceWorker.controller?.state ?? null,
      registrations: all.length,
      changing: all.some(
        ({ installing, waiting, active }) =>
          !!installing || !!waiting || active?.state === 'activating',
      ),
    };
  });

/** The worker answers for this page, and no other one is on its way. */
export const waitForWorker = (page: Page) =>
  expect
    .poll(() => workerState(page), { message: 'a service worker controls the page' })
    .toEqual({ controller: 'activated', registrations: 1, changing: false });

/** What is in Cache Storage: of each cache, its paths with their query, sorted. */
export const cachesOf = (page: Page): Promise<Record<string, string[]>> =>
  page.evaluate(async () => {
    const found: Record<string, string[]> = {};
    for (const name of await caches.keys()) {
      const kept = await (await caches.open(name)).keys();
      found[name] = kept.map(({ url }) => url.slice(new URL(url).origin.length)).sort();
    }
    return found;
  });

/** Each answer of the API that the page gets from now on. */
export function watchApi(page: Page) {
  const answers: { method: string; path: string; status: number; fromWorker: boolean }[] = [];
  page.on('response', (response) => {
    const { pathname } = new URL(response.url());
    if (pathname !== '/api' && !pathname.startsWith('/api/')) return;
    answers.push({
      method: response.request().method(),
      path: pathname,
      status: response.status(),
      fromWorker: response.fromServiceWorker(),
    });
  });
  return answers;
}

/** What the browser does with `register`. Before the first `goto`; it lasts through a reload. */
export const withRegister = (page: Page, how: 'absent' | 'undefined' | 'rejects') =>
  page.addInitScript((kind) => {
    if (kind === 'absent') {
      Reflect.deleteProperty(Navigator.prototype, 'serviceWorker');
      return;
    }
    ServiceWorkerContainer.prototype.register = () =>
      kind === 'rejects'
        ? Promise.reject(new DOMException('refused', 'SecurityError'))
        : Promise.resolve(undefined as unknown as ServiceWorkerRegistration);
  }, how);

/* ---------- Coming back, and whether the page has reloaded ---------- */

/**
 * The page is hidden and seen again, and nothing else: neither `focus` nor `online`, which
 * `comeBackToTheApp` of `pin-session.ts` sends too and which never reload the page (R508).
 */
export async function comeBack(page: Page) {
  await page.evaluate(() => {
    for (const state of ['hidden', 'visible'] as const) {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => state === 'hidden',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    }
    // What the browser says itself, which is «visible». Left redefined, in WebKit the `register` of the
    // next page never ends.
    for (const name of ['visibilityState', 'hidden']) Reflect.deleteProperty(document, name);
  });
}

/** How many documents the page has loaded from now on. */
export function countLoads(page: Page) {
  let loads = 0;
  page.on('domcontentloaded', () => {
    loads += 1;
  });
  return {
    now: () => loads,
    /** Exactly so many, also half a second later. */
    expect: async (count: number) => {
      await expect.poll(() => loads, { message: 'documents loaded' }).toBe(count);
      await page.waitForTimeout(500);
      expect(loads, 'documents loaded').toBe(count);
    },
  };
}

/* ---------- Deploys ---------- */

interface Deploy {
  /** One letter from `a` to `f`: the version is that letter 12 times. */
  readonly letter: string;
  /** Built with `SW_DISABLED=1`. */
  readonly disabled?: boolean;
  /** A path of the list that answers 200 with the page, as one that does not exist. */
  readonly missing?: string;
  /** The page names a file of `/assets/` that the list does not have: a deploy half way through. */
  readonly halfWay?: boolean;
}

interface Arrival {
  readonly method: string;
  /** With its query. */
  readonly path: string;
  /** A navigation, whether the browser or the worker has asked for it. */
  readonly navigation: boolean;
}

export interface Deployments {
  readonly url: string;
  /** From now on. Until the first call, what has been built, as it is. */
  readonly deploy: (next: Deploy) => void;
  /**
   * Navigations get no answer, until it is called with `false`, which cuts those held: while one waits,
   * Chromium keeps the next one for the same address waiting too.
   */
  readonly holdNavigations: (held: boolean) => void;
  /** The same for whatever it says yes to: `() => true` is a network that is up and never answers. */
  readonly hold: (which: ((arrival: Arrival) => boolean) | undefined) => void;
  /** The server cannot be reached, with the network up, or answers everything with an error. */
  readonly breakDown: (how: 'cut' | '503' | undefined) => void;
  /** Everything that has reached the server, in order. What a cache answers is not here. */
  readonly arrivals: readonly Arrival[];
  readonly close: () => Promise<void>;
}

const versionOf = (letter: string) => letter.repeat(12);
export const cacheOf = (letter: string) => cacheNameOf(versionOf(letter));

/** The deploy that the document on the screen is of, or `null` for what has been built. */
export const deployShown = (page: Page) =>
  page.evaluate(
    () => document.querySelector('meta[name="deploy"]')?.getAttribute('content') ?? null,
  );

/**
 * A server in front of the one of this worker. Everything comes from that one, its headers included,
 * but for the first line of `/sw.js` and a `<meta name="deploy">` in the page, which change with each
 * deploy. It is `localhost` on a port of its own: for the browser, another origin and a secure one.
 */
export async function startDeployments(upstream: string): Promise<Deployments> {
  const target = new URL(upstream);
  const arrivals: Arrival[] = [];
  let current: Deploy | undefined;
  let isHeld: ((arrival: Arrival) => boolean) | undefined;
  let held: ServerResponse[] = [];
  let broken: 'cut' | '503' | undefined;

  const ask = async (method: string, path: string, headers: IncomingHttpHeaders, body?: Buffer) => {
    const { promise, resolve, reject } = Promise.withResolvers<{
      status: number;
      headers: IncomingHttpHeaders;
      body: Buffer;
    }>();
    const asked = send(
      { host: target.hostname, port: target.port, method, path, headers },
      async (answer) => {
        try {
          const { statusCode = 500, headers: given } = answer;
          resolve({ status: statusCode, headers: given, body: await buffer(answer) });
        } catch (error) {
          reject(error);
        }
      },
    );
    asked.on('error', reject);
    asked.end(body);
    return promise;
  };

  const server = createServer(async (incoming, outgoing) => {
    const { method = 'GET', url: path = '/', headers } = incoming;
    const navigation = headers['sec-fetch-mode'] === 'navigate';
    const arrival = { method, path, navigation };
    arrivals.push(arrival);
    if (isHeld?.(arrival)) return void held.push(outgoing);
    if (broken === 'cut') return void outgoing.destroy();
    if (broken) return void outgoing.writeHead(503).end('out of order');
    try {
      const forwarded: IncomingHttpHeaders = {
        ...headers,
        host: target.host,
        // Its text may have to change.
        'accept-encoding': 'identity',
        // The API compares it with its own (AD-14).
        ...(headers.origin ? { origin: target.origin } : {}),
      };
      const body = await buffer(incoming);
      const isMissing = !!current?.missing && path.split('?')[0] === current.missing;
      const answer = await ask(method, isMissing ? '/none' : path, forwarded, body);
      let content = answer.body;
      if (current && path === '/sw.js') {
        const { build, code } = readWorker(content.toString());
        const { letter, disabled = false } = current;
        content = Buffer.from(
          writeWorker({ ...build, version: versionOf(letter), disabled }, code),
        );
      } else if (current && `${answer.headers['content-type']}`.startsWith('text/html')) {
        const added = `<meta name="deploy" content="${current.letter}" />${
          current.halfWay ? '<!-- "/assets/not-in-the-list.js" -->' : ''
        }`;
        content = Buffer.from(content.toString().replace('<head>', `<head>${added}`));
      }
      const given = { ...answer.headers };
      // Of the other connection, or of the text before it changed.
      for (const name of ['content-length', 'transfer-encoding', 'connection', 'etag']) {
        delete given[name];
      }
      outgoing.writeHead(answer.status, given).end(content);
    } catch {
      // The browser has gone, or the server behind has stopped: for the page, no answer.
      outgoing.destroy();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, 'localhost', resolve));
  const { port } = server.address() as AddressInfo;
  const hold: Deployments['hold'] = (which) => {
    isHeld = which;
    if (which) return;
    for (const outgoing of held) outgoing.destroy();
    held = [];
  };
  return {
    url: `http://localhost:${port}`,
    deploy: (next) => {
      current = next;
    },
    hold,
    holdNavigations: (isHolding) => hold(isHolding ? ({ navigation }) => navigation : undefined),
    breakDown: (how) => {
      broken = how;
    },
    arrivals,
    close: () => {
      const closed = new Promise<void>((resolve) => server.close(() => resolve()));
      server.closeAllConnections();
      return closed;
    },
  };
}

/** The `test` of whatever needs a deploy: `baseURL` is then that of `deployments`. */
export const deployTest = base.extend<{ deployments: Deployments }>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright requires the braces.
  deployments: async ({}, use) => {
    const { url } = serverPerWorker ? localServerOfWorker() : localServer(0);
    const deployments = await startDeployments(url);
    await use(deployments);
    await deployments.close();
  },
  baseURL: async ({ deployments }, use) => use(deployments.url),
});

/** The new worker has taken the place of the one before: its cache is the only one. */
export async function waitForDeploy(page: Page, letter: string) {
  await expect.poll(async () => Object.keys(await cachesOf(page))).toEqual([cacheOf(letter)]);
  await waitForWorker(page);
}

/**
 * Reloads until the switch-off has left nothing, and gives how many reloads that took. Never while a
 * worker changes: in Chromium a reload then puts the end off. Throws after 5.
 */
export async function reloadUntilGone(page: Page): Promise<number> {
  for (let reloads = 0; reloads <= 5; reloads += 1) {
    if (reloads) await page.reload();
    await page.waitForTimeout(1000);
    await expect.poll(async () => (await workerState(page)).changing).toBe(false);
    const { registrations } = await workerState(page);
    if (!registrations && !Object.keys(await cachesOf(page)).length) return reloads;
  }
  throw new Error('a cache or a registration is still there after 5 reloads');
}
