/**
 * What the tests of story 2.6 share. Its weeks come from the opening day of the content, which a
 * person changes before the game opens: no test may write its dates, unless it replaces the content.
 */
import { care, clan } from '@caromagotchi/content/data';
import { metricsResponseSchema, metricsWeekSchema } from '@caromagotchi/contracts/metrics';
import { expect } from 'vitest';
import type { AppOptions } from './app';
import { type Browser, newBrowser } from './browser';
import { SPECIES, seedBaby } from './carogotchis';
import { TEST_NOW, TestClock } from './clock';
import { testEnv } from './env';
import { seedClanWith } from './families';
import { INVENTED_FAMILY_NAMES } from './invented-names';
import { clanDay, startOfClanDay } from './seams';
import type { MemberSeed } from './seed';
import { DAY, withSession } from './world';

const HOUR = DAY / 24;

/** A Clan day so many days after another one: dates of a calendar, which know of no clock. */
export const addDays = (day: string, days: number): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);

const daysSinceMonday = (new Date(`${clan.openingDay}T00:00:00Z`).getUTCDay() + 6) % 7;
const FIRST_MONDAY = addDays(clan.openingDay, -daysSinceMonday);

/** A Clan day of a week, from 0 (Monday) to 6 (Sunday). */
export const dayOf = (week: number, index: number): string =>
  addDays(FIRST_MONDAY, 7 * (week - 1) + index);

/** The first instant of a week. */
export const startOf = (week: number): number => startOfClanDay(dayOf(week, 0));

/** The first instant after a week, when it closes. */
export const endOf = (week: number): number => startOf(week + 1);

/** An instant of that day of the week, away from midnight. */
export const during = (week: number, index: number, hour = 12): number =>
  startOfClanDay(dayOf(week, index)) + hour * HOUR;

export function clockAt(instant: number): TestClock {
  const clock = new TestClock();
  clock.advance(instant - clock.now());
  return clock;
}

/** A phone at `instant`, with a session that this Member has just opened. */
export async function phoneAt(
  instant: number,
  member: { id: string; family_id: string },
  familyCodeId: string,
  { pinVerifiedAt = instant, ...options }: AppOptions & { pinVerifiedAt?: number } = {},
) {
  const phone = newBrowser({ clock: clockAt(instant), ...options });
  const seed = { createdAt: instant, lastUsedAt: instant, pinVerifiedAt };
  await withSession(phone, member, familyCodeId, seed);
  return phone;
}

/** `query` goes as it is, such as `?week=1`. */
export const readMetrics = (browser: Browser, query = '', headers: Record<string, string> = {}) =>
  browser.get(`/api/admin/metrics${query}`, headers);

interface Person {
  readonly id: string;
  readonly family_id: string;
}

export interface FactSeed {
  /** Also those of later epics, such as `interaction.help`. */
  readonly type: string;
  readonly at: number;
  /** Nobody, if it was time. */
  readonly actor?: Person;
  readonly owner?: Person;
  readonly carogotchiId?: string;
  /** Later than `at` in a fact that was saved after it happened. */
  readonly recordedAt?: number;
  /** Of a hatching: that of its Species in the catalogue. */
  readonly origin?: 'normal' | 'friendship';
}

/** A fact as the store saves it. The facts are numbered in the order in which they are seeded. */
export async function seedFact(seed: FactSeed) {
  const { type, at, actor, owner = actor, carogotchiId, recordedAt = at, origin } = seed;
  await testEnv.DB.prepare(
    `INSERT INTO activity (seq, id, type, actor_member_id, actor_family_id, carogotchi_id,
       owner_member_id, owner_family_id, origin, clan_day, occurred_at, recorded_at, payload)
     SELECT COALESCE(MAX(seq), 0) + 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '{}' FROM activity`,
  )
    .bind(
      // As `transitionId`, so that a change of wellbeing is never told twice.
      carogotchiId && !actor ? `${type}:${carogotchiId}:${at}` : crypto.randomUUID(),
      type,
      actor?.id ?? null,
      actor?.family_id ?? null,
      carogotchiId ?? null,
      owner?.id ?? null,
      owner?.family_id ?? null,
      origin ?? null,
      clanDay(at),
      at,
      recordedAt,
    )
    .run();
}

/** The Member took care once on each of those days of the week. */
export async function seedCareOn(member: Person, week: number, days: readonly number[]) {
  for (const day of days) {
    await seedFact({ type: 'care.performed', at: during(week, day), actor: member });
  }
}

export const MINUTE = 60_000;

/** A sickness is long with more than this (E02-REQ-129). */
export const LONG_SICKNESS = 4320 * MINUTE;

const { awake } = SPECIES.stages.baby;
const fastest = Math.max(awake.food, awake.hygiene, awake.happiness, awake.energy);
/** How long a baby left alone with its four stats full takes to fall sick: example B. */
export const SICK_AFTER =
  (Math.ceil((care.statMax - care.low) / fastest) + care.sickAfterSadMinutes) * MINUTE;

type Seeded = Awaited<ReturnType<typeof seedClanWith>>['families'][number]['members'][number];

const FAMILIES = [...INVENTED_FAMILY_NAMES.slice(0, 2), 'Olivo Tres', 'Olivo Cuatro'].concat(
  'Olivo Cinco',
  'Olivo Seis',
);

/**
 * A Clan with one Family per number, of that many Members, all created before week 1. The first
 * Member of the first Family is the clan admin.
 */
export async function clanOf(...sizes: number[]) {
  const { families } = await seedClanWith(
    sizes.map((size, family) => ({
      name: FAMILIES[family] as string,
      code: 'active' as const,
      members: Array.from(
        { length: size },
        (_, index): MemberSeed =>
          family === 0 && index === 0
            ? { name: 'Alba', role: 'clan_admin' }
            : { name: `Inventado ${family}-${index}` },
      ),
    })),
  );
  const admin = families[0]?.members[0] as Seeded;
  const codeId = families[0]?.code?.id as string;
  return {
    admin,
    codeId,
    families: families.map(({ family, members }) => ({ id: family.id, members })),
    members: families.flatMap(({ members }) => members),
    /** A phone of the clan admin at that instant. */
    adminAt: (instant: number, options: Parameters<typeof phoneAt>[3] = {}) =>
      phoneAt(instant, admin, codeId, options),
  };
}

export type MetricsClan = Awaited<ReturnType<typeof clanOf>>;

/** The answer as the API sent it, which has to be a 200 of the contract. */
export async function answered(response: Response) {
  const text = await response.text();
  expect(response.status, `body: ${text}`).toBe(200);
  const body = JSON.parse(text) as unknown;
  metricsResponseSchema.parse(body);
  return body;
}

/** A closed week as the clan admin reads it, on the Monday after it unless `at` says when. */
export async function readWeek(world: MetricsClan, week: number, at = during(week + 1, 0)) {
  const body = await answered(await readMetrics(await world.adminAt(at), `?week=${week}`));
  return metricsWeekSchema.parse(body);
}

/** A baby with nothing pending until `until`: what happened to it is only in the saved facts. */
export const seedSettledPet = (
  ownerId: string,
  until: number,
  wellbeing: 'well' | 'sick' = 'well',
) => seedBaby(ownerId, { wellbeing, last_updated_at: until, hatched_at: TEST_NOW });

/** A baby that nobody has saved since it was full: it falls sick at `sickAt`, only in memory. */
export const seedNeglectedPet = (ownerId: string, sickAt: number) =>
  seedBaby(ownerId, {
    last_updated_at: sickAt - SICK_AFTER,
    created_at: sickAt - SICK_AFTER,
    hatched_at: sickAt - SICK_AFTER,
  });

/** The facts of a sickness of that Carogotchi, healed at `to` if it says when. */
export async function seedSickness(carogotchiId: string, owner: Person, from: number, to?: number) {
  await seedFact({ type: 'carogotchi.became_sick', at: from, owner, carogotchiId });
  if (to !== undefined) {
    await seedFact({ type: 'carogotchi.recovered', at: to, actor: owner, carogotchiId });
  }
}
