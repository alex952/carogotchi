import { z } from 'zod';
import { careActionSchema, recoveredBySchema, statNameSchema } from './carogotchi';
import { idSchema } from './clan';
import { eggGrantReasonSchema, speciesIdSchema } from './collection';
import { emoteIdSchema, helpKindSchema } from './interactions';
import { itemActionSchema, itemGrantReasonSchema, itemIdSchema } from './items';

/** Where a Species comes from. A column of its own in the Activity, because a goal filters by it. */
export const originSchema = z.enum(['normal', 'friendship']);

export type Origin = z.infer<typeof originSchema>;

const nothing = z.strictObject({});

/** That of a friendship says of which pair and which of its eggs it is, and no other does (AD-105). */
const eggGrantedSchema = z.discriminatedUnion('reason', [
  z.strictObject({
    speciesId: speciesIdSchema,
    reason: eggGrantReasonSchema.exclude(['friendship']),
  }),
  z.strictObject({
    speciesId: speciesIdSchema,
    reason: eggGrantReasonSchema.extract(['friendship']),
    friendshipId: idSchema,
    /** 1 for the first egg of the pair. */
    milestone: z.int().min(1),
    /** That of whoever gets the egg, whoever had the date. */
    ownCarogotchiId: idSchema,
    otherCarogotchiId: idSchema,
  }),
]);

/**
 * The `payload` of each type of fact of the Activity (AD-8). Strict, and never with a name: a fact
 * cannot be corrected or deleted afterwards.
 */
export const activityPayloadSchemas = {
  /** Without a Carogotchi while the egg waits: only that of an adoption has one. */
  'egg.granted': eggGrantedSchema,
  'carogotchi.adopted': nothing,
  /** Waking it up is not taking care of it: `wake` leaves no fact. */
  'care.performed': z.strictObject({
    action: careActionSchema.exclude(['wake']),
    /** Only when the care has spent an item. */
    itemId: itemIdSchema.optional(),
  }),
  'carogotchi.hatched': z.strictObject({ speciesId: speciesIdSchema }),
  'carogotchi.evolved': nothing,
  'carogotchi.became_sad': z.strictObject({ stats: z.array(statNameSchema).min(1) }),
  'carogotchi.became_sick': nothing,
  'carogotchi.recovered': z.strictObject({ by: recoveredBySchema }),
  'item.granted': z.strictObject({ itemId: itemIdSchema, reason: itemGrantReasonSchema }),
  'item.used': z.strictObject({ itemId: itemIdSchema, action: itemActionSchema }),
  /** Once for each visitor, Carogotchi and Clan day (AD-99). */
  'visit.made': nothing,
  /** Never `care.performed`: taking care is of the owner (AD-91). */
  'interaction.help': z.strictObject({ kind: helpKindSchema }),
  /** Never `item.used` nor `item.granted`: it changes hands (AD-93). `applied` is false for a toy. */
  'interaction.gift': z.strictObject({ itemId: itemIdSchema, applied: z.boolean() }),
  'interaction.emote': z.strictObject({ emoteId: emoteIdSchema }),
  /** Those of the pair with this date counted, not what it has added (AD-105). */
  'interaction.date': z.strictObject({ points: z.int().min(1), level: z.int().min(0).max(5) }),
  'friendship.level_up': z.strictObject({ level: z.int().min(1).max(5) }),
} as const;

export type ActivityType = keyof typeof activityPayloadSchemas;

export type ActivityPayload<Type extends ActivityType> = z.infer<
  (typeof activityPayloadSchemas)[Type]
>;
