/**
 * What has happened to the Carogotchis of a Family or of the whole Clan (the Muro), and to those of
 * whoever comes back («Mientras no estabas»), and the friendly ranking of the Families (E08).
 */
import { z } from 'zod';
import type { ActivityType } from './activity';
import { groupNameSchema, idSchema } from './clan';
import { miniSchema, personSchema } from './clan-view';
import { speciesIdSchema } from './collection';
import { levelSchema, usesSchema } from './interactions';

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
  /** The `nextCursor` of the page before. Whether the server gave it is for the handler to say. */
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

/** An unknown key is left out, not refused: a newer server may send it to an open page (AD-44). */
const wallDetailSchema = z.object({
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
  actor: personSchema.nullable(),
  carogotchi: wallCarogotchiSchema.nullable(),
  /** In a date, the one of whoever had it. */
  other: wallCarogotchiSchema.nullable(),
  owner: personSchema.nullable(),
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
  /** Where the page ends, signed by the server (R378): to be sent back as it is. Null when nothing is left. */
  nextCursor: z.string().min(1).max(100).nullable(),
});

export type WallResponse = z.infer<typeof wallResponseSchema>;

/** The facts that one read of «Mientras no estabas» takes, from the oldest. The rest wait (E08-REQ-34). */
export const WHILE_AWAY_FACTS = 200;

/** The people that it tells of, and the dates. */
export const WHILE_AWAY_ROWS = 5;

/** What somebody else can have done to one's own, and the key of `counts` that counts it. */
export const WHILE_AWAY_COUNTS = {
  'visit.made': 'visit',
  'interaction.help': 'help',
  'interaction.gift': 'gift',
  'interaction.date': 'date',
  'interaction.emote': 'emote',
} as const satisfies Partial<Record<ActivityType, string>>;

export type WhileAwayType = keyof typeof WHILE_AWAY_COUNTS;

/**
 * What it takes from the `payload` of a fact. Tolerant, as `wallPayloadSchemas`: of one that it cannot
 * read there is no date, or no egg, and never `internal`.
 */
export const whileAwayPayloadSchemas = {
  'interaction.date': z.object({ level: levelSchema }),
  /** Only that of a friendship has them all. */
  'egg.granted': z.object({
    friendshipId: idSchema,
    milestone: z.int().min(1),
    ownCarogotchiId: idSchema,
    otherCarogotchiId: idSchema,
  }),
} as const satisfies Partial<Record<ActivityType, z.ZodType>>;

const countSchema = z.int().min(0);

/** How many times somebody did each thing. Neither which help, nor which Emote, nor to which one. */
const countsSchema = z.object({
  visit: countSchema,
  help: countSchema,
  gift: countSchema,
  date: countSchema,
  emote: countSchema,
});

export type WhileAwayCounts = z.infer<typeof countsSchema>;

const personRowSchema = z.object({
  /** With the name of now, also if they are retired. */
  member: personSchema,
  counts: countsSchema,
  /** That of the latest thing that they did. No screen shows it (A-E08-12). */
  clanDay: z.iso.date(),
  /** The Carogotchi that «Responder» sends an Emote to. Null if there is none to be seen. */
  replyTo: idSchema.nullable(),
});

export type PersonRow = z.infer<typeof personRowSchema>;

const waitingEggSchema = z.object({
  grantId: idSchema,
  /** To draw it. No screen names it (D-E08-18). */
  speciesId: speciesIdSchema,
  /** The two that became friends. Null for one that the Clan does not see now. */
  own: miniSchema.nullable(),
  other: miniSchema.nullable(),
});

export type WaitingEgg = z.infer<typeof waitingEggSchema>;

const dateRowSchema = z.object({
  /** The one of whoever asks, which was visited. */
  own: miniSchema,
  other: miniSchema,
  /** As that date left it, not as it is now. */
  level: levelSchema,
  clanDay: z.iso.date(),
});

export type DateRow = z.infer<typeof dateRowSchema>;

const ownMiniSchema = miniSchema.extend({
  /** Somebody gave it something among what this answer tells. */
  gifted: z.boolean(),
});

export type OwnMini = z.infer<typeof ownMiniSchema>;

/** `GET /api/while-away`. There is nothing to tell when both `people` and `eggs` are empty. */
export const whileAwayResponseSchema = z.object({
  serverNow: z.int(),
  /** The Member of the session, as in `wallResponseSchema`. */
  memberId: idSchema,
  /** The Clan day of `serverNow`. */
  today: z.iso.date(),
  /** When the next one starts, so that the web knows without a time zone that the day has changed. */
  nextDayAt: z.int(),
  /** What `markSeenRequestSchema` sends back: up to where this answer has read. */
  upToSeq: z.int().min(0),
  /** From the oldest to the newest. */
  eggs: z.array(waitingEggSchema),
  /** From whoever did something last. */
  people: z.array(personRowSchema).max(WHILE_AWAY_ROWS),
  /** There were more people than those. */
  more: z.boolean(),
  /** The latest ones, from the oldest to the newest. */
  dates: z.array(dateRowSchema).max(WHILE_AWAY_ROWS),
  /** Those of whoever asks that are at home, as they are now and in the order of Casa. */
  carogotchis: z.array(ownMiniSchema),
  /** The uses of today of whoever asks, for «Responder». */
  emotes: usesSchema,
});

export type WhileAwayResponse = z.infer<typeof whileAwayResponseSchema>;

/**
 * `POST /api/while-away/seen`. No `commandId`: the mark only goes up, so repeating it changes nothing.
 */
export const markSeenRequestSchema = z.strictObject({
  /** The profile that the screen shows, as in `helpRequestSchema` (D-E08-11). */
  memberId: idSchema,
  /** The `upToSeq` of the answer whose screens have been seen. */
  upToSeq: z.int().min(0),
});

export type MarkSeenRequest = z.infer<typeof markSeenRequestSchema>;

/** It says nothing, whether or not the mark has moved. */
export const markSeenResponseSchema = z.object({});

/** What `score` goes up by: nobody is told a finer figure (R-E08-02). */
export const RANKING_STEP = 5;

const rankingWeekSchema = z.object({
  /**
   * `previous` on a Monday, which shows the whole of the week that has just ended, and `current` on any
   * other day (D-E08-69). The web never works it out from a clock.
   */
  kind: z.enum(['current', 'previous']),
  /** Its Monday and its Sunday, which are Clan days. */
  firstDay: z.iso.date(),
  lastDay: z.iso.date(),
  /** Those that have ended, which are all that counts: from 1 to 6, or 7 if `previous`. Never today. */
  finishedDays: z.int().min(1).max(7),
});

export type RankingWeek = z.infer<typeof rankingWeekSchema>;

const rankingFamilySchema = z.object({
  id: idSchema,
  /** The one of now. */
  name: groupNameSchema,
  /** That of whoever asks. */
  own: z.boolean(),
  /**
   * How long its bar is, in per cent. 0 only if nobody has played: whoever has played a day gets at least
   * one step (D-E08-66). No screen writes it or says it (E08-REQ-63).
   */
  score: z.int().min(0).max(100).multipleOf(RANKING_STEP),
  /** Shared by those with the same `score`, and the next one is not skipped: 1, 1, 2. */
  position: z.int().min(1),
});

export type RankingFamily = z.infer<typeof rankingFamilySchema>;

/** `GET /api/ranking` */
export const rankingResponseSchema = z.object({
  serverNow: z.int(),
  /** The Member of the session, as in `wallResponseSchema`. */
  memberId: idSchema,
  /** The one that is shown at `serverNow`. There is no other to ask for. */
  week: rankingWeekSchema,
  /**
   * Those with an active Member, in the order in which they are shown. None if nobody in the Clan could
   * have played on a day of that week (D-E08-70).
   */
  families: z.array(rankingFamilySchema),
});

export type RankingResponse = z.infer<typeof rankingResponseSchema>;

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
