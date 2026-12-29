/** Scans for the items: no id of one in code (E04-REQ-04) and one owner of each table (AD-62). */
import { describe, expect, it } from 'vitest';
import { read, sources, stripComments } from '../support/repo';

interface ItemOfTheFile {
  readonly id: string;
  readonly name: string;
}

const ITEMS = JSON.parse(read('packages/content/src/items.json')) as ItemOfTheFile[];
/** Data: the drawing of each item, by its id. */
const ICON_MAPS = 'apps/web/src/app/item-icon-maps.ts';

/** The code of every production source, without its comments. */
const CODE = sources().map((file) => ({ file, code: stripComments(read(file)) }));

describe('no item in code', () => {
  it('E04-REQ-04 (control): reads the nine ids, and the scan finds them in the drawings', () => {
    expect(ITEMS).toHaveLength(9);
    const drawings = CODE.find(({ file }) => file === ICON_MAPS)?.code ?? '';
    for (const { id } of ITEMS) expect(drawings).toMatch(new RegExp(`\\b${id}\\b`));
  });

  it('E04-REQ-04: no production source names an item, by its id or by its name', () => {
    const offenders = CODE.filter(({ file }) => file !== ICON_MAPS).flatMap(({ file, code }) =>
      ITEMS.flatMap(({ id, name }) => [id, name])
        // `\b` does not know the accented letters.
        .filter((word) => new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, 'iu').test(code))
        .map((word) => `${file}: ${word}`),
    );

    expect(offenders).toEqual([]);
  });
});

describe('who writes each table', () => {
  const writersOf = (table: string) =>
    CODE.filter(({ code }) =>
      new RegExp(
        `\\b(INSERT\\s+(OR\\s+\\w+\\s+)?INTO|REPLACE\\s+INTO|UPDATE|DELETE\\s+FROM)\\s+${table}\\b`,
        'i',
      ).test(code),
    ).map(({ file }) => file);

  it('E04-REQ-08: only `features/items` writes `item_stacks`', () => {
    const writers = writersOf('item_stacks');

    expect(writers).not.toEqual([]);
    expect(writers.filter((file) => !file.startsWith('apps/api/src/features/items/'))).toEqual([]);
  });

  it('E04-REQ-13: only `features/grants` writes `grants`', () => {
    const writers = writersOf('grants');

    expect(writers).not.toEqual([]);
    expect(writers.filter((file) => !file.startsWith('apps/api/src/features/grants/'))).toEqual([]);
  });

  it('E04-REQ-08: `items` does not import `care`, and `grants` imports neither', () => {
    const imports = (folder: string, forbidden: RegExp) =>
      CODE.filter(({ file }) => file.startsWith(`apps/api/src/features/${folder}/`))
        .filter(({ code }) => forbidden.test(code))
        .map(({ file }) => file);

    expect(imports('items', /from\s+['"][^'"]*\/care\//)).toEqual([]);
    expect(imports('grants', /from\s+['"][^'"]*\/(care|items)\//)).toEqual([]);
  });
});
