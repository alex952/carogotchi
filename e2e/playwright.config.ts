import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import { readLocalPorts } from '../apps/web/local-ports';

// Set E2E_BASE_URL to run against a deployed environment; no local server is then started.
const externalUrl = process.env.E2E_BASE_URL;
// E2E_TARGET=preview runs against the built output instead of the dev server.
const builtOutput = process.env.E2E_TARGET === 'preview';
// `e2e:ci` sets it: the tests tagged `@ci`, on the desktop only those of the platform.
const ciSubset = !!process.env.E2E_CI_SUBSET;
const ports = readLocalPorts();
const baseURL = externalUrl ?? `http://localhost:${builtOutput ? ports.preview : ports.dev}`;

export default defineConfig({
  testDir: './specs',
  forbidOnly: !!process.env.CI,
  retries: 0,
  // One local database: the entry journey resets the PIN of the only clan admin.
  workers: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL, locale: 'es-ES', trace: 'retain-on-failure' },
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
      ...(ciSubset ? { testMatch: 'platform-smoke.spec.ts' } : {}),
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  ...(externalUrl
    ? {}
    : {
        webServer: {
          command: builtOutput ? 'pnpm preview' : 'pnpm dev',
          cwd: path.resolve(import.meta.dirname, '..'),
          url: `${baseURL}/api/health`,
          // A preview that is already running may serve an older build.
          reuseExistingServer: !process.env.CI && !builtOutput,
          timeout: 120_000,
        },
      }),
});
