import { z } from 'zod';
import { speciesIdSchema } from './species-schema';

/** `clan.json`: what is fixed for the whole Clan. */
export const clanSchema = z.strictObject({
  /** IANA name of the zone of the Clan day (AD-9). */
  timeZone: z.string().min(1),
  /** Provisional until a person sets it, before the game opens. */
  openingDay: z.iso.date(),
  adoptionSpeciesIds: z.array(speciesIdSchema).min(1),
  /** How many Carogotchis, eggs included, a Member has at home at most (D-E05-01). */
  homeMax: z.int().positive(),
});
export type Clan = z.infer<typeof clanSchema>;
