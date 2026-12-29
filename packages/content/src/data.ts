import careJson from './care.json';
import { careSchema } from './care-schema';
import clanJson from './clan.json';
import { clanSchema } from './clan-schema';
import dropsJson from './drops.json';
import { items } from './items';
import { dropsSchemaFor } from './items-schema';
import musguinJson from './species/musguin.json';
import { type Species, speciesSchema } from './species-schema';

export { findItem, items } from './items';

/** The content of the game. Importing this module fails if a file does not match its schema. */
export const care = careSchema.parse(careJson);
export const clan = clanSchema.parse(clanJson);
/** What each occasion can give. Which item comes out is for `pick` of `rules` to say. */
export const drops = dropsSchemaFor(items).parse(dropsJson);
/** Every Species ever published, retired ones included. */
export const species = [musguinJson].map((json) => speciesSchema.parse(json));

/** Also a retired one: whoever has it keeps it. An id without content is a fault of the game. */
export function speciesById(id: string): Species {
  const found = species.find((one) => one.id === id);
  if (!found) throw new Error(`No Species with the id «${id}» in the content`);
  return found;
}
