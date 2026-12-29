/** The `test` of every spec file: it takes each worker to its own server. */
import { test as base } from '@playwright/test';
import { emptyDatabase } from './database';
import { localServerOfWorker, serverPerWorker } from './local-server.ts';

export * from '@playwright/test';

/** The spec file that the database of this worker was last emptied for. */
let emptiedFor: string | undefined;

export const test = base.extend<{ emptyDatabasePerFile: undefined }>({
  baseURL: async ({ baseURL }, use) => use(serverPerWorker ? localServerOfWorker().url : baseURL),
  // No spec file finds what another left behind, whichever worker it runs in.
  emptyDatabasePerFile: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright requires the braces.
    async ({}, use, { file }) => {
      if (serverPerWorker && file !== emptiedFor) {
        emptyDatabase();
        emptiedFor = file;
      }
      await use(undefined);
    },
    { auto: true },
  ],
});
