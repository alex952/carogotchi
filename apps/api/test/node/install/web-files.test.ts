/**
 * Story 9.1: the manifest, the page and its headers, by their text (CONTRACTS-9.1.md, R436, R441 and R442).
 * How they are served is in `e2e/specs/install.spec.ts`, on the built output. Story 9.2: the headers of
 * `/sw.js` and what its sources must not have (CONTRACTS-9.2.md, R482, R483, R516, R524 and R525).
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { read, sources, stripComments, walk } from '../../support/repo';
import { decodePng, WEB } from '../art/support';

interface ManifestIcon {
  readonly src: string;
  readonly sizes: string;
  readonly type: string;
  readonly purpose: string;
}

describe('the manifest (R436)', () => {
  const manifest = () =>
    JSON.parse(read('apps/web/public/manifest.webmanifest')) as Record<string, unknown> & {
      readonly icons: readonly ManifestIcon[];
    };

  it('E09-REQ-01, E09-REQ-02 (R436): has exactly these fields', () => {
    const { icons, ...fields } = manifest();

    expect(fields).toEqual({
      name: 'Caromagotchi',
      short_name: 'Caromagotchi',
      lang: 'es',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      theme_color: '#E4685D',
      background_color: '#F3DFC1',
    });
    expect(icons.map(({ src, purpose }) => [src, purpose])).toEqual([
      ['/icons/icon-192.png', 'any'],
      ['/icons/icon-512.png', 'any'],
      ['/icons/icon-maskable-512.png', 'maskable'],
    ]);
  });

  it('E09-REQ-01 (R436): says of each icon the type and the size that its PNG has', () => {
    for (const { src, sizes, type, ...rest } of manifest().icons) {
      const { signature, width, height } = decodePng(readFileSync(path.join(WEB, 'public', src)));
      expect(signature, src).toBe('89504e470d0a1a0a');
      expect([type, sizes], src).toEqual(['image/png', `${width}x${height}`]);
      expect(Object.keys(rest), src).toEqual(['purpose']);
    }
  });
});

describe('the headers (R441)', () => {
  /** What each path of `_headers` adds and, with «! », what it takes away. */
  const blocks = () => {
    const found = new Map<string, string[]>();
    let current: string[] = [];
    for (const line of read('apps/web/public/_headers').split('\n')) {
      if (!line.trim() || line.startsWith('#')) continue;
      if (/^\s/.test(line)) current.push(line.trim());
      else {
        expect(found.has(line.trim()), `${line} only once`).toBe(false);
        current = [];
        found.set(line.trim(), current);
      }
    }
    return found;
  };

  it('E09-REQ-08 (R441): the manifest is asked for again each time, with its type', () => {
    expect(blocks().get('/manifest.webmanifest')?.sort()).toEqual([
      'Cache-Control: no-cache',
      'Content-Type: application/manifest+json',
    ]);
  });

  it('E09-REQ-08 (R441): an icon is kept for a day', () => {
    expect(blocks().get('/icons/*')).toEqual(['Cache-Control: public, max-age=86400']);
  });

  it('E09-REQ-30 (R482): the worker is asked for again each time, and may have the whole site', () => {
    expect(blocks().get('/sw.js')?.sort()).toEqual([
      'Cache-Control: no-cache',
      'Service-Worker-Allowed: /',
    ]);
  });

  it('E09-REQ-08, E09-REQ-19, E09-REQ-30 (R441, R483): the policy is the one of before, without `manifest-src` nor `worker-src`', () => {
    const policies = [...blocks().values()]
      .flat()
      .filter((line) => /^!? ?Content-Security/i.test(line));

    expect(policies).toEqual([
      "Content-Security-Policy: default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    ]);
  });
});

describe('the page (R442)', () => {
  const head = () => {
    const html = read('apps/web/index.html').replace(/<!--[\s\S]*?-->/g, '');
    return html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
  };
  /** The attributes of each tag of that name, in order. */
  const tags = (name: string, text = head()) =>
    [...text.matchAll(new RegExp(`<${name}\\b([^>]*)>`, 'g'))].map(([, attributes = '']) =>
      Object.fromEntries(
        [...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]),
      ),
    );

  it.each([
    ['viewport', 'width=device-width, initial-scale=1, viewport-fit=cover'],
    ['theme-color', '#E4685D'],
    ['mobile-web-app-capable', 'yes'],
    ['apple-mobile-web-app-title', 'Caromagotchi'],
  ])('E09-REQ-03, E09-REQ-09 (R442): `%s`, once', (name, content) => {
    expect(tags('meta').filter((tag) => tag.name === name)).toEqual([{ name, content }]);
  });

  it('E09-REQ-03 (R442): links the manifest and the icon of iOS, and no start image', () => {
    const links = tags('link').filter(({ rel }) => rel !== 'stylesheet');

    expect(links).toEqual([
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon-180.png' },
    ]);
  });

  it('E09-REQ-03 (R442): has no other script than that of the game, and no service worker', () => {
    const html = read('apps/web/index.html');

    expect(tags('script', html)).toEqual([{ type: 'module', src: '/src/main.tsx' }]);
    expect(html).not.toMatch(/service-?worker/i);
  });

  it('E09-REQ-03 (R442): there is no script in `public/`: the build writes `/sw.js`', () => {
    const published = walk('apps/web/public').filter((file) => !/\/(sprites|icons)\//.test(file));

    expect(published.filter((file) => /\.(m?js|ts)$/.test(file))).toEqual([]);
  });
});

describe('the sources of the worker (R516, R524, R525)', () => {
  const ours = () => [...walk('apps/web/src/sw'), ...walk('apps/web/scripts/sw')];

  it('E09-REQ-21 (R524): name nothing of Cloudflare, and import only from Node, Vite and themselves', () => {
    const files = ours().filter((file) => file.endsWith('.ts'));
    expect(files, 'control').toContain('apps/web/src/sw/sw.ts');

    for (const file of files) {
      const text = read(file);
      expect(text, file).not.toMatch(/cloudflare|wrangler|miniflare|workerd/i);
      const imported = [...stripComments(text).matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)];
      for (const [, name] of imported) expect(name, file).toMatch(/^(node:|vite$|\.{1,2}\/)/);
    }
  });

  it('E09-REQ-45 (R525): the page never asks for a second piece of its code', () => {
    const found = sources().filter(
      (file) => file.startsWith('apps/web/src/') && /\bimport\s*\(/.test(stripComments(read(file))),
    );

    expect(found).toEqual([]);
  });

  it('E09-REQ-44 (R516): only `vite.config.ts` reads the switch-off, which is exactly `1`', () => {
    const files = [
      ...sources(),
      ...walk('apps/web/scripts'),
      'apps/web/vite.config.ts',
      'apps/api/wrangler.jsonc',
    ];

    expect(files.filter((file) => stripComments(read(file)).includes('SW_DISABLED'))).toEqual([
      'apps/web/vite.config.ts',
    ]);
    expect(read('apps/web/vite.config.ts')).toMatch(
      /serviceWorker\(process\.env\.SW_DISABLED === '1'\)/,
    );
  });
});
