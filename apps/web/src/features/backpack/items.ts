/** What the web says of the items. Their names and effects come from the content (D-E04-23). */
import { findItem } from '@caromagotchi/content/items';
import type { Item } from '@caromagotchi/content/items-schema';
import type { Granted } from '@caromagotchi/contracts/items';
import type { Message } from '../../app/toast-queue';

/** What a segment of a meter stands for, as the server counts them. */
const SEGMENT = 1440;

const inSegments = (value: number): number => Math.ceil(value / SEGMENT);

/** A row of the sheet of an item: what it raises, in segments of a meter, or that it heals. */
export type ItemEffect =
  | { readonly raises: 'food' | 'happiness'; readonly segments: number }
  | { readonly raises: 'health' };

/** Food before happiness. The energy that a toy costs is not said. */
export function effectsOf(item: Item): readonly ItemEffect[] {
  switch (item.kind) {
    case 'food': {
      const { food, happiness } = item.effect;
      return [
        { raises: 'food', segments: inSegments(food) },
        ...(happiness ? [{ raises: 'happiness', segments: inSegments(happiness) } as const] : []),
      ];
    }
    case 'toy':
      return [{ raises: 'happiness', segments: inSegments(item.effect.happiness) }];
    case 'medicine':
      return [{ raises: 'health' }];
  }
}

/**
 * «¡Has ganado una baya!» for each one, in their order. Without those of an item that the content of
 * this web does not have yet: a page left open is older than the server.
 */
export function winsOf(granted: readonly Granted[] = []): readonly Message[] {
  return granted.flatMap(({ itemId }) => {
    const item = findItem(itemId);
    return item ? { text: `¡Has ganado ${item.nameWithArticle}!`, done: true } : [];
  });
}
