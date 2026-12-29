/** Scans for the rules of care: no Species id in code, and `packages/rules` pure. */
import { describe, expect, it } from 'vitest';
import { read, sources, stripComments, walk } from '../support/repo';

const SPECIES_FILES = walk('packages/content/src/species').filter((file) => file.endsWith('.json'));
const SPECIES_IDS = SPECIES_FILES.map((file) => (JSON.parse(read(file)) as { id: string }).id);
const CATALOGUE = 'packages/content/src/species.ts';
/** Generated: it lists the sheets by id, as the content lists the Species (CONTRACTS-3.1.md). */
const MANIFEST = 'apps/web/src/scene/manifest.ts';

/** `species.ts` may import the JSON file of each Species and use what it imported. */
function withoutSpeciesImports(code: string): string {
  let rest = code;
  for (const id of SPECIES_IDS) {
    const imported = new RegExp(`^import (\\w+) from '\\./species/${id}\\.json';$`, 'm');
    const name = imported.exec(rest)?.[1];
    rest = rest.replace(imported, '');
    if (name) rest = rest.replace(new RegExp(`\\b${name}\\b`, 'g'), 'speciesJson');
  }
  return rest;
}

describe('no Species id in code (E02-REQ-24)', () => {
  it('reads the ids from the content', () => {
    expect(SPECIES_IDS.length).toBeGreaterThan(0);
    expect(sources()).toContain(CATALOGUE);
  });

  it('no production source names a Species', () => {
    const scannedFiles = sources().filter((file) => file !== MANIFEST);
    const offenders = scannedFiles.flatMap((file) => {
      const code = stripComments(read(file));
      const scanned = (file === CATALOGUE ? withoutSpeciesImports(code) : code).toLowerCase();
      return SPECIES_IDS.filter((id) => scanned.includes(id)).map((id) => `${file}: ${id}`);
    });
    expect(offenders).toEqual([]);
  });

  it('E02-REQ-25: no production source names the time zone of the Clan', () => {
    const offenders = sources().filter((file) =>
      stripComments(read(file)).includes('Europe/Madrid'),
    );
    expect(offenders).toEqual([]);
  });
});

describe('packages/rules is pure (E02-REQ-20)', () => {
  const RULES = sources().filter((file) => file.startsWith('packages/rules/src/'));
  const IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g;
  const FORBIDDEN =
    /\b(Date|Intl|performance|crypto|console|process|setTimeout|setInterval|setImmediate|queueMicrotask|fetch)\b|Math\s*\.\s*random/g;

  it('has sources to scan', () => expect(RULES).toContain('packages/rules/src/care.ts'));

  it('has no runtime dependencies', () => {
    const manifest = JSON.parse(read('packages/rules/package.json')) as Record<string, unknown>;
    for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
      expect(manifest[field], field).toBeUndefined();
    }
  });

  it('imports only relative paths', () => {
    const offenders = RULES.flatMap((file) =>
      [...stripComments(read(file)).matchAll(IMPORT)]
        .map((match) => match[1] as string)
        .filter((specifier) => !specifier.startsWith('.'))
        .map((specifier) => `${file}: ${specifier}`),
    );
    expect(offenders).toEqual([]);
  });

  it('uses no I/O, clock, randomness, locale or timers', () => {
    const offenders = RULES.flatMap((file) =>
      (stripComments(read(file)).match(FORBIDDEN) ?? []).map((found) => `${file}: ${found}`),
    );
    expect(offenders).toEqual([]);
  });
});
