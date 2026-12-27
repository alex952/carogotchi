import { z } from 'zod';

const rate = z.int().nonnegative();
const stats = z.strictObject({ food: rate, hygiene: rate, happiness: rate, energy: rate });

const stageRates = z.strictObject({
  awake: stats,
  asleep: z.strictObject({
    food: rate,
    hygiene: rate,
    happiness: rate,
    // Without a gain, a sleeper would never wake up by itself.
    energyGain: z.int().positive(),
  }),
});

/** Stable for ever: a Species is retired with `retired: true`, never removed or reused (AD-10). */
export const speciesIdSchema = z.string().regex(/^[a-z][a-z0-9-]*$/);

/** `species/*.json`: one Species. */
export const speciesSchema = z.strictObject({
  id: speciesIdSchema,
  name: z.string().min(1),
  origin: z.enum(['normal', 'friendship']),
  retired: z.boolean(),
  egg: z.strictObject({
    warmthToHatch: z.int().positive(),
    warmIntervalMinutes: z.int().nonnegative(),
  }),
  hatch: stats,
  stages: z.strictObject({
    baby: stageRates.extend({ minutesWellToEvolve: z.int().positive() }),
    adult: stageRates,
  }),
});
export type Species = z.infer<typeof speciesSchema>;
