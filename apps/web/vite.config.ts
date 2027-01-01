import { cloudflare } from '@cloudflare/vite-plugin';
import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';
import { readLocalPorts } from './local-ports.ts';
import { serviceWorker } from './scripts/sw/plugin.ts';

const ports = readLocalPorts();
// The browser tests serve several times at once, each with a database and a Vite cache of its own.
const { CARO_STATE: ownState } = process.env;

export default defineConfig(({ command }) => {
  // `pnpm preview` serves the build on its own port. A build to deploy gets no port of this
  // machine: its origin comes with `--var`.
  const port = process.env.LOCAL_PREVIEW
    ? ports.preview
    : command === 'serve'
      ? ports.dev
      : undefined;
  return {
    ...(ownState ? { cacheDir: `${ownState}/vite` } : {}),
    plugins: [
      preact(),
      cloudflare({
        configPath: '../api/wrangler.jsonc',
        // Shared with `wrangler d1 migrations apply --local`, which runs in apps/api.
        persistState: { path: ownState ?? '../api/.wrangler/state' },
        // Several that start at once would fight over the port of the debugger.
        ...(ownState ? { inspectorPort: false } : {}),
        config: port ? { vars: { PUBLIC_ORIGIN: `http://localhost:${port}` } } : {},
      }),
      // The switch-off: a deploy with it takes the worker away from every device (AD-83).
      serviceWorker(process.env.SW_DISABLED === '1'),
    ],
    // Inlined `data:` assets would break the `default-src 'self'` policy.
    build: { assetsInlineLimit: 0 },
    // Same headers as public/_headers, which the dev server does not read for the page.
    server: {
      port: ports.dev,
      strictPort: true,
      headers: {
        'Content-Security-Policy':
          "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
        'Referrer-Policy': 'same-origin',
        'X-Content-Type-Options': 'nosniff',
      },
    },
    preview: { port: ports.preview, strictPort: true },
  };
});
