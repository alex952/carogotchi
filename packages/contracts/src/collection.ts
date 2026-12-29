/** The Species and the eggs. It imports only `clan.ts`: `items.ts` and `carogotchi.ts` import it. */
import { z } from 'zod';
import { idSchema } from './clan';

/** Of the content of the game. Which ones exist is not part of the contract (AD-10). */
export const speciesIdSchema = z.string().min(1);

/**
 * Why an egg was granted, as its row and its fact keep it. Closed, because a fact can never be
 * corrected (D-E05-17). E07 adds that of a friendship.
 */
export const eggGrantReasonSchema = z.enum(['adoption', 'streak', 'evolve']);

export type EggGrantReason = z.infer<typeof eggGrantReasonSchema>;

/** The same in an answer: open, so that a page left open reads a reason that it does not know. */
const eggReasonSchema = z.string().min(1);

/** An egg of the Member that waits until there is room at home. It never expires. */
export const pendingEggSchema = z.object({
  /** What `POST /api/eggs/{id}/claim` takes. */
  grantId: idSchema,
  /** Drawn when it was granted. The web paints its egg and does not name it (D-E05-37). */
  speciesId: speciesIdSchema,
  reason: eggReasonSchema,
});

export type PendingEgg = z.infer<typeof pendingEggSchema>;

/** An egg among what a command has given: the same that the list then has in `pendingEggs`. */
export const grantedEggSchema = pendingEggSchema.extend({ kind: z.literal('egg') });

/** `POST /api/eggs/{id}/claim`. Its answer is `carogotchiResponseSchema`, with 201. */
export const claimEggRequestSchema = z.strictObject({
  /** As `commandIdSchema` of `carogotchi.ts`. */
  commandId: idSchema,
});

export type ClaimEggRequest = z.infer<typeof claimEggRequestSchema>;
