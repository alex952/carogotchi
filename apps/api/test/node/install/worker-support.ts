/**
 * Runs the code of `/sw.js` in Node, with a browser that stands for the real one. What it has and what
 * it lacks is in `CONTRACTS-9.2.md`, «The seams». Time is that of the test: `vi.useFakeTimers()`.
 */
import { compileFunction } from 'node:vm';
import type { SwBuild } from '../../../../web/scripts/sw/build-line.ts';
import { writeWorker } from '../../../../web/scripts/sw/build-line.ts';
import { workerCode } from '../../../../web/scripts/sw/compile.ts';

export const ORIGIN = 'https://game.example';

/** What the network answers. `type` and `redirected` are those that the browser would give. */
export interface Answer {
  readonly status?: number;
  readonly contentType?: string;
  readonly body?: string;
  readonly type?: ResponseType;
  readonly redirected?: boolean;
}

interface Asked {
  readonly method: string;
  /** The address without the origin of the game. Of another origin, whole. */
  readonly path: string;
  readonly cache?: string;
}

export interface WorkerWorld {
  /** By cache, then by path: the text of each copy. A test may write in it before or after. */
  readonly kept: Map<string, Map<string, string>>;
  /** Every request that the worker has sent to the network, in order. */
  readonly asked: readonly Asked[];
  /** `skipWaiting`, `claim` and `unregister`, in the order in which it has called them. */
  readonly calls: readonly string[];
  /** Rejects if the worker does not get installed. */
  readonly install: () => Promise<void>;
  readonly activate: () => Promise<void>;
  /**
   * What the page gets: `'untouched'` if the worker leaves the request alone. It waits for
   * what the worker keeps after it has answered. A network error is a rejection.
   */
  readonly request: (path: string, init?: AskInit) => Promise<Response | 'untouched'>;
}

export interface AskInit {
  readonly method?: string;
  /** `navigate` for a navigation. */
  readonly mode?: string;
}

export interface WorldOptions {
  readonly build: SwBuild;
  /** What the network gives for each path. Throwing is a network error; a promise that never ends, silence. */
  readonly network: (path: string) => Answer | Promise<Answer>;
  /** Cache Storage fails: always, or only when something is written. */
  readonly storage?: 'refused' | 'full';
}

/** What `put` and `match` use as key. */
const pathOf = (request: string | { url: string }) => {
  const url = new URL(typeof request === 'string' ? request : request.url, ORIGIN);
  return url.origin === ORIGIN ? url.pathname + url.search : url.href;
};

const withoutQuery = (path: string) => path.split('?')[0];

function responseOf({
  status = 200,
  contentType = 'text/html; charset=utf-8',
  body = '',
  type = 'basic',
  redirected = false,
}: Answer): Response {
  // An opaque answer says 0, which the constructor refuses.
  const hasBody = status !== 204 && status !== 304 && status !== 0;
  const response = new Response(hasBody ? body : null, {
    status: status || 200,
    headers: { 'content-type': contentType },
  });
  const clone = response.clone.bind(response);
  const seen = (of: Response): Response => {
    for (const [name, value] of Object.entries({ status, type, redirected, ok: status === 200 })) {
      Object.defineProperty(of, name, { value });
    }
    return of;
  };
  Object.defineProperty(response, 'clone', { value: () => seen(clone()) });
  return seen(response);
}

export async function startWorker({ build, network, storage }: WorldOptions): Promise<WorkerWorld> {
  const kept: WorkerWorld['kept'] = new Map();
  const asked: Asked[] = [];
  const calls: string[] = [];
  const listeners = new Map<string, (event: unknown) => void>();

  const refuse = () => {
    if (storage === 'refused') throw new DOMException('refused', 'SecurityError');
  };
  const open = async (name: string) => {
    refuse();
    const cache = kept.get(name) ?? new Map<string, string>();
    kept.set(name, cache);
    return {
      match: async (
        request: string | { url: string },
        { ignoreSearch = false }: CacheQueryOptions = {},
      ) => {
        const wanted = pathOf(request);
        const found = [...cache].find(([path]) =>
          ignoreSearch ? withoutQuery(path) === withoutQuery(wanted) : path === wanted,
        );
        return found && new Response(found[1]);
      },
      put: async (request: string | { url: string }, response: Response) => {
        if (storage === 'full') throw new DOMException('full', 'QuotaExceededError');
        cache.set(pathOf(request), await response.text());
      },
    };
  };
  const caches = {
    open,
    keys: async () => {
      refuse();
      return [...kept.keys()];
    },
    delete: async (name: string) => {
      refuse();
      return kept.delete(name);
    },
  };
  const fetch = async (
    request: string | { url: string; method?: string },
    init: { cache?: string } = {},
  ) => {
    const path = pathOf(request);
    const method = (typeof request === 'string' ? undefined : request.method) ?? 'GET';
    asked.push({ method, path, cache: init.cache });
    return responseOf(await network(path));
  };
  const self = {
    location: new URL('/sw.js', ORIGIN),
    registration: {
      unregister: async () => {
        calls.push('unregister');
        return true;
      },
    },
    clients: {
      claim: async () => {
        calls.push('claim');
      },
    },
    skipWaiting: async () => {
      calls.push('skipWaiting');
    },
    addEventListener: (type: string, listener: (event: unknown) => void) => {
      if (listeners.has(type)) throw new Error(`«${type}» is listened for twice`);
      listeners.set(type, listener);
    },
  };

  const run = compileFunction(writeWorker(build, await workerCode()), ['self', 'caches', 'fetch']);
  run(self, caches, fetch);

  const dispatch = async (type: string, event: object = {}) => {
    const waited: Promise<unknown>[] = [];
    listeners.get(type)?.({
      ...event,
      waitUntil: (promise: Promise<unknown>) => waited.push(Promise.resolve(promise)),
    });
    return waited;
  };
  return {
    kept,
    asked,
    calls,
    install: async () => void (await Promise.all(await dispatch('install'))),
    activate: async () => void (await Promise.all(await dispatch('activate'))),
    request: async (path, { method = 'GET', mode = 'cors' } = {}) => {
      let answer: Promise<Response> | undefined;
      const waited = await dispatch('fetch', {
        request: { url: new URL(path, ORIGIN).href, method, mode },
        respondWith: (given: Response | Promise<Response>) => {
          answer = Promise.resolve(given);
        },
      });
      if (!answer) return 'untouched';
      const response = await answer;
      await Promise.all(waited);
      if (response.type === 'error') throw new TypeError('network error');
      return response;
    },
  };
}
