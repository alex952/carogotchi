/** What the web says of the items. Their names and effects come from the content (D-E04-23). */
import { findItem } from '@caromagotchi/content/items';
import type { Item } from '@caromagotchi/content/items-schema';
import type { Granted, ItemAction, ItemsResponse } from '@caromagotchi/contracts/items';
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

export interface HeldItem {
  readonly item: Item;
  readonly quantity: number;
}

/** The care that spends it, by its `kind`. */
export function actionOf(_item: Item): ItemAction {
  throw new Error('not implemented');
}

/**
 * Those of a list that this web knows, in its order, and with `action` only the ones for it. None
 * while there is no list.
 */
export function heldOf(
  _known: ItemsResponse | undefined,
  _action?: ItemAction,
): readonly HeldItem[] {
  throw new Error('not implemented');
}

/** «¿Usar la baya con Musgo?» The article comes from `nameWithArticle`. */
export function questionOf(_item: Item, _petName: string): string {
  throw new Error('not implemented');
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
