import itemsJson from './items.json';
import { type Item, itemsSchema } from './items-schema';

/**
 * Every item ever published, retired ones included. Apart from `data.ts`, so that the web takes the
 * items without the Species and the figures of care.
 */
export const items = itemsSchema.parse(itemsJson);

/** Also a retired one. `undefined` for an id that this content does not have. */
export const findItem = (id: string): Item | undefined => items.find((item) => item.id === id);
