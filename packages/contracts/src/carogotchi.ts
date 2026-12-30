import { z } from 'zod';
import { displayNameSchema, idSchema } from './clan';
import { pendingEggSchema, speciesIdSchema } from './collection';
import { grantedSchema, itemIdSchema } from './items';

/**
 * Requests are strict. Responses ignore the keys that they do not know, so that a page left open
 * with an older web still reads them (AD-44).
 */

/** One per intention of the person, and the same one in every retry (AD-6, AD-41). */
export const commandIdSchema = idSchema;

export const stageSchema = z.enum(['egg', 'baby', 'adult']);

export const wellbeingSchema = z.enum(['well', 'sad', 'sick']);

export const statNameSchema = z.enum(['food', 'hygiene', 'happiness', 'energy']);

export const careActionSchema = z.enum(['warm', 'feed', 'clean', 'play', 'sleep', 'wake', 'heal']);

export type CareAction = z.infer<typeof careActionSchema>;

/** Why an action is not available, in the order in which the reasons are checked. */
export const careRefusalSchema = z.enum([
  'resting',
  'egg',
  'not_egg',
  'asleep',
  'awake',
  'sick',
  'not_sick',
  'not_needed',
  'too_tired',
  'cooling',
]);

export type CareRefusal = z.infer<typeof careRefusalSchema>;

/** `details` of `state_changed` in the routes of the game (AD-43). */
export const stateChangedDetailsSchema = z.object({
  reason: z.enum([
    ...careRefusalSchema.options,
    'not_baby',
    'not_ready',
    'already_adopted',
    /** The Member has none left of the item of the care (AD-61). */
    'no_item',
    /** Only adults rest. */
    'not_adult',
    /** Somebody who is not an egg has to stay at home. */
    'last_at_home',
    'not_resting',
    'home_full',
    /** The egg has been brought home already. */
    'already_claimed',
    /** The one that would go to a date rests, is an egg, sleeps or is sick (E07-REQ-14). */
    'own_unavailable',
  ]),
});

export type StateChangedDetails = z.infer<typeof stateChangedDetailsSchema>;

export type StateChangedReason = StateChangedDetails['reason'];

const instantSchema = z.int();

const statsUpTo = (max: number) => {
  const stat = z.int().min(0).max(max);
  return z.object({ food: stat, hygiene: stat, happiness: stat, energy: stat });
};

/** For each action, `ok` or why not. */
export const actionsSchema = z.record(
  careActionSchema,
  z.enum(['ok', ...careRefusalSchema.options]),
);

export type Actions = z.infer<typeof actionsSchema>;

/** A Carogotchi as it is at the `serverNow` of its response (AD-45). */
export const carogotchiViewSchema = z.object({
  id: idSchema,
  ownerId: idSchema,
  speciesId: speciesIdSchema,
  stage: stageSchema,
  /** Null only in an egg. */
  name: displayNameSchema.nullable(),
  wellbeing: wellbeingSchema,
  asleep: z.boolean(),
  stats: statsUpTo(7200),
  /** Filled segments. */
  meters: statsUpTo(5),
  /** Null unless it is an egg. */
  egg: z.object({ warmth: z.int().min(0), warmthToHatch: z.int().min(1) }).nullable(),
  hatchReady: z.boolean(),
  evolveReady: z.boolean(),
  /** It is frozen as it was when it went to rest. Always sent; absent in a receipt older than E05. */
  resting: z.boolean().default(false),
  /** Only for its owner. */
  actions: actionsSchema.optional(),
  version: z.int().min(1),
});

export type CarogotchiView = z.infer<typeof carogotchiViewSchema>;

/** What has healed it: its owner, the helps of others, or a medicine that another gave it. */
export const recoveredBySchema = z.enum(['owner', 'help', 'gift']);

/** A change of wellbeing that a command has saved. */
export const transitionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('carogotchi.became_sad'),
    occurredAt: instantSchema,
    stats: z.array(statNameSchema).min(1),
  }),
  z.object({ type: z.literal('carogotchi.became_sick'), occurredAt: instantSchema }),
  z.object({
    type: z.literal('carogotchi.recovered'),
    occurredAt: instantSchema,
    by: recoveredBySchema,
  }),
]);

export type Transition = z.infer<typeof transitionSchema>;

/** `GET /api/carogotchis` */
export const myCarogotchisSchema = z.object({
  serverNow: instantSchema,
  /** Whose list it is: an empty one says nothing else about it. */
  memberId: idSchema,
  /** The Member has never adopted. */
  canAdopt: z.boolean(),
  /** Those at home and then those that rest, each group from the oldest to the newest. */
  carogotchis: z.array(carogotchiViewSchema).max(200),
  /** How many can be at home, eggs included. */
  homeMax: z.int().min(1),
  /** The eggs that wait, from the oldest to the newest. */
  pendingEggs: z.array(pendingEggSchema).max(50),
});

export type MyCarogotchis = z.infer<typeof myCarogotchisSchema>;

/** `POST /api/carogotchis/adopt` */
export const adoptRequestSchema = z.strictObject({
  commandId: commandIdSchema,
  /** The profile that the screen shows. The browser may have the session of another by now. */
  memberId: idSchema,
});

export type AdoptRequest = z.infer<typeof adoptRequestSchema>;

/** Answer of adopting, renaming, resting, coming home and claiming an egg. */
export const carogotchiResponseSchema = z.object({
  serverNow: instantSchema,
  carogotchi: carogotchiViewSchema,
});

export type CarogotchiResponse = z.infer<typeof carogotchiResponseSchema>;

/** Answer of hatching and growing, which can give something. */
export const grantingCarogotchiResponseSchema = carogotchiResponseSchema.extend({
  /** Always sent, empty when nothing is won. Absent only in a receipt older than E04. */
  granted: grantedSchema.optional(),
});

export type GrantingCarogotchiResponse = z.infer<typeof grantingCarogotchiResponseSchema>;

/** `POST /api/carogotchis/{id}/care` */
export const careRequestSchema = z.strictObject({
  commandId: commandIdSchema,
  action: careActionSchema,
  /** One of the items of the owner, spent by this care. Never how many, nor what it does. */
  itemId: itemIdSchema.optional(),
});

export type CareRequest = z.infer<typeof careRequestSchema>;

export const careResponseSchema = grantingCarogotchiResponseSchema.extend({
  /** Those that this command has saved, in order of `occurredAt`. */
  transitions: z.array(transitionSchema),
});

export type CareResponse = z.infer<typeof careResponseSchema>;

/** `POST /api/carogotchis/{id}/hatch`. Its answer is `hatchResponseSchema`. */
export const hatchRequestSchema = z.strictObject({
  commandId: commandIdSchema,
  name: displayNameSchema,
});

export type HatchRequest = z.infer<typeof hatchRequestSchema>;

export const hatchResponseSchema = grantingCarogotchiResponseSchema.extend({
  /** The first of its Species for its owner. Always sent; absent only in a receipt older than E05. */
  newSpecies: z.boolean().optional(),
});

export type HatchResponse = z.infer<typeof hatchResponseSchema>;

/** `POST /api/carogotchis/{id}/evolve` */
export const evolveRequestSchema = z.strictObject({ commandId: commandIdSchema });

export type EvolveRequest = z.infer<typeof evolveRequestSchema>;

/** `POST /api/carogotchis/{id}/rest` */
export const restRequestSchema = z.strictObject({ commandId: commandIdSchema });

export type RestRequest = z.infer<typeof restRequestSchema>;

/** `POST /api/carogotchis/{id}/come-home` */
export const comeHomeRequestSchema = z.strictObject({ commandId: commandIdSchema });

export type ComeHomeRequest = z.infer<typeof comeHomeRequestSchema>;

/** `POST /api/carogotchis/{id}/rename`. No `commandId`: repeating it changes nothing. */
export const renameCarogotchiRequestSchema = z.strictObject({
  /** The profile that the screen shows, whoever the owner is. As in `adoptRequestSchema`. */
  memberId: idSchema,
  name: displayNameSchema,
});

export type RenameCarogotchiRequest = z.infer<typeof renameCarogotchiRequestSchema>;

/** `GET /api/members/{id}/carogotchis` */
export const memberCarogotchisSchema = z.object({
  serverNow: instantSchema,
  /** In the order of `myCarogotchisSchema`. Without `actions`, whoever asks. */
  carogotchis: z.array(carogotchiViewSchema).max(200),
});

export type MemberCarogotchis = z.infer<typeof memberCarogotchisSchema>;
