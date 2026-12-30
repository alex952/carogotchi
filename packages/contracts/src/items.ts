import { z } from 'zod';
import { idSchema } from './clan';
import { grantedEggSchema } from './collection';

/** Of the content of the game. Which ones exist is not part of the contract (AD-10). */
export const itemIdSchema = z.string().regex(/^[a-z][a-z0-9-]{0,31}$/);

export const itemStackSchema = z.object({ itemId: itemIdSchema, quantity: z.int().min(1) });

export type ItemStack = z.infer<typeof itemStackSchema>;

/** `GET /api/items` */
export const itemsResponseSchema = z.object({
  serverNow: z.int(),
  /** Whose list it is: an empty one says nothing else about it. */
  memberId: idSchema,
  /** In the order of the content, without those of which none is left. */
  items: z.array(itemStackSchema).max(50),
});

export type ItemsResponse = z.infer<typeof itemsResponseSchema>;

/** The actions that an item can go with: food with `feed`, a toy with `play`, medicine with `heal`. */
export const itemActionSchema = z.enum(['feed', 'play', 'heal']);

export type ItemAction = z.infer<typeof itemActionSchema>;

/** Why an item was given. */
export const itemGrantReasonSchema = z.enum(['care_day', 'play_day', 'hatch', 'evolve']);

export type ItemGrantReason = z.infer<typeof itemGrantReasonSchema>;

const grantedItemSchema = z.object({ kind: z.literal('item'), itemId: itemIdSchema });

const grantedOneSchema = z.discriminatedUnion('kind', [grantedItemSchema, grantedEggSchema]);

/** Something that a command has given. */
export type Granted = z.infer<typeof grantedOneSchema>;

const KNOWN_KINDS: readonly string[] = ['item', 'egg'] satisfies readonly Granted['kind'][];

/**
 * What a command has given, in order: the item of the day of care, that of the day of play, that of
 * the milestone and then the eggs. Reading it leaves out the kinds that this web does not know, so
 * that a page left open goes on (AD-44). An item or an egg without what it has to bring is still a
 * fault.
 */
export const grantedSchema = z
  .array(
    z.union([
      grantedOneSchema,
      z.object({ kind: z.string().refine((kind) => !KNOWN_KINDS.includes(kind)) }),
    ]),
  )
  .transform((entries) =>
    entries.filter((entry): entry is Granted => KNOWN_KINDS.includes(entry.kind)),
  );
