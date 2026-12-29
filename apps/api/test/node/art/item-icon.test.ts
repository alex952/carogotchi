/** Story 4.1: which drawing the page takes for an item. The page itself is in `backpack.spec.ts`. */
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { fromArtLegend } from '../../../../web/src/app/art-legend.ts';
import { ITEM_ICONS, UNKNOWN_ITEM } from '../../../../web/src/app/item-icon-maps.ts';

interface Drawn {
  readonly props: { readonly rows: readonly string[]; readonly scale: number };
}

/** By its path, because this suite is type-checked without JSX. */
const { ItemIcon } = (await import(
  path.resolve(import.meta.dirname, '../../../../web/src/app/item-icon.tsx')
)) as { ItemIcon: (props: { itemId: string; scale: 2 | 3 }) => Drawn };

describe('`ItemIcon`', () => {
  it('E04-REQ-27: takes the drawing of each item', () => {
    for (const [itemId, map] of Object.entries(ITEM_ICONS)) {
      expect(ItemIcon({ itemId, scale: 3 }).props, itemId).toEqual({
        rows: fromArtLegend(map),
        scale: 3,
      });
    }
  });

  it('E04-REQ-27: takes `UNKNOWN_ITEM` for one of the content without a drawing', () => {
    expect(ItemIcon({ itemId: 'without-a-drawing', scale: 2 }).props).toEqual({
      rows: fromArtLegend(UNKNOWN_ITEM),
      scale: 2,
    });
  });
});
