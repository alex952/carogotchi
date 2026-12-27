import { z } from 'zod';

const points = z.int().positive();

/** `care.json`: the figures of care shared by every Species. */
export const careSchema = z.strictObject({
  statMax: points,
  segment: points,
  low: points,
  sickAfterSadMinutes: z.int().positive(),
  /** Game commands that one Member may save per Clan day (D-E02-15). */
  dailyCommandMax: z.int().positive(),
  actions: z.strictObject({
    feed: z.strictObject({ food: points }),
    clean: z.strictObject({ hygiene: points }),
    play: z.strictObject({ happiness: points, energyCost: points }),
    heal: z.strictObject({ floor: points }),
  }),
});
export type Care = z.infer<typeof careSchema>;
