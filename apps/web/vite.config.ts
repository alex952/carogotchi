import { cloudflare } from '@cloudflare/vite-plugin';
import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';

const PREVIEW_PORT = 4173;

export default defineConfig({
  plugins: [
    preact(),
    cloudflare({
      configPath: '../api/wrangler.jsonc',
      // Shared with `wrangler d1 migrations apply --local`, which runs in apps/api.
      persistState: { path: '../api/.wrangler/state' },
      // `pnpm preview` serves the build on its own port; a deploy passes its origin with `--var`.
      config: process.env.LOCAL_PREVIEW
        ? { vars: { PUBLIC_ORIGIN: `http://localhost:${PREVIEW_PORT}` } }
        : {},
    }),
  ],
  // Inlined `data:` assets would break the `default-src 'self'` policy.
  build: { assetsInlineLimit: 0 },
  // Same headers as public/_headers, which the dev server does not read for the page.
  server: {
    port: 5173,
    strictPort: true,
    headers: {
      'Content-Security-Policy':
        "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
      'Referrer-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
    },
  },
  preview: { port: PREVIEW_PORT, strictPort: true },
});
