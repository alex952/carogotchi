/**
 * Reads and changes the local D1 of the dev server, to reach states that would take hours or many
 * attempts through the screens. Only for a local server: see the skip in the specs.
 */
import { createHmac } from 'node:crypto';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { localServerOfWorker } from './local-server.ts';
import { localSecret } from './operator-token';

const API = path.resolve(import.meta.dirname, '../../apps/api');
const CONTENT = path.resolve(import.meta.dirname, '../../packages/content/src');

/** The content is read as files: Node does not import JSON the way that the build does. */
const content = <Shape>(file: string): Shape =>
  JSON.parse(readFileSync(path.join(CONTENT, file), 'utf8')) as Shape;

const CLAN = content<{ timeZone: string; adoptionSpeciesIds: [string, ...string[]] }>('clan.json');
const CARE = content<{ dailyCommandMax: number }>('care.json');
export const FRIENDSHIP = content<{
  pointsWell: number;
  pointsUnwell: number;
  pointsPerLevel: number;
  maxLevel: number;
  firstEggAt: number;
  eggEvery: number;
}>('friendship.json');

/** The first Species that can be adopted. No test names it. */
export const SPECIES = content<{
  id: string;
  hatch: { food: number; hygiene: number; happiness: number; energy: number };
  egg: { warmthToHatch: number };
  stages: { baby: { minutesWellToEvolve: number } };
}>(`species/${CLAN.adoptionSpeciesIds[0]}.json`);

/** `YYYY-MM-DD` in the zone of the Clan: Swedish writes its dates so. */
const clanDay = (instant: number): string =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: CLAN.timeZone }).format(instant);

/**
 * Opened straight from the file, many times faster than one Wrangler process per statement. The
 * server has it open too: whoever finds it locked waits, up to `timeout`.
 */
function withDatabase<Result>(use: (database: DatabaseSync) => Result): Result {
  const directory = path.join(localServerOfWorker().state, 'v3/d1/miniflare-D1DatabaseObject');
  const files = globSync('*.sqlite', { cwd: directory }).filter((f) => f !== 'metadata.sqlite');
  const [file] = files;
  if (!file || files.length > 1) {
    throw new Error(`Expected one local D1 in ${directory}, found ${files.length}`);
  }
  const database = new DatabaseSync(path.join(directory, file), { timeout: 10_000 });
  try {
    return use(database);
  } finally {
    database.close();
  }
}

/** All the statements of the command, or none of them. */
export function localSql(command: string): void {
  withDatabase((database) => {
    try {
      database.exec(`BEGIN IMMEDIATE; ${command}; COMMIT`);
    } catch (error) {
      throw new Error(`${(error as Error).message}\nCommand: ${command}`);
    }
  });
}

/** The first row of a query. */
export function localRow(query: string): Record<string, unknown> | undefined {
  return withDatabase((database) => database.prepare(query).get());
}

/** Leaves the local database as its migrations do: with its tables, and nothing in them. */
export function emptyDatabase(): void {
  withDatabase((database) => {
    const all = (type: string) =>
      database
        .prepare('SELECT name, sql FROM sqlite_master WHERE type = ?')
        .all(type) as unknown as { name: string; sql: string }[];
    // The triggers of the Activity refuse to delete it.
    const triggers = all('trigger');
    const tables = all('table').filter(({ name }) => !/^(sqlite_|_cf_|d1_migrations$)/.test(name));
    database.exec(
      [
        'PRAGMA foreign_keys = OFF',
        'BEGIN IMMEDIATE',
        ...triggers.map(({ name }) => `DROP TRIGGER "${name}"`),
        ...tables.map(({ name }) => `DELETE FROM "${name}"`),
        ...triggers.map(({ sql }) => sql),
        'COMMIT',
      ].join(';\n'),
    );
  });
}

/** The failures in a row that the server has counted for the clan admin. */
export const clanAdminFailures = () =>
  localRow("SELECT pin_failed_count FROM members WHERE role = 'clan_admin'")?.pin_failed_count;

const CLAN_ADMIN = "SELECT id FROM members WHERE role = 'clan_admin'";

/** The clan admin has `failedCount` failures and waits for `milliseconds` more. */
export function makeClanAdminWait(failedCount: number, milliseconds: number): void {
  localSql(
    `UPDATE members SET pin_failed_count = ${failedCount}, ` +
      `pin_locked_until = ${Date.now() + milliseconds} WHERE role = 'clan_admin'`,
  );
}

/** As if the wait of the clan admin had elapsed. */
export function endClanAdminWait(): void {
  localSql(`UPDATE members SET pin_locked_until = ${Date.now() - 1000} WHERE role = 'clan_admin'`);
}

/** As if the sessions of the clan admin had been unused for 91 days. */
export const expireClanAdminSessions = () => expireSessions(CLAN_ADMIN);

function expireSessions(members: string): void {
  const then = Date.now() - 91 * 86_400_000;
  localSql(`UPDATE sessions SET last_used_at = ${then} WHERE member_id IN (${members})`);
}

/** As if somebody had closed the sessions of the clan admin: the browser keeps its cookie. */
export function closeClanAdminSessions(): void {
  localSql(`DELETE FROM sessions WHERE member_id IN (${CLAN_ADMIN})`);
}

/** As if the clan admin had written the PIN 11 minutes ago: administering asks for it again. */
export function makeClanAdminPinStale(): void {
  makePinsStale(CLAN_ADMIN);
}

/** As `makeClanAdminPinStale`, for another profile such as a family admin. Of one Member only. */
export function makePinStale(displayName: string): void {
  makePinsStale(`SELECT id FROM members WHERE display_name = '${displayName}'`);
}

function makePinsStale(members: string): void {
  const then = Date.now() - 11 * 60_000;
  localSql(`UPDATE sessions SET pin_verified_at = ${then} WHERE member_id IN (${members})`);
}

/** The name of the Family of the clan admin, which another run or a person may have chosen. */
export const clanAdminFamily = () =>
  String(
    localRow(
      'SELECT families.name FROM families JOIN members ON members.family_id = families.id ' +
        "WHERE members.role = 'clan_admin'",
    )?.name,
  );

/** Ten failures in a row: the profile is blocked until its PIN is reset. Of one Member only. */
export function blockProfile(displayName: string): void {
  localSql(`UPDATE members SET pin_failed_count = 10 WHERE display_name = '${displayName}'`);
}

/** As if somebody had retired them a moment ago. Of one Member only. */
export function retireProfile(displayName: string): void {
  const who = `display_name = '${displayName}'`;
  localSql(
    'INSERT INTO member_retirements (id, member_id, retired_at, version) ' +
      `SELECT '${crypto.randomUUID()}', id, ${Date.now()}, 1 FROM members WHERE ${who}; ` +
      "UPDATE members SET status = 'retired', pin_salt = NULL, pin_hmac = NULL, " +
      `version = version + 1 WHERE ${who}`,
  );
}

const APPEND_ONLY = readFileSync(
  path.join(API, 'migrations/0007_activity_append_only_sqlite.sql'),
  'utf8',
);

/**
 * Without the newest facts the next ones take their `seq` again: a mark that stayed over them would hide
 * what is seeded later.
 */
const MARKS_IN_REACH =
  'UPDATE activity_seen SET last_seen_seq = (SELECT COALESCE(MAX(seq), 0) FROM activity) ' +
  'WHERE last_seen_seq > (SELECT COALESCE(MAX(seq), 0) FROM activity); ';

/**
 * The statements that delete everything that the game holds of those Members, so that they can be
 * deleted next. The Activity refuses it, so its triggers go away and come back in the same command.
 * `members` is a query for their ids.
 */
function forgetGame(members: string): string {
  const own = [
    'command_receipts',
    'daily_usage',
    'grants',
    'streaks',
    'item_stacks',
    'carogotchis',
    'activity_seen',
  ];
  return (
    'DROP TRIGGER activity_no_update; DROP TRIGGER activity_no_delete; ' +
    `DELETE FROM activity WHERE owner_member_id IN (${members}) ` +
    `OR actor_member_id IN (${members}); ` +
    ['a', 'b']
      .map(
        (side) =>
          `DELETE FROM friendships WHERE carogotchi_${side}_id IN ` +
          `(SELECT id FROM carogotchis WHERE member_id IN (${members})); `,
      )
      .join('') +
    `DELETE FROM visits WHERE visitor_member_id IN (${members}) ` +
    `OR carogotchi_id IN (SELECT id FROM carogotchis WHERE member_id IN (${members})); ` +
    own.map((table) => `DELETE FROM ${table} WHERE member_id IN (${members}); `).join('') +
    MARKS_IN_REACH +
    `${APPEND_ONLY}\n`
  );
}

/** Minutes that a baby has to be well before it can grow. */
export const MINUTES_TO_GROW = SPECIES.stages.baby.minutesWellToEvolve;

/** What a Carogotchi of the browser tests is seeded with. The rest is that of a new egg. */
export interface PetSeed {
  readonly warmth?: number;
  /** With a name it is not an egg: a baby, unless `stage` says otherwise. */
  readonly name?: string;
  readonly stage?: 'baby' | 'adult';
  /** From 0 to 7200. Those left out are the ones that the Species hatches with. */
  readonly stats?: Partial<typeof SPECIES.hatch>;
  readonly asleep?: boolean;
  /** Minutes that it has been well as a baby: with `MINUTES_TO_GROW` it can grow. */
  readonly growthMinutes?: number;
  /** It has to agree with the stats: with one at 1440 or less it is `sad` or `sick`. */
  readonly wellbeing?: 'well' | 'sad' | 'sick';
  /** Only of one that is `sick`: the helps that it has had since then, 0 to 2 (story 6.2). */
  readonly sickHelps?: number;
  /** Minutes since the last command: the server works out what has happened in them. */
  readonly minutesAlone?: number;
  /** An adult that went to rest `minutesAlone` ago, frozen since then (story 5.1). */
  readonly resting?: boolean;
  /**
   * Its Member can still win the items of today and those of its milestones (E04). Without it they
   * have been won, so that a test of anything else hears of none.
   */
  readonly canWin?: boolean;
  /**
   * It gives its egg when it grows (story 5.2). Without it that egg has been won and brought home, so
   * that a test of growing finds no prize (D-E05-41).
   */
  readonly givesEgg?: boolean;
  /** Without it, the first one that can be adopted. */
  readonly speciesId?: string;
}

/**
 * Gives the only Member of that name an adopted Carogotchi, in place of the one they had. It
 * can be in any state: no test waits for hours.
 */
export function givePet(displayName: string, seed: PetSeed = {}): void {
  const member = `SELECT id FROM members WHERE display_name = '${displayName}'`;
  const [id, now] = [crypto.randomUUID(), Date.now()];
  localSql(
    `${forgetGame(member)}${insertPet(id, member, seed, now)}; ` +
      'INSERT INTO grants (id, grant_key, member_id, kind, content_id, reason, status, ' +
      'carogotchi_id, clan_day, created_at, delivered_at, version) ' +
      `SELECT '${crypto.randomUUID()}', 'adoption:' || id, id, 'egg', '${speciesOf(seed)}', ` +
      `'adoption', 'delivered', '${id}', '${clanDay(now)}', ${now}, ${now}, 1 ` +
      `FROM members WHERE display_name = '${displayName}'` +
      (seed.canWin ? '' : `; ${itemsWon(member, id, now)}`) +
      (seed.givesEgg ? '' : `; ${evolveEggWon(member, id, now)}`),
  );
}

/**
 * Gives that Member several Carogotchis in place of those they had, in the order in which they
 * arrived. The first one says whether the items of today can still be won.
 */
export function givePets(displayName: string, seeds: readonly [PetSeed, ...PetSeed[]]): void {
  const [first, ...others] = seeds;
  givePet(displayName, first);
  const member = `SELECT id FROM members WHERE display_name = '${displayName}'`;
  const now = Date.now();
  // Long ago, so that none arrives after what it has lived.
  const arrival = now - 365 * 86_400_000;
  localSql(
    [
      `UPDATE carogotchis SET created_at = ${arrival} WHERE member_id = (${member})`,
      ...others.flatMap((seed, index) => {
        const id = crypto.randomUUID();
        const inserted = insertPet(id, member, seed, now, arrival + (index + 1) * 1000);
        return [
          inserted,
          ...(seed.canWin ? [] : [itemsWon(member, id, now, MILESTONES)]),
          ...(seed.givesEgg ? [] : [evolveEggWon(member, id, now)]),
        ];
      }),
    ].join('; '),
  );
}

const speciesOf = ({ speciesId = SPECIES.id }: PetSeed): string => speciesId;

/** `member` is a query for the id of one Member. Without `arrival`, it arrived at its last command. */
function insertPet(
  id: string,
  member: string,
  seed: PetSeed,
  now: number,
  arrival?: number,
): string {
  const { name, warmth = name ? SPECIES.egg.warmthToHatch : 0, wellbeing = 'well' } = seed;
  const { food, hygiene, happiness, energy } = { ...SPECIES.hatch, ...seed.stats };
  const { stage: grown = 'baby', minutesAlone = 0 } = seed;
  const [stage, named, hatched] = name ? [grown, `'${name}'`, now] : ['egg', 'NULL', 'NULL'];
  const evolved = stage === 'adult' ? now : 'NULL';
  const updated = now - minutesAlone * 60_000;
  const sadSince = wellbeing === 'sad' ? updated : 'NULL';
  const [resting, restedAt] = seed.resting ? [1, updated] : [0, 'NULL'];
  return (
    'INSERT INTO carogotchis (id, member_id, species_id, name, stage, warmth, food, hygiene, ' +
    'happiness, energy, asleep, wellbeing, sad_since, growth_minutes, last_updated_at, ' +
    'created_at, hatched_at, evolved_at, resting, rested_at, sick_help_count, version) ' +
    `VALUES ('${id}', (${member}), '${speciesOf(seed)}', ${named}, '${stage}', ${warmth}, ${food}, ` +
    `${hygiene}, ${happiness}, ${energy}, ${seed.asleep ? 1 : 0}, '${wellbeing}', ${sadSince}, ` +
    `${seed.growthMinutes ?? 0}, ${updated}, ${arrival ?? updated}, ${hatched}, ${evolved}, ` +
    `${resting}, ${restedAt}, ${seed.sickHelps ?? 0}, 1)`
  );
}

/** What each Carogotchi wins once. The rest is once a day for the Member. */
const MILESTONES = ['hatch', 'evolve'] as const;

/** As `seedItemGrants` of the API tests. `member` is a query for the id of one Member. */
function itemsWon(
  member: string,
  petId: string,
  now: number,
  reasons: readonly string[] = ['care_day', 'play_day', ...MILESTONES],
): string {
  const day = clanDay(now);
  const keys = [
    ['care_day', `'care-day:' || id || ':${day}'`],
    ['play_day', `'play-day:' || id || ':${day}'`],
    ['hatch', `'hatch-item:${petId}'`],
    ['evolve', `'evolve-item:${petId}'`],
  ] as const;
  const rows = keys
    .filter(([reason]) => reasons.includes(reason))
    .map(
      ([reason, key]) =>
        `SELECT '${crypto.randomUUID()}', ${key}, id, 'item', 'invented', '${reason}', ` +
        `'delivered', '${petId}', '${day}', ${now}, ${now}, 1 FROM members WHERE id = (${member})`,
    );
  return (
    'INSERT INTO grants (id, grant_key, member_id, kind, content_id, reason, status, ' +
    `carogotchi_id, clan_day, created_at, delivered_at, version) ${rows.join(' UNION ALL ')}`
  );
}

/** As `seedEvolveEgg` of the API tests. `member` is a query for the id of one Member. */
export const evolveEggWon = (member: string, petId: string, now: number): string =>
  'INSERT INTO grants (id, grant_key, member_id, kind, content_id, reason, status, ' +
  'carogotchi_id, clan_day, created_at, delivered_at, version) ' +
  `VALUES ('${crypto.randomUUID()}', 'evolve-egg:${petId}', (${member}), 'egg', 'invented', ` +
  `'evolve', 'delivered', '${petId}', '${clanDay(now)}', ${now}, ${now}, 2)`;

/** An egg that waits. */
export interface EggSeed {
  /** «Por tu racha» without it. The web writes no line for one that it does not know. */
  readonly reason?: 'streak' | 'evolve' | (string & {});
  /** Without it, the first one that can be adopted. */
  readonly speciesId?: string;
}

/**
 * The only Member of that name has won those eggs, in that order, and they wait. They are added to
 * those that were waiting. Returns the ids of their grants. After `givePet`, which forgets them.
 */
export function giveEggs(displayName: string, seeds: readonly EggSeed[]): string[] {
  const member = `(SELECT id FROM members WHERE display_name = '${displayName}')`;
  const now = Date.now();
  const eggs = seeds.map((seed) => ({ id: crypto.randomUUID(), ...seed }));
  localSql(
    eggs
      .map(
        ({ id, reason = 'streak', speciesId = SPECIES.id }, index) =>
          'INSERT INTO grants (id, grant_key, member_id, kind, content_id, reason, status, ' +
          'carogotchi_id, clan_day, created_at, delivered_at, version) ' +
          `VALUES ('${id}', 'invented-egg:${id}', ${member}, 'egg', '${speciesId}', '${reason}', ` +
          `'pending', NULL, '${clanDay(now)}', ${now - 60_000 + index}, NULL, 1)`,
      )
      .join('; '),
  );
  return eggs.map(({ id }) => id);
}

/**
 * The only Member of that name has cared `days` days in a row, up to yesterday: the next care counts
 * one more. No browser test moves the clock of the server, so this is how it reaches a day that gives
 * an egg. `best` is the longest streak ever. After `givePet`, which forgets it.
 */
export function giveStreak(displayName: string, days: number, best = days): void {
  const member = `(SELECT id FROM members WHERE display_name = '${displayName}')`;
  localSql(
    `DELETE FROM streaks WHERE member_id = ${member}; ` +
      'INSERT INTO streaks (member_id, current, best, last_day, version) ' +
      `VALUES (${member}, ${days}, ${best}, '${dayBefore(clanDay(Date.now()))}', 1)`,
  );
}

/** That of the calendar: a day of the Clan may last 23 or 25 hours. */
const dayBefore = (day: string): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

/** What the only Member of that name has in the backpack, in place of what they had. */
export function giveItems(displayName: string, quantities: Readonly<Record<string, number>>): void {
  const member = `(SELECT id FROM members WHERE display_name = '${displayName}')`;
  const rows = Object.entries(quantities).map(
    ([itemId, quantity]) => `(${member}, '${itemId}', ${quantity}, 1)`,
  );
  const insert = 'INSERT INTO item_stacks (member_id, item_id, quantity, version) VALUES';
  localSql(
    `DELETE FROM item_stacks WHERE member_id = ${member}` +
      (rows.length ? `; ${insert} ${rows.join(', ')}` : ''),
  );
}

/** As if that Member had never adopted. */
export function takePetAway(displayName: string): void {
  localSql(forgetGame(`SELECT id FROM members WHERE display_name = '${displayName}'`));
}

/** The Member has already saved every game command that a Clan day allows. */
export function reachDailyLimit(displayName: string): void {
  const member = `(SELECT id FROM members WHERE display_name = '${displayName}')`;
  const [day, max] = [clanDay(Date.now()), CARE.dailyCommandMax];
  localSql(
    'INSERT INTO daily_usage (member_id, usage_type, clan_day, count) ' +
      `VALUES (${member}, 'command', '${day}', ${max}) ` +
      `ON CONFLICT (member_id, usage_type, clan_day) DO UPDATE SET count = ${max}`,
  );
}

/** The Member has already done that `count` times today, for the squares of a visit and its limit. */
export function giveUses(
  displayName: string,
  type: 'help' | 'gift' | 'emote' | 'visit' | 'date',
  count: number,
): void {
  const member = `(SELECT id FROM members WHERE display_name = '${displayName}')`;
  localSql(
    'INSERT INTO daily_usage (member_id, usage_type, clan_day, count) ' +
      `VALUES (${member}, '${type}', '${clanDay(Date.now())}', ${count}) ` +
      `ON CONFLICT (member_id, usage_type, clan_day) DO UPDATE SET count = ${count}`,
  );
}

/**
 * Those two have had dates before, and have `points` between them. Both are found by their names, which
 * have to be of one Carogotchi only. After `givePet`, which forgets it. The eggs of those points were
 * given with them, unless `milestones` says how many: with 19, the next date gives the first one.
 */
export function giveFriendship(
  one: string,
  other: string,
  points: number,
  milestones = milestonesOf(points),
): void {
  const pair = [one, other].map((name) => `(SELECT id FROM carogotchis WHERE name = '${name}')`);
  const familyOf = (name: string) =>
    '(SELECT members.family_id FROM members JOIN carogotchis ON carogotchis.member_id = members.id ' +
    `WHERE carogotchis.name = '${name}')`;
  const now = Date.now();
  localSql(
    'INSERT INTO friendships (id, carogotchi_a_id, carogotchi_b_id, cross_family, points, level, ' +
      'milestones_granted, created_at, last_date_at, version) ' +
      `VALUES ('${crypto.randomUUID()}', MIN(${pair}), MAX(${pair}), ` +
      `${familyOf(one)} <> ${familyOf(other)}, ${points}, ${levelOf(points)}, ` +
      // Two of one Family never have any.
      `CASE WHEN ${familyOf(one)} <> ${familyOf(other)} THEN ${milestones} ELSE 0 END, ` +
      `${now}, ${now}, 1)`,
  );
}

/** The hearts of those points. */
export const levelOf = (points: number): number =>
  Math.min(FRIENDSHIP.maxLevel, Math.floor(points / FRIENDSHIP.pointsPerLevel));

export const milestonesOf = (points: number): number => {
  const { firstEggAt, eggEvery } = FRIENDSHIP;
  return points < firstEggAt ? 0 : 1 + Math.floor((points - firstEggAt) / eggEvery);
};

/**
 * Every egg at home of the only Member of that name needs one touch of warmth more, and takes it now:
 * those of friendship wait four hours from one to the next. The page reads it on its next read.
 */
export function almostHatch(displayName: string): void {
  localSql(
    `UPDATE carogotchis SET warmth = ${SPECIES.egg.warmthToHatch - 1}, last_warmed_at = NULL, ` +
      "version = version + 1 WHERE stage = 'egg' AND resting = 0 AND member_id = " +
      `(SELECT id FROM members WHERE display_name = '${displayName}')`,
  );
}

/** What the seeded facts say when the test does not. That of an egg of friendship has no pair in it. */
const PAYLOADS = {
  'visit.made': {},
  'interaction.help': { kind: 'feed' },
  'interaction.gift': { itemId: 'tirita', applied: true },
  'interaction.emote': { emoteId: 'hola' },
  'interaction.date': { points: 2, level: 0 },
  'carogotchi.hatched': { speciesId: SPECIES.id },
  'carogotchi.evolved': {},
  'carogotchi.became_sick': {},
  'egg.granted': { speciesId: SPECIES.id, reason: 'streak' },
  'care.performed': { action: 'feed' },
} as const;

/** One fact of the Muro (story 8.1). Members and Carogotchis go by their names, of which there is one. */
export interface FactSeed {
  readonly type: keyof typeof PAYLOADS;
  /** Nobody in `carogotchi.became_sick`. */
  readonly actor?: string;
  /** Without it, the actor. In an egg of friendship the actor is the friend. */
  readonly owner?: string;
  /** Always of the owner. None in an egg that waits. */
  readonly pet?: string;
  /** Only in a date: that of the actor. */
  readonly other?: string;
  /** Clan days before today, 0 without it. */
  readonly daysAgo?: number;
  /** Without it, that of the type: `normal` in an egg and in a hatching, none in the others. */
  readonly origin?: 'normal' | 'friendship';
  readonly payload?: object;
}

/** In SQL: that column of the only Member of that name. */
const ofMember = (name: string, column: 'id' | 'family_id') =>
  `(SELECT ${column} FROM members WHERE display_name = '${name}')`;

export const petIdNamed = (name: string) =>
  String(localRow(`SELECT id FROM carogotchis WHERE name = '${name}'`)?.id);

/**
 * Those facts have already been saved, from the newest to the oldest, each a millisecond before the one
 * that is given before it on its day. Returns their ids. After `givePet`, which forgets them. That one
 * is sick is in the Muro only while it is: it goes with a `sick(…)` in `givePet`.
 */
export function giveFacts(seeds: readonly FactSeed[]): string[] {
  const now = Date.now();
  const dayOf = (daysAgo: number) =>
    new Date(Date.parse(`${clanDay(now)}T00:00:00Z`) - daysAgo * 86_400_000)
      .toISOString()
      .slice(0, 10);
  return seeds.map((seed, index) => {
    const { type, actor, owner = actor, pet, other, daysAgo = 0 } = seed;
    const { origin = ['egg.granted', 'carogotchi.hatched'].includes(type) ? 'normal' : undefined } =
      seed;
    const day = dayOf(daysAgo);
    // Noon UTC is of that same day in the zone of the Clan.
    const at = (daysAgo === 0 ? now : Date.parse(`${day}T12:00:00Z`)) - index;
    const petId = pet && petIdNamed(pet);
    // That of `transitionId`, so that the change is never told twice.
    const id = type === 'carogotchi.became_sick' ? `${type}:${petId}:${at}` : crypto.randomUUID();
    const payload = seed.payload ?? {
      ...PAYLOADS[type],
      ...(type === 'egg.granted' && origin === 'friendship' && { reason: 'friendship' }),
    };
    const memberOf = (name: string | undefined, column: 'id' | 'family_id') =>
      name ? ofMember(name, column) : 'NULL';
    localSql(
      'INSERT INTO activity (seq, id, type, actor_member_id, actor_family_id, carogotchi_id, ' +
        'other_carogotchi_id, owner_member_id, owner_family_id, origin, clan_day, occurred_at, ' +
        'recorded_at, payload) SELECT COALESCE(MAX(seq), 0) + 1, ' +
        `'${id}', '${type}', ${memberOf(actor, 'id')}, ${memberOf(actor, 'family_id')}, ` +
        `${petId ? `'${petId}'` : 'NULL'}, ` +
        `${other ? `(SELECT id FROM carogotchis WHERE name = '${other}')` : 'NULL'}, ` +
        `${memberOf(owner, 'id')}, ${memberOf(owner, 'family_id')}, ` +
        `${origin ? `'${origin}'` : 'NULL'}, '${clanDay(at)}', ${at}, ${at}, ` +
        `'${JSON.stringify(payload)}' FROM activity`,
    );
    return id;
  });
}

/** The mark of the only Member of that name: the `seq` up to which they have seen; 0 without a row. */
export const markOf = (displayName: string): number =>
  Number(
    localRow(
      `SELECT last_seen_seq FROM activity_seen WHERE member_id = ${ofMember(displayName, 'id')}`,
    )?.last_seen_seq ?? 0,
  );

/**
 * As if that Member had just said «¡Vale!» on another device: nothing that has happened up to now opens
 * «Mientras no estabas» for them. After `givePet`, which forgets the mark, and after what has happened.
 */
export const markAsSeen = (displayName: string): void =>
  localSql(
    'INSERT INTO activity_seen (member_id, last_seen_seq) SELECT id, ' +
      '(SELECT COALESCE(MAX(seq), 0) FROM activity) FROM members ' +
      `WHERE display_name = '${displayName}' ` +
      'ON CONFLICT (member_id) DO UPDATE SET last_seen_seq = excluded.last_seen_seq',
  );

/**
 * `actor` took `other` to a date with `pet`, of `owner`, and it gave `owner` an egg that waits: the date,
 * the egg and its grant, of one instant. That of the actor is not seeded. Returns the id of the grant.
 */
export function giveDateWithEgg(
  date: Required<Pick<FactSeed, 'actor' | 'owner' | 'pet' | 'other'>> &
    Pick<FactSeed, 'daysAgo' | 'payload'>,
  speciesId = SPECIES.id,
): string {
  const [dateId] = giveFacts([{ ...date, type: 'interaction.date' }]);
  const { actor, owner, pet, other } = date;
  const [grantId, friendshipId] = [crypto.randomUUID(), crypto.randomUUID()];
  const payload = JSON.stringify({
    speciesId,
    reason: 'friendship',
    friendshipId,
    milestone: 1,
    ownCarogotchiId: petIdNamed(pet),
    otherCarogotchiId: petIdNamed(other),
  });
  localSql(
    'INSERT INTO grants (id, grant_key, member_id, kind, content_id, reason, status, ' +
      'carogotchi_id, clan_day, created_at, delivered_at, version) ' +
      `SELECT '${grantId}', 'friendship:${friendshipId}:1:' || ${ofMember(owner, 'id')}, ` +
      `${ofMember(owner, 'id')}, 'egg', '${speciesId}', 'friendship', 'pending', NULL, clan_day, ` +
      `occurred_at, NULL, 1 FROM activity WHERE id = '${dateId}'; ` +
      'INSERT INTO activity (seq, id, type, actor_member_id, actor_family_id, owner_member_id, ' +
      'owner_family_id, origin, clan_day, occurred_at, recorded_at, payload) ' +
      `SELECT (SELECT MAX(seq) + 1 FROM activity), '${crypto.randomUUID()}', 'egg.granted', ` +
      `${ofMember(actor, 'id')}, ${ofMember(actor, 'family_id')}, ${ofMember(owner, 'id')}, ` +
      `${ofMember(owner, 'family_id')}, 'friendship', clan_day, occurred_at, recorded_at, ` +
      `'${payload}' FROM activity WHERE id = '${dateId}'`,
  );
  return grantId;
}

/**
 * How many days of the week that the ranking shows have ended, in the Clan: from 1 on Tuesday to 6 on
 * Sunday and, on Monday, the 7 of the week before.
 */
export const finishedDays = (): number =>
  (new Date(`${clanDay(Date.now())}T00:00:00Z`).getUTCDay() + 6) % 7 || 7;

/**
 * That Member has been in the Clan since before the week that the ranking shows, and has cared for theirs on the last `days`
 * finished days of it, or on all of them; with 0, on none. Without this, whoever a test has just created
 * has no day that counts until tomorrow. Nothing is of today nor of an earlier week, which do not count.
 */
export function givePlayedDays(displayName: string, days = finishedDays()): void {
  const finished = finishedDays();
  if (days > finished) throw new Error(`That week has ${finished} finished days, not ${days}`);
  localSql(
    `UPDATE members SET created_at = ${Date.now() - 8 * 86_400_000} ` +
      `WHERE display_name = '${displayName}'`,
  );
  giveFacts(
    Array.from({ length: days }, (_, index) => ({
      type: 'care.performed',
      actor: displayName,
      daysAgo: index + 1,
    })),
  );
}

/**
 * Nothing has ever happened in the Clan: the Muro is empty in both segments, also when other spec files
 * have used this database (`pnpm e2e:ci` and a whole run against the built output).
 */
export const forgetFacts = (): void =>
  localSql(
    'DROP TRIGGER activity_no_update; DROP TRIGGER activity_no_delete; ' +
      `DELETE FROM activity; ${MARKS_IN_REACH}${APPEND_ONLY}\n`,
  );

/**
 * The only Carogotchi of that name is an egg without a name from now on: `giveFacts` finds them by it,
 * and an egg has none. After `giveFacts`.
 */
export const turnIntoEgg = (name: string): void =>
  localSql(
    "UPDATE carogotchis SET stage = 'egg', name = NULL, warmth = 0, hatched_at = NULL, " +
      `evolved_at = NULL, version = version + 1 WHERE name = '${name}'`,
  );

/** Removes an invented Family with all that hangs from it. Never the Family of the clan admin. */
export function removeFamily(name: string): void {
  const family =
    `SELECT id FROM families WHERE name_key = '${name.toLowerCase()}' ` +
    `AND id NOT IN (SELECT family_id FROM members WHERE role = 'clan_admin')`;
  const members = `SELECT id FROM members WHERE family_id IN (${family})`;
  const passes = `SELECT id FROM device_passes WHERE family_id IN (${family})`;
  const either = `member_id IN (${members}) OR device_pass_id IN (${passes})`;
  localSql(
    `DELETE FROM device_pass_members WHERE ${either}; ` +
      `DELETE FROM sessions WHERE ${either}; ` +
      `DELETE FROM device_passes WHERE family_id IN (${family}); ` +
      forgetGame(members) +
      `DELETE FROM member_retirements WHERE member_id IN (${members}); ` +
      `DELETE FROM members WHERE family_id IN (${family}); ` +
      `DELETE FROM family_codes WHERE family_id IN (${family}); ` +
      `DELETE FROM families WHERE id IN (${family})`,
  );
}

/** An invented profile of the clan admin's Family that enters with a PIN of its own. */
export const NEIGHBOUR = { name: 'Prueba Ana', pin: '7392' };

export function removeNeighbour(): void {
  removeProfiles([NEIGHBOUR.name]);
}

export function addNeighbour(): void {
  removeNeighbour();
  addProfile(memberWithPin(NEIGHBOUR.name, NEIGHBOUR.pin));
}

/** As if the sessions of that profile had been unused for 91 days. */
export function expireNeighbourSessions(): void {
  expireSessions(`SELECT id FROM members WHERE display_name = '${NEIGHBOUR.name}'`);
}

/** Invented profiles of the clan admin's Family, blocked by ten failures. */
export const BLOCKED = {
  family: { name: 'Prueba Diez', role: 'member' },
  clan: { name: 'Prueba Jefa', role: 'family_admin' },
} as const;

export function removeBlockedProfiles(): void {
  removeProfiles(Object.values(BLOCKED).map(({ name }) => name));
}

export function removeProfiles(displayNames: string[]): void {
  const names = displayNames.map((name) => `'${name}'`).join(', ');
  const ids = `SELECT id FROM members WHERE display_name IN (${names})`;
  localSql(
    `DELETE FROM device_pass_members WHERE member_id IN (${ids}); ` +
      `DELETE FROM sessions WHERE member_id IN (${ids}); ` +
      forgetGame(ids) +
      `DELETE FROM member_retirements WHERE member_id IN (${ids}); ` +
      `DELETE FROM members WHERE display_name IN (${names})`,
  );
}

/** Their PIN is never evaluated, so the stored hash is a filler. */
export function addBlockedProfiles(): void {
  removeBlockedProfiles();
  for (const { name, role } of Object.values(BLOCKED)) {
    const [salt, pinHmac] = ['0'.repeat(32), '0'.repeat(64)];
    addProfile({ id: crypto.randomUUID(), name, role, salt, pinHmac, failedCount: 10 });
  }
}

interface InventedProfile {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly salt: string;
  readonly pinHmac: string;
  readonly failedCount: number;
}

/** In the clan admin's Family, with a PIN that is not temporary. */
const addProfile = (profile: InventedProfile): void =>
  localSql(insertProfile(profile, "SELECT family_id FROM members WHERE role = 'clan_admin'"));

/** `family` is a query for the id of one Family. */
const insertProfile = (
  { id, name, role, salt, pinHmac, failedCount }: InventedProfile,
  family: string,
): string =>
  'INSERT INTO members (id, family_id, display_name, display_name_key, avatar_id, role, ' +
  'status, pin_salt, pin_hmac, pin_temporary, pin_failed_count, created_at, version) ' +
  `VALUES ('${id}', (${family}), '${name}', '${name.toLowerCase()}', 'avatar-2', '${role}', ` +
  `'active', '${salt}', '${pinHmac}', 0, ${failedCount}, ${Date.now()}, 1)`;

/** An HMAC with the secret of the local Worker. */
const peppered = (text: string): string =>
  createHmac('sha256', Buffer.from(localSecret('AUTH_PEPPER'), 'hex'))
    .update(text)
    .digest('hex');

/** A Member who enters with `pin`, which is stored as AD-27 says. */
function memberWithPin(name: string, pin: string): InventedProfile {
  const id = crypto.randomUUID();
  const salt = '0'.repeat(32);
  const pinHmac = peppered(`pin:v1:${id}${salt}${pin}`);
  return { id, name, role: 'member', salt, pinHmac, failedCount: 0 };
}

/** A Family of the Clan with an active code, for the tests of story 1.2. Remove it afterwards. */
export function addFamily(name: string, code: string): void {
  removeFamily(name);
  const id = crypto.randomUUID();
  const codeHmac = peppered(`code:v1:${code}`);
  localSql(
    'INSERT INTO families (id, clan_id, name, name_key, created_at, version) ' +
      `SELECT '${id}', id, '${name}', '${name.toLowerCase()}', ${Date.now()}, 1 FROM clans; ` +
      'INSERT INTO family_codes (id, family_id, code_hmac, status, created_at, version) ' +
      `VALUES ('${crypto.randomUUID()}', '${id}', '${codeHmac}', 'active', ${Date.now()}, 1)`,
  );
}

/** Invented Members of that Family who enter with `pin`, written with one command. */
export function addMembers(family: string, names: string[], pin: string): void {
  const familyId = `SELECT id FROM families WHERE name_key = '${family.toLowerCase()}'`;
  localSql(names.map((name) => insertProfile(memberWithPin(name, pin), familyId)).join('; '));
}

/** As the clan admin does when naming a family admin. The name must be of one Member only. */
export function makeFamilyAdmin(name: string): void {
  localSql(`UPDATE members SET role = 'family_admin' WHERE display_name = '${name}'`);
}
