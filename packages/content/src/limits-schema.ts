import { z } from 'zod';

/** `limits.json`: how many times a Member does each thing on a Clan day (AD-94). */
export const limitsSchema = z.strictObject({
  /** Shared by the three kinds of help. */
  help: z.int().positive(),
  gift: z.int().positive(),
  emote: z.int().positive(),
  /** The visits that are written down. Past it, nothing is saved and nobody is told (AD-99). */
  visit: z.int().positive(),
  /** Whichever of theirs goes, and whoever it is with (D-E07-03). */
  date: z.int().positive(),
});
export type Limits = z.infer<typeof limitsSchema>;
