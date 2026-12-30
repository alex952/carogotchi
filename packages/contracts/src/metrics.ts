import { z } from 'zod';

/**
 * How the Clan is doing, for the clan admin (OKR-1, OKR-2 and OKR-4). Only whole numbers: no
 * percentages, names or ids. E06 and E07 add fields, which an older web ignores (AD-44).
 */

const countSchema = z.int().min(0);

/** 1 is the week of the opening day of the Clan. They start on Monday. */
const weekSchema = z.int().min(1);

/** The query of `GET /api/admin/metrics`. Without `week`, the latest closed one. */
export const metricsQuerySchema = z.strictObject({
  week: z
    .string()
    .regex(/^[1-9][0-9]*$/)
    .transform(Number)
    .optional(),
});

export type MetricsQuery = z.infer<typeof metricsQuerySchema>;

export const metricsWeekSchema = z.object({
  week: weekSchema,
  latestClosedWeek: weekSchema,
  /** The Clan days of its Monday and its Sunday. */
  firstDay: z.iso.date(),
  lastDay: z.iso.date(),
  /** Families with somebody who took care or interacted, of those with an active Member. */
  okr1: z.object({ activeFamilies: countSchema, families: countSchema }),
  /** Active Members who took care on 3 days or more, of all the active ones. */
  okr2: z.object({ constantMembers: countSchema, members: countSchema }),
  counters: z.object({
    /** Active Families that are so because of one Member; an alarm if they are more than half. */
    okr1SingleMemberFamilies: z.object({
      count: countSchema,
      activeFamilies: countSchema,
      alarm: z.boolean(),
    }),
    /** Carogotchis sick for more than 3 days in a row; an alarm if they are more than 20 %. */
    okr2LongSick: z.object({ count: countSchema, carogotchis: countSchema, alarm: z.boolean() }),
  }),
  /** Eggs of friendship hatched up to the end of the week, or of week 8 if it is earlier. */
  okr4: z.object({ friendshipEggsHatched: countSchema }),
});

export type MetricsWeek = z.infer<typeof metricsWeekSchema>;

/** No week has closed yet. */
export const noClosedWeekSchema = z.object({ week: z.null(), latestClosedWeek: z.null() });

/** `GET /api/admin/metrics` */
export const metricsResponseSchema = z.union([metricsWeekSchema, noClosedWeekSchema]);

export type MetricsResponse = z.infer<typeof metricsResponseSchema>;
