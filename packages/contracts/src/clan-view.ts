/** What anybody of the Clan sees of the others: the tab «Clan» and a visit. */
import { z } from 'zod';
import { carogotchiViewSchema } from './carogotchi';
import { avatarIdSchema, displayNameSchema, groupNameSchema, idSchema } from './clan';
import { friendshipSummarySchema, interactionsSchema } from './interactions';

/** What a list says of a Carogotchi: neither its figures nor whose it is. */
export const miniSchema = carogotchiViewSchema.pick({
  id: true,
  speciesId: true,
  stage: true,
  name: true,
  wellbeing: true,
  asleep: true,
  version: true,
});

export type Mini = z.infer<typeof miniSchema>;

/** Whoever is told of. An unknown key is left out, unlike in `profileSchema` (AD-44). */
export const personSchema = z.object({
  id: idSchema,
  displayName: displayNameSchema,
  avatarId: avatarIdSchema,
});

/** One of another Member that is sick or sad. */
export const needHelpSchema = z.object({
  carogotchi: miniSchema,
  owner: personSchema.extend({ familyId: idSchema }),
});

export type NeedHelp = z.infer<typeof needHelpSchema>;

const clanFamilySchema = z.object({
  id: idSchema,
  name: groupNameSchema,
  /** That of the Member of the session. */
  own: z.boolean(),
  /** The active ones, by name. */
  members: z
    .array(
      personSchema.extend({
        /** Those at home, from the oldest to the newest. */
        carogotchis: z.array(miniSchema),
      }),
    )
    .max(12),
});

export type ClanFamily = z.infer<typeof clanFamilySchema>;

/** What both reads have. Milliseconds since the epoch, as `instantSchema` of `carogotchi.ts`. */
const readSchema = z.object({
  serverNow: z.int(),
  /** The Member of the session: on a shared device it may be another one by now (D-E06-13). */
  memberId: idSchema,
});

/** `GET /api/clan` */
export const clanViewSchema = readSchema.extend({
  /** The sick ones first and, within each group, by name. */
  needHelp: z.array(needHelpSchema).max(20),
  /** The own one first and the others by name, also those without anybody. */
  families: z.array(clanFamilySchema),
});

export type ClanView = z.infer<typeof clanViewSchema>;

/** `GET /api/carogotchis/{id}` */
export const carogotchiPageSchema = readSchema.extend({
  /** Never with `actions`, not even for its owner. */
  carogotchi: carogotchiViewSchema.omit({ actions: true }),
  owner: personSchema.extend({ family: z.object({ id: idSchema, name: groupNameSchema }) }),
  /** Null when it is of whoever asks. */
  interactions: interactionsSchema.nullable(),
  /**
   * One for each of whoever asks that is at home and is not an egg, from the oldest to the newest, also
   * without a date yet. Empty when it is of whoever asks. How many there can be is of the content.
   */
  friendships: z.array(friendshipSummarySchema),
  /** Its owner is of another Family than whoever asks. */
  crossFamily: z.boolean(),
});

export type CarogotchiPage = z.infer<typeof carogotchiPageSchema>;
