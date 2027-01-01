/** What other modules read of the Carogotchis (AD-46). It never writes. */
import { care, speciesById } from '@caromagotchi/content/data';
import { findSpecies } from '@caromagotchi/content/species';
import type { Profile } from '@caromagotchi/contracts/auth';
import type { CarogotchiView, MemberCarogotchis } from '@caromagotchi/contracts/carogotchi';
import type { Mini } from '@caromagotchi/contracts/clan-view';
import type { WallCarogotchi } from '@caromagotchi/contracts/wall';
import { availableHelps, type Transition } from '@caromagotchi/rules/care';
import { readWholeByIds } from '../../store/read-whole';
import type { Store } from '../../store/store';
import {
  advanceTo,
  type Carogotchi,
  findCarogotchiFor,
  findVisibleCarogotchi,
  listAllVisibleCarogotchis,
  listCarogotchisOfAll,
  listOwnCarogotchis,
  listVisibleCarogotchis,
  MAX_LISTED,
  miniOf,
  viewOf,
} from './carogotchis';

export interface CarogotchiReading {
  /** As it is at `now`. Without `actions`, which are only for its owner. */
  readonly carogotchi: CarogotchiView;
  /**
   * What time has done since the last command and no command has saved yet, in order of
   * `occurredAt`. Their `transitionId` is the id that the stored fact will have, so whoever shows
   * facts can join both without repeating any.
   */
  readonly pendingTransitions: readonly Transition[];
}

/** Of the reads for other modules. */
const MAX_READ = 50;

/**
 * Those that an active Member has at home, from the oldest to the newest; none if they are retired.
 * It is for the others, so it says nothing of those that rest (AD-70).
 */
export async function listCarogotchisOf(
  store: Store,
  memberId: string,
  now: number,
): Promise<readonly CarogotchiReading[]> {
  const found = await listVisibleCarogotchis(store, memberId, MAX_READ);
  return found.map((carogotchi) => readingOf(carogotchi, now));
}

/**
 * The ids of those that an active Member has at home and that are not eggs, in the order of
 * `listCarogotchisOf`. One whose Species the content does not know is left out, as in the Clan
 * (D-E06-46). Time never makes one of these an egg, so nothing is advanced.
 */
export async function listGrownIdsOf(store: Store, memberId: string): Promise<readonly string[]> {
  const found = await listVisibleCarogotchis(store, memberId, MAX_READ);
  return found
    .filter(({ speciesId, state }) => state.stage !== 'egg' && findSpecies(speciesId))
    .map(({ id }) => id);
}

/**
 * What `askerId` is told about those of a Member: only those at home, or all of them when they ask
 * about themselves. Never with `actions`.
 */
export async function listForAnyone(
  store: Store,
  memberId: string,
  askerId: string,
  now: number,
): Promise<MemberCarogotchis> {
  const found =
    askerId === memberId
      ? await listOwnCarogotchis(store, memberId)
      : await listVisibleCarogotchis(store, memberId, MAX_LISTED);
  return {
    serverNow: now,
    carogotchis: found.map((carogotchi) => viewOf(carogotchi, advanceTo(carogotchi, now))),
  };
}

/** One of those that the whole Clan sees. */
export interface ClanCarogotchi {
  readonly ownerId: string;
  /** As it is at `now`, with the `version` of its row. */
  readonly mini: Mini;
  /** As those of `CarogotchiReading`. */
  readonly pendingTransitions: readonly Transition[];
}

/**
 * Those at home of every active Member, by owner and then from the oldest to the newest. One query for
 * all of them, which starts at the active Members and never reads one that rests, with a `LIMIT` of
 * 500 (AD-95). Nothing is saved. One whose Species the content does not know is left out, as in the
 * Carodex, or nobody would read the Clan (D-E06-46).
 */
export async function listClanCarogotchis(
  store: Store,
  now: number,
): Promise<readonly ClanCarogotchi[]> {
  const found = await listAllVisibleCarogotchis(store);
  const known = found.filter(({ speciesId }) => findSpecies(speciesId));
  return known.map((carogotchi) => {
    const advanced = advanceTo(carogotchi, now);
    return {
      ownerId: carogotchi.ownerId,
      mini: miniOf(carogotchi, advanced),
      pendingTransitions: advanced.transitions,
    };
  });
}

/**
 * How those are called now, by id, also one that rests or whose owner is retired: the other exception
 * to the filter of AD-46, and only for the past entries of the Muro. Whether it can be visited is for
 * `listClanCarogotchis` to say. One query for up to 90 ids, and none without any.
 */
export async function readWallCarogotchis(
  store: Store,
  ids: readonly string[],
): Promise<ReadonlyMap<string, WallCarogotchi>> {
  // Nothing is advanced: neither of the four changes by itself, only with a command.
  const rows = await readWholeByIds<WallCarogotchi>(
    store,
    ids,
    (marks) => `SELECT id, name, species_id AS "speciesId", stage FROM carogotchis
     WHERE id IN (${marks})`,
  );
  return new Map(rows.map((row) => [row.id, row]));
}

/** One Carogotchi for whoever looks at it, and what a help of each kind would get. */
export interface CarogotchiForVisit {
  /** As it is at `now`. Never with `actions`, not even for its owner. */
  readonly carogotchi: CarogotchiView;
  readonly helps: ReturnType<typeof availableHelps>;
}

/** `null` if there is no such one, its owner is retired or it rests and is not of `askerId`. */
export async function readForVisit(
  store: Store,
  id: string,
  askerId: string,
  now: number,
): Promise<CarogotchiForVisit | null> {
  const found = await findCarogotchiFor(store, id, askerId);
  if (!found) return null;
  const advanced = advanceTo(found, now);
  return {
    carogotchi: viewOf(found, advanced),
    helps: availableHelps(advanced.state, now, speciesById(found.speciesId), care),
  };
}

/** `null` if there is no such one, it rests or its owner is retired. */
export async function readCarogotchi(
  store: Store,
  id: string,
  now: number,
): Promise<CarogotchiReading | null> {
  const found = await findVisibleCarogotchi(store, id);
  return found ? readingOf(found, now) : null;
}

/** What `metrics` may know of a Carogotchi. Without its name, which no figure needs. */
export interface CarogotchiForMetrics {
  readonly id: string;
  readonly ownerId: string;
  /** Null in an egg. Retiring its owner does not move it. */
  readonly hatchedAt: number | null;
  /** Since when it rests, or null at home. Of the rests that are over nothing is kept. */
  readonly restedAt: number | null;
  /** Those up to `until` that no command has saved yet, in order of `occurredAt`. */
  readonly pendingTransitions: readonly Transition[];
}

/**
 * Every Carogotchi of those Members, also if they are retired now: the only exception to the filter
 * of AD-46, and only for `metrics`. It has no limit per Member, because none may be left out.
 *
 * `until` is the end of a closed week, and the Members are those active then. None of them can
 * have a retirement open since before `until`, so nothing is advanced past a `retired_at`.
 */
export async function listCarogotchisForMetrics(
  store: Store,
  memberIds: readonly string[],
  until: number,
): Promise<readonly CarogotchiForMetrics[]> {
  const found = await listCarogotchisOfAll(store, memberIds);
  return found.map((carogotchi) => ({
    id: carogotchi.id,
    ownerId: carogotchi.ownerId,
    hatchedAt: carogotchi.hatchedAt,
    restedAt: carogotchi.state.restedAt,
    pendingTransitions: advanceTo(carogotchi, until).transitions,
  }));
}

/** A Species that a Member has seen hatch, whether those of it are at home or rest. */
export interface Discovery {
  readonly speciesId: string;
  /** When the first one hatched. */
  readonly discoveredAt: number;
  readonly owned: number;
}

/** Those of one Member, in no order: that of the catalogue is for whoever answers. */
export const listDiscoveries = (store: Store, memberId: string): Promise<readonly Discovery[]> =>
  store.query<Discovery>(
    `SELECT species_id AS "speciesId", MIN(hatched_at) AS "discoveredAt", COUNT(*) AS owned
     FROM carogotchis
     WHERE member_id = ? AND hatched_at IS NOT NULL
     GROUP BY species_id`,
    [memberId],
  );

/** That a Member of a Family has a Species. */
export interface FamilyDiscovery {
  readonly speciesId: string;
  readonly member: Profile;
}

/**
 * Once for each Species and active Member of that Family, by name within each Species. Nobody who is
 * retired (AD-20).
 */
export async function listFamilyDiscoveries(
  store: Store,
  familyId: string,
): Promise<readonly FamilyDiscovery[]> {
  const rows = await store.query<{
    species_id: string;
    id: string;
    display_name: string;
    avatar_id: Profile['avatarId'];
  }>(
    `SELECT DISTINCT carogotchis.species_id, members.display_name_key, members.id,
       members.display_name, members.avatar_id
     FROM members
     JOIN carogotchis ON carogotchis.member_id = members.id
     WHERE members.family_id = ? AND members.status = 'active'
       AND carogotchis.hatched_at IS NOT NULL
     ORDER BY carogotchis.species_id, members.display_name_key, members.id`,
    [familyId],
  );
  return rows.map((row) => ({
    speciesId: row.species_id,
    member: { id: row.id, displayName: row.display_name, avatarId: row.avatar_id },
  }));
}

/** Whether another one of that Species, and not `exceptId`, has hatched for the Member. */
export async function hasDiscovered(
  store: Store,
  memberId: string,
  speciesId: string,
  exceptId: string,
): Promise<boolean> {
  const [row] = await store.query<{ hatched: number }>(
    `SELECT COUNT(*) AS hatched FROM carogotchis
     WHERE member_id = ? AND species_id = ? AND hatched_at IS NOT NULL AND id <> ?`,
    [memberId, speciesId, exceptId],
  );
  return row !== undefined && row.hatched > 0;
}

function readingOf(carogotchi: Carogotchi, now: number): CarogotchiReading {
  const advanced = advanceTo(carogotchi, now);
  return {
    carogotchi: viewOf(carogotchi, advanced),
    pendingTransitions: advanced.transitions,
  };
}
