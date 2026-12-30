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

/** How a screen reader names it: «Baya, tienes 3». */
export const labelOf = ({ item, quantity }: HeldItem): string => `${item.name}, tienes ${quantity}`;

const ACTIONS: Record<Item['kind'], ItemAction> = { food: 'feed', toy: 'play', medicine: 'heal' };

/** The care that spends it, by its `kind`. */
export const actionOf = ({ kind }: Item): ItemAction => ACTIONS[kind];

/**
 * Those of a list that this web knows, in its order, and with `action` only the ones for it. None
 * while there is no list. This page can be older than the server: an item that its content does not
 * have is left out.
 */
export function heldOf(known: ItemsResponse | undefined, action?: ItemAction): readonly HeldItem[] {
  return (known?.items ?? []).flatMap(({ itemId, quantity }) => {
    const item = findItem(itemId);
    return item && (!action || actionOf(item) === action) ? [{ item, quantity }] : [];
  });
}

/** «la baya», of the one that is held. The article comes from `nameWithArticle`. */
const definite = ({ nameWithArticle }: Item): string =>
  nameWithArticle.replace(/^una /, 'la ').replace(/^un /, 'el ');

/** «¿Usar la baya con Musgo?» */
export const questionOf = (item: Item, petName: string): string =>
  `¿Usar ${definite(item)} con ${petName}?`;

/** «¿Regalar la baya a Musgo?», to the Carogotchi of another. */
export const giftQuestionOf = (item: Item, petName: string): string =>
  `¿Regalar ${definite(item)} a ${petName}?`;

/**
 * «¡Has ganado una baya!» for each item, in their order. An egg has a screen of its own. Without
 * those of an item that the content of this web does not have yet: a page left open is older than the
 * server.
 */
export function winsOf(granted: readonly Granted[] = []): readonly Message[] {
  return granted.flatMap((entry) => {
    const item = entry.kind === 'item' ? findItem(entry.itemId) : undefined;
    return item ? { text: `¡Has ganado ${item.nameWithArticle}!`, done: true } : [];
  });
}
