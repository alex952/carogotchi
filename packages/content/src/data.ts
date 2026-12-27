import careJson from './care.json';
import { careSchema } from './care-schema';
import clanJson from './clan.json';
import { clanSchema } from './clan-schema';
import musguinJson from './species/musguin.json';
import { type Species, speciesSchema } from './species-schema';

/** The content of the game. Importing this module fails if a file does not match its schema. */
export const care = careSchema.parse(careJson);
export const clan = clanSchema.parse(clanJson);
/** Every Species ever published, retired ones included. */
export const species = [musguinJson].map((json) => speciesSchema.parse(json));

/** Also a retired one: whoever has it keeps it. An id without content is a fault of the game. */
export function speciesById(id: string): Species {
  const found = species.find((one) => one.id === id);
  if (!found) throw new Error(`No Species with the id «${id}» in the content`);
  return found;
}
