import { z } from 'zod';

export const emoteSchema = z.strictObject({
  /** Stable for ever, and also in the closed list of `contracts` (D-E06-23). */
  id: z.string().regex(/^[a-z][a-z0-9-]{0,31}$/),
  name: z.string().min(1),
  /** Nobody can send it any more. What was sent keeps its id. */
  retired: z.boolean(),
});
export type Emote = z.infer<typeof emoteSchema>;

/** `emotes.json`, in the order in which the sheet shows them. */
export const emotesSchema = z
  .array(emoteSchema)
  .min(1)
  .refine((emotes) => new Set(emotes.map(({ id }) => id)).size === emotes.length, 'repeated id');
