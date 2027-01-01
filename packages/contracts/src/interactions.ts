/**
 * What a Member does with the Carogotchi of another, and how many times a day (AD-94).
 */
import { z } from 'zod';
import { carogotchiViewSchema, commandIdSchema, transitionSchema } from './carogotchi';
import { emptySchema, idSchema } from './clan';
import { grantedEggSchema } from './collection';
import { itemIdSchema } from './items';

export const helpKindSchema = z.enum(['feed', 'clean', 'cheer']);

export type HelpKind = z.infer<typeof helpKindSchema>;

/**
 * Whether the rules would accept that help. It says nothing of the limit of the day. `resting` is the
 * first reason of the rules, but no route sends it: for the others one that rests does not exist
 * (D-E06-16).
 */
export const helpStateSchema = z.enum(['ok', 'resting', 'egg', 'asleep', 'not_needed']);

export type HelpState = z.infer<typeof helpStateSchema>;

/** A limit of the day. Also that of the Emotes in «Mientras no estabas» (E08). */
export const usesSchema = z.object({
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
  /** Always sent. Absent only in a receipt older than E07: whoever reads one keeps what it had. */
  date: usesSchema.optional(),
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

/** `POST /api/carogotchis/{id}/gift` */
export const giftRequestSchema = z.strictObject({
  commandId: commandIdSchema,
  /** As in `helpRequestSchema`. The item that is spent is always of whoever has the session. */
  memberId: idSchema,
  itemId: itemIdSchema,
});

export type GiftRequest = z.infer<typeof giftRequestSchema>;

export const giftResponseSchema = helpResponseSchema.extend({
  /**
   * Food and medicine act on the Carogotchi at once. A toy goes to its owner, and then this is false,
   * nothing of the Carogotchi has changed and there are no `transitions` (D-E06-04).
   */
  applied: z.boolean(),
});

export type GiftResponse = z.infer<typeof giftResponseSchema>;

/**
 * The only things that a Member can say to another (INV-4). A closed list, so that no text goes
 * through. Their names are in `emotes.json` of the content, with the same ids (D-E06-23).
 */
export const emoteIdSchema = z.enum([
  'hola',
  'corazon',
  'animo',
  'risa',
  'bien',
  'te-echo-de-menos',
]);

export type EmoteId = z.infer<typeof emoteIdSchema>;

/** `POST /api/carogotchis/{id}/emote` */
export const emoteRequestSchema = z.strictObject({
  commandId: commandIdSchema,
  /** As in `helpRequestSchema`. */
  memberId: idSchema,
  emoteId: emoteIdSchema,
});

export type EmoteRequest = z.infer<typeof emoteRequestSchema>;

/** Without the Carogotchi: an Emote changes nothing of it. */
export const emoteResponseSchema = z.object({
  serverNow: z.int(),
  /** With this Emote counted. */
  interactions: interactionsSchema,
});

export type EmoteResponse = z.infer<typeof emoteResponseSchema>;

/** `POST /api/carogotchis/{id}/date`. The `{id}` is of the one that is visited. */
export const dateRequestSchema = z.strictObject({
  commandId: commandIdSchema,
  /** As in `helpRequestSchema`. */
  memberId: idSchema,
  /** The one of theirs that goes. */
  withCarogotchiId: idSchema,
});

export type DateRequest = z.infer<typeof dateRequestSchema>;

/** Hearts. 5 in the content, and in the table of friendships. */
export const levelSchema = z.int().min(0).max(5);

const friendshipSchema = z.object({
  /** Hearts, worked out as it is read: the web never does it. */
  level: levelSchema,
  points: z.int().min(0),
  /** The points of the next egg. Null for two of one Family, who get none (D-E07-07). */
  nextEggAt: z.int().min(1).nullable(),
});

/** The friendship of one of whoever asks with the one that is visited. */
export const friendshipSummarySchema = friendshipSchema.extend({ myCarogotchiId: idSchema });

export type FriendshipSummary = z.infer<typeof friendshipSummarySchema>;

export const dateResponseSchema = z.object({
  serverNow: z.int(),
  /** The one that is visited, as the date leaves it. Never with `actions`. */
  carogotchi: carogotchiViewSchema.omit({ actions: true }),
  /** The one that went, as the date leaves it, with what its owner can do. */
  own: carogotchiViewSchema.required({ actions: true }),
  /** With this date counted. */
  friendship: friendshipSchema.extend({
    crossFamily: z.boolean(),
    /** This date has filled a heart. */
    leveledUp: z.boolean(),
  }),
  /** Only the egg of whoever asks, also when their friend gets one: nobody is told of that of another. */
  granted: z.array(grantedEggSchema).max(1),
  /** With this date counted, and the `kinds` of the one that is visited as it is left. */
  interactions: interactionsSchema,
});

export type DateResponse = z.infer<typeof dateResponseSchema>;
