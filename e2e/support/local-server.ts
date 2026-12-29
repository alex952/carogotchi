import path from 'node:path';
import { readLocalPorts } from '../../apps/web/local-ports.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');

interface LocalServer {
  readonly port: number;
  readonly url: string;
  /**
   * Where Wrangler keeps its database. The Vite cache is in it too, and the page asks for what is
   * there by its path: with an `/api/` in it, the tests that intercept the API would catch it.
   */
  readonly state: string;
}

/** `E2E_TARGET=preview` runs against the built output instead of the dev server. */
export const builtOutput = process.env.E2E_TARGET === 'preview';

/**
 * Each worker has a server and a database of its own, on the ports that follow the usual one. In CI,
 * where each shard is a machine, and in `e2e:ci` one worker uses the server of `pnpm preview`.
 */
export const serverPerWorker =
  !process.env.E2E_BASE_URL && !process.env.CI && !process.env.E2E_CI_SUBSET;

/** How many servers and databases there are. `E2E_WORKERS` changes it. */
export const workerCount = serverPerWorker ? Number(process.env.E2E_WORKERS || 4) : 1;
if (!Number.isInteger(workerCount) || workerCount < 1 || workerCount > 50) {
  throw new Error(`E2E_WORKERS must be from 1 to 50, not «${process.env.E2E_WORKERS}»`);
}

/** What `serve-workers.ts` prints when every server answers. */
export const READY = 'Every server of the browser tests answers';

const ports = readLocalPorts();
const usualPort = builtOutput ? ports.preview : ports.dev;

export function localServer(worker: number): LocalServer {
  const port = serverPerWorker ? usualPort + 1 + worker : usualPort;
  const state = serverPerWorker
    ? `e2e/.wrangler/${builtOutput ? 'preview' : 'dev'}-${worker}`
    : 'apps/api/.wrangler/state';
  return { port, url: `http://localhost:${port}`, state: path.join(ROOT, state) };
}

/** That of the worker which asks. A worker that replaces another after a failure inherits it. */
export const localServerOfWorker = () => localServer(Number(process.env.TEST_PARALLEL_INDEX));
