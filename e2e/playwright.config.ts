import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import {
  builtOutput,
  localServer,
  READY,
  serverPerWorker,
  workerCount,
} from './support/local-server.ts';

// Set E2E_BASE_URL to run against a deployed environment; no local server is then started.
const externalUrl = process.env.E2E_BASE_URL;
// `e2e:ci` sets it: the tests tagged `@ci`, on the desktop only those of the platform.
const ciSubset = !!process.env.E2E_CI_SUBSET;
// `e2e:all` sets E2E_ALL: every test on both projects, as always against a deployed environment.
const everything = !!process.env.E2E_ALL || !!externalUrl;
// With a server per worker, `support/test.ts` gives each its own.
const baseURL = externalUrl ?? localServer(0).url;
const cwd = import.meta.dirname;

const SMOKE = 'platform-smoke.spec.ts';

export default defineConfig({
  testDir: './specs',
  forbidOnly: !!process.env.CI,
  retries: 0,
  // The tests of a file share a database, where the entry journey resets the PIN of the only clan
  // admin, so they run one at a time. Files run in parallel, each worker with its own database.
  fullyParallel: false,
  workers: workerCount,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    locale: 'es-ES',
    trace: 'retain-on-failure',
    // `page.route` sees nothing of what a service worker answers. Only its own spec file allows it.
    serviceWorkers: 'block',
  },
  projects: [
    {
      name: 'mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 360, height: 740 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'desktop',
      ...(ciSubset ? { testMatch: SMOKE } : {}),
      // What only a wide window or a mouse can tell. Everything else runs on `mobile` alone.
      ...(ciSubset || everything ? {} : { grep: [/@desktop/, new RegExp(SMOKE)] }),
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  ...(externalUrl
    ? {}
    : {
        webServer: serverPerWorker
          ? {
              command: 'node serve-workers.ts',
              cwd,
              wait: { stdout: new RegExp(READY) },
              timeout: 120_000,
            }
          : {
              command: builtOutput ? 'pnpm preview' : 'pnpm dev',
              cwd: path.resolve(cwd, '..'),
              url: `${baseURL}/api/health`,
              // A preview that is already running may serve an older build.
              reuseExistingServer: !process.env.CI && !builtOutput,
              timeout: 120_000,
            },
      }),
});
