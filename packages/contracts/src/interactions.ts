/**
 * What a Member does with the Carogotchi of another, and how many times a day (AD-94). Story 6.3
 * adds its requests and answers here.
 */
import { z } from 'zod';
import { carogotchiViewSchema, commandIdSchema, transitionSchema } from './carogotchi';
import { emptySchema, idSchema } from './clan';

export const helpKindSchema = z.enum(['feed', 'clean', 'cheer']);

export type HelpKind = z.infer<typeof helpKindSchema>;

/**
 * Whether the rules would accept that help. It says nothing of the limit of the day. `resting` is the
 * first reason of the rules, but no route sends it: for the others one that rests does not exist
 * (D-E06-16).
 */
export const helpStateSchema = z.enum(['ok', 'resting', 'egg', 'asleep', 'not_needed']);

export type HelpState = z.infer<typeof helpStateSchema>;

const usesSchema = z.object({
  /** Those accepted on the Clan day of `serverNow`. */
  used: z.int().min(0),
  /** Of the content. Not a constant: a page left open reads another limit (D-E06-15). */
  max: z.int().min(1),
});

/** The uses of today of whoever asks. */
export const interactionsSchema = z.object({
  /** One limit for the three kinds. */
  help: usesSchema.extend({ kinds: z.record(helpKindSchema, helpStateSchema) }),
  gift: usesSchema,
  emote: usesSchema,
});

export type Interactions = z.infer<typeof interactionsSchema>;

/**
 * `POST /api/carogotchis/{id}/visit`. No `commandId`: repeating it on the same Clan day saves nothing.
 * It answers the same empty object, whether or not it has saved the visit.
 */
export const visitRequestSchema = emptySchema;

/** `POST /api/carogotchis/{id}/help` */
export const helpRequestSchema = z.strictObject({
  commandId: commandIdSchema,
  /**
   * The profile that the screen shows. The browser may have the session of another by now, and then
   * nothing is done. It is never who acts (D-E06-12).
   */
  memberId: idSchema,
  kind: helpKindSchema,
});

export type HelpRequest = z.infer<typeof helpRequestSchema>;

export const helpResponseSchema = z.object({
  serverNow: z.int(),
  /** As the help leaves it. Never with `actions`. */
  carogotchi: carogotchiViewSchema.omit({ actions: true }),
  /** Those that this command has saved, in order of `occurredAt`. One `by` `help` says that it healed. */
  transitions: z.array(transitionSchema),
  /** With this help counted, and the `kinds` of the Carogotchi as it is left. */
  interactions: interactionsSchema,
});

export type HelpResponse = z.infer<typeof helpResponseSchema>;
