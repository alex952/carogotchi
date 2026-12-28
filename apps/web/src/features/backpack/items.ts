/** What the web says of the items. Their names and effects come from the content (D-E04-23). */
import type { Item } from '@caromagotchi/content/items-schema';
import type { Granted } from '@caromagotchi/contracts/items';
import type { Message } from '../../app/toast-queue';

/** A row of the sheet of an item: what it raises, in segments of a meter, or that it heals. */
export type ItemEffect =
  | { readonly raises: 'food' | 'happiness'; readonly segments: number }
  | { readonly raises: 'health' };

/** Food before happiness. The energy that a toy costs is not said. */
export function effectsOf(_item: Item): readonly ItemEffect[] {
  throw new Error('not implemented');
}

/**
 * «¡Has ganado una baya!» for each one, in their order. Without those of an item that the content of
 * this web does not have yet: a page left open is older than the server.
 */
export function winsOf(_granted: readonly Granted[] | undefined): readonly Message[] {
  throw new Error('not implemented');
}
