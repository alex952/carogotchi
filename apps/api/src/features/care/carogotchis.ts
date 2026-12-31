/** The rows of `carogotchis`, and what a person sees of them. */

import { care, speciesById } from '@caromagotchi/content/data';
import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import type { Mini } from '@caromagotchi/contracts/clan-view';
import {
  type AdvanceResult,
  advance,
  availableActions,
  type CareState,
  metersOf,
  newEgg,
} from '@caromagotchi/rules/care';
import { readWholeByIds } from '../../store/read-whole';
import type { SqlValue, Statement, Store, VersionIs } from '../../store/store';

export interface Carogotchi {
  readonly id: string;
  readonly ownerId: string;
  readonly speciesId: string;
  readonly name: string | null;
  /** Valid at its `lastUpdatedAt`. */
  readonly state: CareState;
  readonly hatchedAt: number | null;
  readonly evolvedAt: number | null;
  readonly version: number;
}

interface Row {
  id: string;
  member_id: string;
  species_id: string;
  name: string | null;
  stage: CareState['stage'];
  warmth: number;
  last_warmed_at: number | null;
  food: number;
  hygiene: number;
  happiness: number;
  energy: number;
  asleep: 0 | 1;
  wellbeing: CareState['wellbeing'];
  sad_since: number | null;
  growth_minutes: number;
  last_updated_at: number;
  hatched_at: number | null;
  evolved_at: number | null;
  rested_at: number | null;
  sick_help_count: number;
  version: number;
}

/** A cold egg of that Species that comes to live with the Member. */
export const arrivingEgg = (ownerId: string, speciesId: string, now: number): Carogotchi => ({
  id: crypto.randomUUID(),
  ownerId,
  speciesId,
  name: null,
  state: newEgg(now, speciesById(speciesId)),
  hatchedAt: null,
  evolvedAt: null,
  version: 1,
});

/** With their table, because `members` has some of the same names. */
const COLUMNS = `carogotchis.id, carogotchis.member_id, carogotchis.species_id, carogotchis.name,
    carogotchis.stage, carogotchis.warmth, carogotchis.last_warmed_at, carogotchis.food,
    carogotchis.hygiene, carogotchis.happiness, carogotchis.energy, carogotchis.asleep,
    carogotchis.wellbeing, carogotchis.sad_since, carogotchis.growth_minutes,
    carogotchis.last_updated_at, carogotchis.hatched_at, carogotchis.evolved_at,
    carogotchis.rested_at, carogotchis.sick_help_count, carogotchis.version`;

const SELECT = `SELECT ${COLUMNS} FROM carogotchis`;

/**
 * Every one of them, from the oldest to the newest, also if their owner is retired. Only for
 * reactivating: without a limit, because none may be left out.
 */
export async function listAllCarogotchis(store: Store, ownerId: string): Promise<Carogotchi[]> {
  const rows = await store.query<Row>(`${SELECT} WHERE member_id = ? ORDER BY created_at, id`, [
    ownerId,
  ]);
  return rows.map(fromRow);
}

/** Those at home, from the oldest to the newest. Only for retiring, and so without a limit. */
export async function listAllAtHome(store: Store, ownerId: string): Promise<Carogotchi[]> {
  const rows = await store.query<Row>(
    `${SELECT} WHERE member_id = ? AND resting = 0 ORDER BY created_at, id`,
    [ownerId],
  );
  return rows.map(fromRow);
}

/** The stage of each one that the Member has at home, for the two counts of AD-75. */
export async function stagesAtHome(store: Store, ownerId: string): Promise<CareState['stage'][]> {
  const rows = await store.query<Pick<Row, 'stage'>>(
    'SELECT stage FROM carogotchis WHERE member_id = ? AND resting = 0',
    [ownerId],
  );
  return rows.map(({ stage }) => stage);
}

/** Those of several Members, also if they are retired. Only for `listCarogotchisForMetrics`. */
export async function listCarogotchisOfAll(
  store: Store,
  ownerIds: readonly string[],
): Promise<Carogotchi[]> {
  const rows = await readWholeByIds<Row>(
    store,
    ownerIds,
    (marks) => `${SELECT} WHERE member_id IN (${marks})`,
  );
  return rows.map(fromRow);
}

export async function findCarogotchi(store: Store, id: string): Promise<Carogotchi | undefined> {
  const [row] = await store.query<Row>(`${SELECT} WHERE id = ?`, [id]);
  return row && fromRow(row);
}

/** Only while its owner is active: nobody can tell a retired one from one that never existed. */
const OWNER_IS_ACTIVE = `EXISTS (SELECT 1 FROM members
  WHERE members.id = carogotchis.member_id AND members.status = 'active')`;

/** Of the answers with a list of Carogotchis. */
export const MAX_LISTED = 200;

/**
 * What an active Member sees of their own: those at home and then those that rest, each group from
 * the oldest to the newest. Past the limit, the newest that rest are left out.
 */
export async function listOwnCarogotchis(store: Store, ownerId: string): Promise<Carogotchi[]> {
  const rows = await store.query<Row>(
    `${SELECT} WHERE member_id = ? AND ${OWNER_IS_ACTIVE}
     ORDER BY resting, created_at, id LIMIT ?`,
    [ownerId, MAX_LISTED],
  );
  return rows.map(fromRow);
}

/** What the others see of an active Member: those at home, from the oldest to the newest (AD-70). */
export async function listVisibleCarogotchis(
  store: Store,
  ownerId: string,
  max: number,
): Promise<Carogotchi[]> {
  const rows = await store.query<Row>(
    `${SELECT} WHERE member_id = ? AND resting = 0 AND ${OWNER_IS_ACTIVE}
     ORDER BY created_at, id LIMIT ?`,
    [ownerId, max],
  );
  return rows.map(fromRow);
}

/** Of the list of the whole Clan: several times what it has at home. */
const MAX_IN_CLAN = 500;

/** What `listVisibleCarogotchis` gives of each active Member, for all of them and by owner (AD-95). */
export async function listAllVisibleCarogotchis(store: Store): Promise<Carogotchi[]> {
  const rows = await store.query<Row>(
    `SELECT ${COLUMNS}
     FROM members JOIN carogotchis ON carogotchis.member_id = members.id
     WHERE members.status = 'active' AND carogotchis.resting = 0
     ORDER BY members.id, carogotchis.created_at, carogotchis.id
     LIMIT ?`,
    [MAX_IN_CLAN],
  );
  return rows.map(fromRow);
}

/** What `askerId` is told of it: one that rests exists only for its owner. */
export async function findCarogotchiFor(
  store: Store,
  id: string,
  askerId: string,
): Promise<Carogotchi | undefined> {
  const [row] = await store.query<Row>(
    `${SELECT} WHERE id = ? AND (resting = 0 OR member_id = ?) AND ${OWNER_IS_ACTIVE}`,
    [id, askerId],
  );
  return row && fromRow(row);
}

/** For the others: one that rests is as one that does not exist. */
export async function findVisibleCarogotchi(
  store: Store,
  id: string,
): Promise<Carogotchi | undefined> {
  const [row] = await store.query<Row>(
    `${SELECT} WHERE id = ? AND resting = 0 AND ${OWNER_IS_ACTIVE}`,
    [id],
  );
  return row && fromRow(row);
}

const fromRow = (row: Row): Carogotchi => ({
  id: row.id,
  ownerId: row.member_id,
  speciesId: row.species_id,
  name: row.name,
  state: {
    stage: row.stage,
    warmth: row.warmth,
    lastWarmedAt: row.last_warmed_at,
    food: row.food,
    hygiene: row.hygiene,
    happiness: row.happiness,
    energy: row.energy,
    asleep: row.asleep === 1,
    wellbeing: row.wellbeing,
    sadSince: row.sad_since,
    growthMinutes: row.growth_minutes,
    lastUpdatedAt: row.last_updated_at,
    restedAt: row.rested_at,
    sickHelpCount: row.sick_help_count,
  },
  hatchedAt: row.hatched_at,
  evolvedAt: row.evolved_at,
  version: row.version,
});

/** What changes in the life of a Carogotchi, in the order of both statements below. */
const changing = ({ name, state, hatchedAt, evolvedAt }: Carogotchi): SqlValue[] => [
  name,
  state.stage,
  state.warmth,
  state.lastWarmedAt,
  state.food,
  state.hygiene,
  state.happiness,
  state.energy,
  state.asleep ? 1 : 0,
  state.wellbeing,
  state.sadSince,
  state.growthMinutes,
  state.lastUpdatedAt,
  hatchedAt,
  evolvedAt,
  state.restedAt === null ? 0 : 1,
  state.restedAt,
  state.sickHelpCount,
];

export const insertCarogotchi = (carogotchi: Carogotchi, now: number): Statement => ({
  sql: `INSERT INTO carogotchis (name, stage, warmth, last_warmed_at, food, hygiene, happiness,
          energy, asleep, wellbeing, sad_since, growth_minutes, last_updated_at, hatched_at,
          evolved_at, resting, rested_at, sick_help_count, version, id, member_id, species_id,
          created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  params: [
    ...changing(carogotchi),
    carogotchi.version,
    carogotchi.id,
    carogotchi.ownerId,
    carogotchi.speciesId,
    now,
  ],
});

/** Nobody has changed it since it was read. */
export const versionOf = ({ id, version }: Carogotchi): VersionIs => ({
  name: 'versionIs',
  table: 'carogotchis',
  id,
  version,
});

/** Its batch guards the `version` that was read; `carogotchi` brings the next one. */
export const updateCarogotchi = (carogotchi: Carogotchi): Statement => ({
  sql: `UPDATE carogotchis
        SET name = ?, stage = ?, warmth = ?, last_warmed_at = ?, food = ?, hygiene = ?,
          happiness = ?, energy = ?, asleep = ?, wellbeing = ?, sad_since = ?, growth_minutes = ?,
          last_updated_at = ?, hatched_at = ?, evolved_at = ?, resting = ?, rested_at = ?,
          sick_help_count = ?, version = ?
        WHERE id = ?`,
  params: [...changing(carogotchi), carogotchi.version, carogotchi.id],
});

/**
 * Only its name: what time has done stays pending. Its batch guards the `version` that was read.
 */
export const renameStatement = (id: string, name: string): Statement => ({
  sql: 'UPDATE carogotchis SET name = ?, version = version + 1 WHERE id = ?',
  params: [name, id],
});

export type OwnerView = CarogotchiView & Required<Pick<CarogotchiView, 'actions'>>;

/** As it is at `now`, for its owner: with what they can do. Nothing is saved (AD-45). */
export function viewForOwner(carogotchi: Carogotchi, now: number): OwnerView {
  const advanced = advanceTo(carogotchi, now);
  const species = speciesById(carogotchi.speciesId);
  return {
    ...viewOf(carogotchi, advanced),
    actions: availableActions(advanced.state, now, species, care),
  };
}

export const advanceTo = ({ state, speciesId }: Carogotchi, now: number): AdvanceResult =>
  advance(state, now, speciesById(speciesId), care);

/** What anybody may see of it, once advanced: never what can be done. */
export function viewOf(
  { id, ownerId, speciesId, name, version }: Carogotchi,
  { state, hatchReady, evolveReady }: AdvanceResult,
): CarogotchiView {
  const { stage, wellbeing, asleep, food, hygiene, happiness, energy, warmth } = state;
  return {
    id,
    ownerId,
    speciesId,
    stage,
    name,
    wellbeing,
    asleep,
    stats: { food, hygiene, happiness, energy },
    meters: metersOf(state, care),
    egg:
      stage === 'egg' ? { warmth, warmthToHatch: speciesById(speciesId).egg.warmthToHatch } : null,
    hatchReady,
    evolveReady,
    resting: state.restedAt !== null,
    version,
  };
}

/** The little that a list of the Clan says of it, once advanced. */
export const miniOf = (
  { id, speciesId, name, version }: Carogotchi,
  { state: { stage, wellbeing, asleep } }: AdvanceResult,
): Mini => ({ id, speciesId, stage, name, wellbeing, asleep, version });
