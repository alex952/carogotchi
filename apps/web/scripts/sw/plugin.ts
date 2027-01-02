/** Publishes `/sw.js` with each build. Contracts: `apps/api/test/CONTRACTS-9.2.md`. */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { writeWorker } from './build-line.ts';
import { workerCode } from './compile.ts';
import { swBuild } from './list.ts';

/** `disabled` is the switch-off: `SW_DISABLED=1`, which only `vite.config.ts` reads. */
export function serviceWorker(disabled: boolean): Plugin {
  return {
    name: 'caromagotchi:service-worker',
    apply: 'build',
    // Once Vite has written `index.html`, which is part of the list.
    enforce: 'post',
    applyToEnvironment: ({ name }) => name === 'client',
    async generateBundle(_options, bundle) {
      const files = new Map<string, string | Uint8Array>();
      const { publicDir } = this.environment.config;
      for (const entry of readdirSync(publicDir, { recursive: true, withFileTypes: true })) {
        if (!entry.isFile()) continue;
        const file = path.join(entry.parentPath, entry.name);
        files.set(path.relative(publicDir, file).replaceAll(path.sep, '/'), readFileSync(file));
      }
      for (const [name, file] of Object.entries(bundle)) {
        files.set(name, file.type === 'chunk' ? file.code : file.source);
      }
      const code = await workerCode();
      const source = writeWorker(swBuild(files, code, disabled), code);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}
