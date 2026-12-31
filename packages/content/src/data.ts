import careJson from './care.json';
import { careSchema } from './care-schema';
import clanJson from './clan.json';
import { clanSchema } from './clan-schema';
import dropsJson from './drops.json';
import { items } from './items';
import { dropsSchemaFor } from './items-schema';
import limitsJson from './limits.json';
import { limitsSchema } from './limits-schema';
import { findSpecies } from './species';
import type { Species } from './species-schema';

export { emotes, findEmote } from './emotes';
export { friendship } from './friendship';
export { findItem, items } from './items';
export { species } from './species';

/** The content of the game. Importing this module fails if a file does not match its schema. */
export const care = careSchema.parse(careJson);
export const clan = clanSchema.parse(clanJson);
/** What each occasion can give. Which item comes out is for `pick` of `rules` to say. */
export const drops = dropsSchemaFor(items).parse(dropsJson);
/** Of each Member and Clan day. */
export const limits = limitsSchema.parse(limitsJson);

/** Also a retired one: whoever has it keeps it. An id without content is a fault of the game. */
export function speciesById(id: string): Species {
  const found = findSpecies(id);
  if (!found) throw new Error(`No Species with the id «${id}» in the content`);
  return found;
}
