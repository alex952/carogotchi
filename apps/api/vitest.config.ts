import path from 'node:path';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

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
                // Invented values, valid for tests only.
                PUBLIC_ORIGIN: 'http://localhost:5173',
                AUTH_PEPPER: '0'.repeat(64),
              },
            },
          })),
        ],
        test: {
          name: 'platform',
          include: ['test/platform/**/*.test.ts', 'src/**/*.unit.test.ts'],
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
