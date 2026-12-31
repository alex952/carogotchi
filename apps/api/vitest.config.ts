import path from 'node:path';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';
import { TEST_SECRETS } from './test/support/secrets.ts';

// Two projects: `platform` runs inside workerd against a local D1, `node` runs
// repository-wide checks (imports, configuration, migrations, CI) in plain Node.
export default defineConfig({
  test: {
    projects: [
      {
        plugins: [
          cloudflareTest(async () => ({
            wrangler: { configPath: path.join(import.meta.dirname, 'wrangler.jsonc') },
            miniflare: {
              bindings: {
                TEST_MIGRATIONS: await readD1Migrations(
                  path.join(import.meta.dirname, 'migrations'),
                ),
                PUBLIC_ORIGIN: 'http://localhost:5173',
                // Also keeps the values of a local `.dev.vars` out of the tests.
                ...TEST_SECRETS,
              },
            },
          })),
        ],
        test: {
          name: 'platform',
          include: [
            'test/{platform,entry,pin-session,entry-notices,clan-name,families,members,clan-day,adoption,care,growth-names,care-retirement,metrics,items,collection,social,friendship,wall}/**/*.test.ts',
            'src/**/*.unit.test.ts',
          ],
          setupFiles: [path.join(import.meta.dirname, 'test/support/apply-migrations.ts')],
        },
      },
      {
        test: {
          name: 'node',
          environment: 'node',
          include: ['test/node/**/*.test.ts'],
        },
      },
    ],
  },
});
