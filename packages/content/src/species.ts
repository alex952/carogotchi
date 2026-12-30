import caracolaJson from './species/caracola.json';
import chispinJson from './species/chispin.json';
import faroleteJson from './species/farolete.json';
import lunillaJson from './species/lunilla.json';
import musguinJson from './species/musguin.json';
import nubeloJson from './species/nubelo.json';
import rocalinJson from './species/rocalin.json';
import trenzoJson from './species/trenzo.json';
import { type Species, speciesSchema } from './species-schema';

/**
 * Every Species ever published, retired ones included, in the order of the catalogue, which is also
 * that of the draw. Apart from `data.ts`, so that the web takes the names and the rarity without the
 * rest of the content.
 */
export const species: Species[] = [
  musguinJson,
  nubeloJson,
  rocalinJson,
  chispinJson,
  caracolaJson,
  lunillaJson,
  trenzoJson,
  faroleteJson,
].map((json) => speciesSchema.parse(json));

/** Also a retired one. `undefined` for an id that this content does not have. */
export const findSpecies = (id: string): Species | undefined =>
  species.find((one) => one.id === id);
