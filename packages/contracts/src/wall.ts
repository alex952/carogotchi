/** The Muro: what has happened to the Carogotchis of a Family or of the whole Clan (E08). */
import { z } from 'zod';
import type { ActivityType } from './activity';
import { profileSchema } from './auth';
import { idSchema } from './clan';
import { miniSchema } from './clan-view';
import { speciesIdSchema } from './collection';

/** The entries of a page. */
export const WALL_PAGE = 20;

/** How far back it goes, in Clan days, today included (D-E08-17). */
export const WALL_DAYS = 30;

/** `family` is that of whoever asks: no id of a Family is ever taken. */
export const wallScopeSchema = z.enum(['family', 'clan']);

export type WallScope = z.infer<typeof wallScopeSchema>;

/** The query of `GET /api/wall`. */
export const wallQuerySchema = z.strictObject({
  scope: wallScopeSchema,
  /** The `nextCursor` of the page before. That there is such an entry is for the handler to say. */
  cursor: z.string().min(1).max(100).optional(),
});

export type WallQuery = z.infer<typeof wallQuerySchema>;

const nothing = z.object({});

/**
 * What the Muro takes from the `payload` of each type that it reads from the Activity, and nothing
 * else goes out. Tolerant, unlike `activityPayloadSchemas`: a fact is never corrected, and one that
 * a later version wrote must not close the Muro. That a Carogotchi is sick is not here: it is told
 * only while it still is (D-E08-16).
 */
export const wallPayloadSchemas = {
  'visit.made': nothing,
  'interaction.help': z.object({ kind: z.string() }),
  // Not which item it was (D-E08-26).
  'interaction.gift': nothing,
  'interaction.date': z.object({ level: z.int().min(0) }),
  'interaction.emote': z.object({ emoteId: z.string() }),
  'carogotchi.hatched': nothing,
  'carogotchi.evolved': nothing,
  'egg.granted': z.object({ speciesId: speciesIdSchema }),
} as const satisfies Partial<Record<ActivityType, z.ZodType>>;

export type WallFactType = keyof typeof wallPayloadSchemas;

export const WALL_FACT_TYPES = Object.keys(wallPayloadSchemas) as readonly WallFactType[];

export const SICK_TYPE = 'carogotchi.became_sick' satisfies ActivityType;

/** Every type of an entry. The web leaves out one that it does not know (AD-44). */
export type WallType = WallFactType | typeof SICK_TYPE;

const wallCarogotchiSchema = miniSchema.pick({
  id: true,
  /** Null in an egg. */
  name: true,
  speciesId: true,
  stage: true,
});

/** As it is now, also one that rests or whose owner is retired. */
export type WallCarogotchi = z.infer<typeof wallCarogotchiSchema>;

/** Strict, so that nothing else of a fact goes out by mistake, such as the item of a gift (D-E08-26). */
const wallDetailSchema = z.strictObject({
  /** Of a help. Not `helpKindSchema`: the web has words for one that it does not know. */
  kind: z.string().optional(),
  level: z.int().min(0).optional(),
  emoteId: z.string().optional(),
  /** Of an egg and of a hatching: `normal` or `friendship`. */
  origin: z.string().optional(),
  /** Of an egg: to draw it. No screen names it (D-E08-18). */
  speciesId: speciesIdSchema.optional(),
});

export const wallEntrySchema = z.object({
  /** That of the fact: a UUID, or that of `transitionId`. */
  id: z.string().min(1).max(100),
  type: z.string(),
  /** The only thing that says when (D-E08-03). */
  clanDay: z.iso.date(),
  /** Null if nobody acted, and in an egg of friendship (D-E08-13). */
  actor: profileSchema.nullable(),
  carogotchi: wallCarogotchiSchema.nullable(),
  /** In a date, the one of whoever had it. */
  other: wallCarogotchiSchema.nullable(),
  owner: profileSchema.nullable(),
  detail: wallDetailSchema,
  /** Whoever asks may visit `carogotchi`. It does not say why not. */
  visitable: z.boolean(),
});

export type WallEntry = z.infer<typeof wallEntrySchema>;

/** `GET /api/wall` */
export const wallResponseSchema = z.object({
  serverNow: z.int(),
  /** The Member of the session, as in `clanViewSchema`. */
  memberId: idSchema,
  /** The Clan day of `serverNow`, for `dayLabel`. */
  today: z.iso.date(),
  /** From the newest to the oldest. */
  entries: z.array(wallEntrySchema).max(WALL_PAGE),
  /** The `id` of the last one, or null when nothing is left. */
  nextCursor: z.string().min(1).max(100).nullable(),
});

export type WallResponse = z.infer<typeof wallResponseSchema>;

const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS = 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ');
const DAY_MS = 86_400_000;

/**
 * «Hoy», «Ayer», the day of the week up to 6 days ago or «3 ene». Both are Clan days (`YYYY-MM-DD`),
 * so neither the clock nor the time zone of the device has a say.
 */
export function dayLabel(clanDay: string, today: string): string {
  // Both at midnight UTC: whole days apart, also when the clocks of the Clan change.
  const day = new Date(`${clanDay}T00:00:00Z`);
  const daysAgo = (Date.parse(`${today}T00:00:00Z`) - day.getTime()) / DAY_MS;
  if (daysAgo <= 0) return 'Hoy';
  if (daysAgo === 1) return 'Ayer';
  if (daysAgo < 7) return WEEKDAYS[day.getUTCDay()] as string;
  return `${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]}`;
}
