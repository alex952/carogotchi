/** Invented Carogotchis and what they leave in D1, seeded straight into it (story 2.2). */
import { care, clan, speciesById } from '@caromagotchi/content/data';
import { type Browser, SESSION } from './browser';
import { TEST_NOW } from './clock';
import { testEnv } from './env';
import { type Row, rows } from './inspect';
import { clanDay, hashToken } from './seams';

async function insert<Values extends Row>(table: string, row: Values): Promise<Values> {
  const columns = Object.keys(row);
  const marks = columns.map(() => '?');
  await testEnv.DB.prepare(`INSERT INTO ${table} (${columns}) VALUES (${marks})`)
    .bind(...Object.values(row))
    .run();
  return row;
}

/**
 * The Species that the tests use: the first one that can be adopted, which is the one that the seed 0
 * gives. No test names it.
 */
export const SPECIES = speciesById(clan.adoptionSpeciesIds[0] as string);

/** AD-42: game commands that one Member may save per Clan day. */
export const DAILY_MAX = care.dailyCommandMax;

/** The columns of `carogotchis` that a test may set. The `CHECK`s of the table still apply. */
export interface CarogotchiSeed {
  /** A random one, unless the test is about which of two ids goes first. */
  id?: string;
  /** One of the content: `SPECIES` unless the test is about another. */
  species_id?: string;
  stage?: 'egg' | 'baby' | 'adult';
  /** Null only in an egg, which is the default of each one. */
  name?: string | null;
  warmth?: number;
  last_warmed_at?: number | null;
  food?: number;
  hygiene?: number;
  happiness?: number;
  energy?: number;
  asleep?: 0 | 1;
  wellbeing?: 'well' | 'sad' | 'sick';
  sad_since?: number | null;
  growth_minutes?: number;
  last_updated_at?: number;
  created_at?: number;
  hatched_at?: number | null;
  evolved_at?: number | null;
  /** 1 needs `rested_at`, and 0 its absence: see `seedResting`. */
  resting?: 0 | 1;
  rested_at?: number | null;
  /** The helps since it is sick. */
  sick_help_count?: number;
  version?: number;
}

/**
 * A cold egg that arrived at `TEST_NOW`, unless `seed` says otherwise. It has no adoption grant, its
 * items have been won (`seedItemGrants`) and so has the egg that it gives when it grows
 * (`seedEvolveEgg`), and its Member has cared that day (`seedCareDay`).
 */
export async function seedCarogotchi(memberId: string, seed: CarogotchiSeed = {}) {
  const { stage = 'egg' } = seed;
  const isEgg = stage === 'egg';
  const pet = await insert('carogotchis', {
    id: crypto.randomUUID() as string,
    member_id: memberId,
    species_id: SPECIES.id,
    name: isEgg ? null : 'Brote',
    stage,
    warmth: isEgg ? 0 : SPECIES.egg.warmthToHatch,
    last_warmed_at: null,
    ...SPECIES.hatch,
    asleep: 0,
    wellbeing: 'well',
    sad_since: null,
    growth_minutes: 0,
    last_updated_at: TEST_NOW,
    created_at: TEST_NOW,
    hatched_at: isEgg ? null : TEST_NOW,
    evolved_at: stage === 'adult' ? TEST_NOW : null,
    resting: 0,
    rested_at: null,
    sick_help_count: 0,
    version: 1,
    ...seed,
  });
  await seedItemGrants(memberId, pet.id);
  await seedEvolveEgg(memberId, pet.id);
  await seedCareDay(memberId);
  return pet;
}

/**
 * As if the Member had already cared on the Clan day of `at`, and never before: another care of that
 * day leaves the streak alone, and its batch is that of E04. Every seeded Carogotchi comes with it
 * for `TEST_NOW`. One about the streak sets it with `seedStreak` or takes it away with `forgetStreak`.
 * Asking twice changes nothing.
 */
export async function seedCareDay(memberId: string, at = TEST_NOW) {
  await testEnv.DB.prepare(
    `INSERT INTO streaks (member_id, current, best, last_day, version) VALUES (?, 1, 1, ?, 1)
     ON CONFLICT (member_id) DO NOTHING`,
  )
    .bind(memberId, clanDay(at))
    .run();
}

/** As if the Member had never cared for any: their next care writes the first row of their streak. */
export async function forgetStreak(memberId: string): Promise<void> {
  await testEnv.DB.prepare('DELETE FROM streaks WHERE member_id = ?').bind(memberId).run();
}

/**
 * As if that Carogotchi had already given the egg of becoming an adult, and it had been brought home
 * (D-E05-41). Every seeded one comes with it, so that a test of growing sees no egg. A test about that
 * egg takes it away with `forgetEvolveEgg`. Asking twice changes nothing.
 */
export async function seedEvolveEgg(memberId: string, carogotchiId: string, at = TEST_NOW) {
  await testEnv.DB.prepare(
    `INSERT INTO grants (id, grant_key, member_id, kind, content_id, reason, status,
       carogotchi_id, clan_day, created_at, delivered_at, version)
     VALUES (?, ?, ?, 'egg', 'invented', 'evolve', 'delivered', ?, ?, ?, ?, 2)
     ON CONFLICT (grant_key) DO NOTHING`,
  )
    .bind(
      crypto.randomUUID(),
      `evolve-egg:${carogotchiId}`,
      memberId,
      carogotchiId,
      clanDay(at),
      at,
      at,
    )
    .run();
}

/** That Carogotchi gives its egg when it grows, as any that a person has raised. */
export async function forgetEvolveEgg(carogotchiId: string): Promise<void> {
  await testEnv.DB.prepare('DELETE FROM grants WHERE grant_key = ?')
    .bind(`evolve-egg:${carogotchiId}`)
    .run();
}

/** The columns of the grant of an egg that waits which a test may set. */
export interface PendingEggSeed {
  /** Any text: the API does not read it, and the answers leave it open. */
  reason?: string;
  content_id?: string;
  grant_key?: string;
  created_at?: number;
  /** With `delivered_at`, one that has been brought home. */
  status?: 'pending' | 'delivered';
  delivered_at?: number;
}

/** An egg that the Member has won and that waits, in the place of the care or growth that gave it. */
export function seedPendingEgg(memberId: string, seed: PendingEggSeed = {}) {
  const { created_at: at = TEST_NOW } = seed;
  const id = crypto.randomUUID() as string;
  return insert('grants', {
    id,
    grant_key: `streak:${memberId}:invented-${id}`,
    member_id: memberId,
    kind: 'egg',
    content_id: SPECIES.id,
    reason: 'streak',
    status: 'pending',
    carogotchi_id: null,
    clan_day: clanDay(at),
    created_at: at,
    delivered_at: null,
    version: 1,
    ...seed,
  });
}

/** The streak of a Member, in place of the one that they had. `last_day` is a Clan day, or null. */
export async function seedStreak(
  memberId: string,
  {
    current,
    best = current,
    last_day,
  }: { current: number; best?: number; last_day: string | null },
) {
  await forgetStreak(memberId);
  return insert('streaks', { member_id: memberId, current, best, last_day, version: 1 });
}

/**
 * As if the Member had already won every item that a command could give them on the Clan day of
 * `at`, and with that Carogotchi (E04). Every seeded Carogotchi comes with it for `TEST_NOW`, so
 * that a test sees only what a care, a birth or a growth does by itself. A test of another day, or
 * of an egg that was adopted through the API, asks for it; one about winning items takes it away
 * with `forgetItemGrants` of `items.ts`. Asking twice changes nothing.
 */
export async function seedItemGrants(memberId: string, carogotchiId: string, at = TEST_NOW) {
  const day = clanDay(at);
  const keys = [
    ['care_day', `care-day:${memberId}:${day}`],
    ['play_day', `play-day:${memberId}:${day}`],
    ['hatch', `hatch-item:${carogotchiId}`],
    ['evolve', `evolve-item:${carogotchiId}`],
  ] as const;
  await testEnv.DB.batch(
    keys.map(([reason, key]) =>
      testEnv.DB.prepare(
        `INSERT INTO grants (id, grant_key, member_id, kind, content_id, reason, status,
           carogotchi_id, clan_day, created_at, delivered_at, version)
         VALUES (?, ?, ?, 'item', 'invented', ?, 'delivered', ?, ?, ?, ?, 1)
         ON CONFLICT (grant_key) DO NOTHING`,
      ).bind(crypto.randomUUID(), key, memberId, reason, carogotchiId, day, at, at),
    ),
  );
}

/** An egg with its meter full: it can hatch. */
export const seedReadyEgg = (memberId: string, seed: CarogotchiSeed = {}) =>
  seedCarogotchi(memberId, { warmth: SPECIES.egg.warmthToHatch, ...seed });

export const FULL = { food: 7200, hygiene: 7200, happiness: 7200, energy: 7200 } as const;
export const EMPTY = { food: 0, hygiene: 0, happiness: 0, energy: 0 } as const;

/** A baby with its four stats full, awake and `well`, unless `seed` says otherwise. */
export const seedBaby = (memberId: string, seed: CarogotchiSeed = {}) =>
  seedCarogotchi(memberId, { stage: 'baby', ...FULL, ...seed });

/** An adult with its four stats full, awake and `well`, unless `seed` says otherwise. */
export const seedAdult = (memberId: string, seed: CarogotchiSeed = {}) =>
  seedBaby(memberId, { stage: 'adult', growth_minutes: MINUTES_TO_GROW, ...seed });

/** An adult that went to rest at `restedAt`, its state saved until then (story 5.1). */
export const seedResting = (memberId: string, restedAt = TEST_NOW, seed: CarogotchiSeed = {}) =>
  seedAdult(memberId, { resting: 1, rested_at: restedAt, last_updated_at: restedAt, ...seed });

/**
 * Several of one Member, that arrived one second after another in the order given, so that the
 * order of their lists is known.
 */
export async function seedInOrder<Pet>(
  memberId: string,
  seeds: readonly ((memberId: string, seed: CarogotchiSeed) => Promise<Pet>)[],
  first = TEST_NOW - 60_000,
): Promise<Pet[]> {
  const pets: Pet[] = [];
  for (const [index, seed] of seeds.entries()) {
    pets.push(await seed(memberId, { created_at: first + index * 1000 }));
  }
  return pets;
}

/**
 * Many of one Member with a few statements: `count` copies of the one that `seed` gives, which
 * arrive one second after another from `first`. Returns their ids, from the oldest to the newest.
 */
export async function seedMany(
  memberId: string,
  count: number,
  first: number,
  seed: CarogotchiSeed = {},
): Promise<string[]> {
  const model = await seedCarogotchi(memberId, { ...seed, created_at: first });
  const columns = Object.keys(model);
  const copy = testEnv.DB.prepare(
    `INSERT INTO carogotchis (${columns}) VALUES (${columns.map(() => '?')})`,
  );
  const copies = Array.from({ length: count - 1 }, (_, index) => ({
    ...model,
    id: crypto.randomUUID() as string,
    created_at: first + (index + 1) * 1000,
  }));
  if (copies.length) await testEnv.DB.batch(copies.map((row) => copy.bind(...Object.values(row))));
  return [model, ...copies].map(({ id }) => id);
}

/** Minutes that a baby has to be well before it can grow. */
export const MINUTES_TO_GROW = SPECIES.stages.baby.minutesWellToEvolve;

/** A baby that can become an adult. */
export const seedGrownBaby = (memberId: string, seed: CarogotchiSeed = {}) =>
  seedBaby(memberId, { growth_minutes: MINUTES_TO_GROW, ...seed });

/** The grant that says that the Member has already adopted that Carogotchi. */
export const seedAdoptionGrant = (memberId: string, carogotchiId: string) =>
  insert('grants', {
    id: crypto.randomUUID() as string,
    grant_key: `adoption:${memberId}`,
    member_id: memberId,
    kind: 'egg',
    content_id: SPECIES.id,
    reason: 'adoption',
    status: 'delivered',
    carogotchi_id: carogotchiId,
    clan_day: clanDay(TEST_NOW),
    created_at: TEST_NOW,
    delivered_at: TEST_NOW,
    version: 1,
  });

/** As if the Member had already saved `count` game commands, or uses of `type`, on the Clan day of `at`. */
export const seedUsage = (memberId: string, count: number, at = TEST_NOW, type = 'command') =>
  insert('daily_usage', {
    member_id: memberId,
    usage_type: type,
    clan_day: clanDay(at),
    count,
  });

/** The facts of the Activity in the order of their `seq`, with their payload read. */
export const facts = async () =>
  (await rows('activity'))
    .sort((one, other) => Number(one.seq) - Number(other.seq))
    .map((row) => ({ ...row, payload: JSON.parse(String(row.payload)) as unknown }));

export const newCommandId = (): string => crypto.randomUUID();

export const listMine = (browser: Browser, headers: Record<string, string> = {}) =>
  browser.get('/api/carogotchis', headers);
/** The Member whose session the browser holds, read from D1 so that no request is added. */
export async function memberIn(browser: Browser): Promise<string> {
  const token = browser.jar.get(SESSION);
  const found =
    token &&
    (await testEnv.DB.prepare('SELECT member_id FROM sessions WHERE token_hash = ?')
      .bind(await hashToken(token))
      .first<string>('member_id'));
  // Without a session the request still has to be a valid one.
  return found || crypto.randomUUID();
}
/** As the screen of the Member of the session, unless `memberId` says whose screen it is. */
export const adopt = async (browser: Browser, commandId = newCommandId(), memberId?: string) =>
  browser.post('/api/carogotchis/adopt', {
    commandId,
    memberId: memberId ?? (await memberIn(browser)),
  });
export const takeCare = (
  browser: Browser,
  id: string,
  action = 'warm',
  commandId = newCommandId(),
) => browser.post(`/api/carogotchis/${id}/care`, { commandId, action });
export const hatch = (
  browser: Browser,
  id: string,
  name: unknown = 'Brote',
  commandId = newCommandId(),
) => browser.post(`/api/carogotchis/${id}/hatch`, { commandId, name });
export const evolve = (browser: Browser, id: string, commandId = newCommandId()) =>
  browser.post(`/api/carogotchis/${id}/evolve`, { commandId });
/** «A descansar» (story 5.1). */
export const sendToRest = (browser: Browser, id: string, commandId = newCommandId()) =>
  browser.post(`/api/carogotchis/${id}/rest`, { commandId });
/** «A casa» (story 5.1). */
export const bringHome = (browser: Browser, id: string, commandId = newCommandId()) =>
  browser.post(`/api/carogotchis/${id}/come-home`, { commandId });
/** «Traer a casa», by the id of the grant (story 5.2). */
export const claimEgg = (browser: Browser, grantId: string, commandId = newCommandId()) =>
  browser.post(`/api/eggs/${grantId}/claim`, { commandId });
/** As the screen of the Member of the session, unless `memberId` says whose screen it is. */
export const renamePet = async (
  browser: Browser,
  id: string,
  name: unknown = 'Musgo',
  memberId?: string,
) =>
  browser.post(`/api/carogotchis/${id}/rename`, {
    memberId: memberId ?? (await memberIn(browser)),
    name,
  });
export const listPetsOf = (browser: Browser, memberId: string) =>
  browser.get(`/api/members/${memberId}/carogotchis`);
