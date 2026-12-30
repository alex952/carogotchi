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

/** Of a Species that is drawn. It changes how often it comes, how it looks and how long its egg waits. */
export const raritySchema = z.enum(['common', 'rare', 'very_rare']);
export type Rarity = z.infer<typeof raritySchema>;

const common = {
  id: speciesIdSchema,
  name: z.string().min(1),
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
};

/** `species/*.json`: one Species. That of a friendship is never drawn: it has no rarity or weight. */
export const speciesSchema = z.discriminatedUnion('origin', [
  z.strictObject({
    ...common,
    origin: z.literal('normal'),
    rarity: raritySchema,
    /** Its weight among those of the draw of an egg. */
    drawWeight: z.int().positive(),
  }),
  z.strictObject({ ...common, origin: z.literal('friendship') }),
]);
export type Species = z.infer<typeof speciesSchema>;
