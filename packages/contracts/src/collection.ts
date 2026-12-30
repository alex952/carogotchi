/**
 * The Species, the eggs and the Carodex. It imports only `clan.ts`: `items.ts` and `carogotchi.ts`
 * import it.
 */
import { z } from 'zod';
import { avatarIdSchema, displayNameSchema, idSchema } from './clan';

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

/** What both Carodex have. Milliseconds since the epoch, as `instantSchema` of `carogotchi.ts`. */
const carodexSchema = z.object({
  serverNow: z.int(),
  /** The Member of the session: on a shared device it may be another one by now (D-E05-22). */
  memberId: idSchema,
  /** How many Species there are to discover, without those retired. */
  total: z.int().min(0),
});

/** `GET /api/carodex` */
export const myCarodexSchema = carodexSchema.extend({
  /** Those that the Member has seen hatch, in the order of the content. */
  discovered: z.array(
    z.object({
      speciesId: speciesIdSchema,
      /** When the first of them hatched. */
      discoveredAt: z.int(),
      /** How many have hatched, at home or resting. */
      owned: z.int().min(0),
    }),
  ),
  streak: z.object({
    /** Days in a row up to today or yesterday; 0 if it is broken. */
    current: z.int().min(0),
    /** The number of days that gives the next egg. */
    nextEggAt: z.int().min(3),
  }),
});

export type MyCarodex = z.infer<typeof myCarodexSchema>;

/** `GET /api/carodex/family` */
export const familyCarodexSchema = carodexSchema.extend({
  /** Those that somebody of the Family has seen hatch, in the order of the content. */
  species: z.array(
    z.object({
      speciesId: speciesIdSchema,
      /** The active Members of the Family of the session that have it, by name. */
      members: z
        .array(z.object({ id: idSchema, displayName: displayNameSchema, avatarId: avatarIdSchema }))
        .min(1)
        .max(12),
    }),
  ),
});

export type FamilyCarodex = z.infer<typeof familyCarodexSchema>;
