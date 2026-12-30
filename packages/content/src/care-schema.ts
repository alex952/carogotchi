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
  /** What each help of another Member adds (D-E06-03), and how many heal one that is sick. */
  help: z.strictObject({
    feed: z.strictObject({ food: points }),
    clean: z.strictObject({ hygiene: points }),
    cheer: z.strictObject({ happiness: points }),
    sickHelpsToRecover: z.int().positive(),
  }),
});
export type Care = z.infer<typeof careSchema>;
