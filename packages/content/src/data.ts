import careJson from './care.json';
import { careSchema } from './care-schema';
import clanJson from './clan.json';
import { clanSchema } from './clan-schema';
import musguinJson from './species/musguin.json';
import { speciesSchema } from './species-schema';

/** The content of the game. Importing this module fails if a file does not match its schema. */
export const care = careSchema.parse(careJson);
export const clan = clanSchema.parse(clanJson);
/** Every Species ever published, retired ones included. */
export const species = [musguinJson].map((json) => speciesSchema.parse(json));
