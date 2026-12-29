import type { PendingEgg } from '@caromagotchi/contracts/collection';
import type { ItemGrantReason } from '@caromagotchi/contracts/items';
import { marksFor } from '../../store/read-whole';
import type { Statement, Store } from '../../store/store';
import { clanDay } from '../activity/clan-day';

/** Unique in the table: two adoptions at once cannot both be saved (AD-7). */
const adoptionKey = (memberId: string) => `adoption:${memberId}`;

export async function hasAdopted(store: Store, memberId: string): Promise<boolean> {
  const found = await store.query('SELECT id FROM grants WHERE grant_key = ?', [
    adoptionKey(memberId),
  ]);
  return found.length > 0;
}

/** Goes after the statement that inserts the Carogotchi, which it refers to. */
export function grantAdoption(
  memberId: string,
  { id, speciesId }: { readonly id: string; readonly speciesId: string },
  now: number,
): Statement {
  return {
    sql: `INSERT INTO grants (id, grant_key, member_id, kind, content_id, reason, status,
            carogotchi_id, clan_day, created_at, delivered_at, version)
          VALUES (?, ?, ?, 'egg', ?, 'adoption', 'delivered', ?, ?, ?, ?, 1)`,
    params: [
      crypto.randomUUID(),
      adoptionKey(memberId),
      memberId,
      speciesId,
      id,
      clanDay(now),
      now,
      now,
    ],
  };
}

/** Of the answer with the eggs that wait. */
const MAX_PENDING_EGGS = 50;

/** The eggs of the Member that wait, from the oldest to the newest. */
export async function listPendingEggs(store: Store, memberId: string): Promise<PendingEgg[]> {
  const rows = await store.query<{ id: string; content_id: string; reason: string }>(
    `SELECT id, content_id, reason FROM grants
     WHERE member_id = ? AND kind = 'egg' AND status = 'pending'
     ORDER BY created_at, id LIMIT ?`,
    [memberId, MAX_PENDING_EGGS],
  );
  return rows.map(({ id, content_id: speciesId, reason }) => ({ grantId: id, speciesId, reason }));
}

/**
 * What the `{id}` of a route about an egg points to, for the policy to judge: its grant, also once it
 * has been brought home. Empty for anything else, and when its Member is retired.
 */
export async function loadEggGrant(store: Store, id: string) {
  const [found] = await store.query<{ id: string; member_id: string; version: number }>(
    `SELECT grants.id, grants.member_id, grants.version
     FROM grants JOIN members ON members.id = grants.member_id
     WHERE grants.id = ? AND grants.kind = 'egg' AND members.status = 'active'`,
    [id],
  );
  return found ? { grantId: found.id, memberId: found.member_id, version: found.version } : {};
}

/** Which of those keys have been granted already. */
export async function grantedKeys(
  store: Store,
  keys: readonly string[],
): Promise<ReadonlySet<string>> {
  if (keys.length === 0) return new Set();
  const found = await store.query<{ grant_key: string }>(
    `SELECT grant_key FROM grants WHERE grant_key IN (${marksFor(keys)})`,
    keys,
  );
  return new Set(found.map(({ grant_key: key }) => key));
}

/** The key of a grant of an item: that of a day for the Member, that of a milestone for the pet. */
export function itemGrantKey(
  reason: ItemGrantReason,
  of: { readonly memberId: string; readonly carogotchiId: string; readonly clanDay: string },
): string {
  switch (reason) {
    case 'care_day':
      return `care-day:${of.memberId}:${of.clanDay}`;
    case 'play_day':
      return `play-day:${of.memberId}:${of.clanDay}`;
    case 'hatch':
      return `hatch-item:${of.carogotchiId}`;
    case 'evolve':
      return `evolve-item:${of.carogotchiId}`;
  }
}

/** An item delivered at once: its stack and its fact go in the same batch (AD-60). */
export function grantItem({
  key,
  memberId,
  carogotchiId,
  itemId,
  reason,
  now,
}: {
  readonly key: string;
  readonly memberId: string;
  readonly carogotchiId: string;
  readonly itemId: string;
  readonly reason: ItemGrantReason;
  readonly now: number;
}): Statement {
  return {
    sql: `INSERT INTO grants (id, grant_key, member_id, kind, content_id, reason, status,
            carogotchi_id, clan_day, created_at, delivered_at, version)
          VALUES (?, ?, ?, 'item', ?, ?, 'delivered', ?, ?, ?, ?, 1)`,
    params: [
      crypto.randomUUID(),
      key,
      memberId,
      itemId,
      reason,
      carogotchiId,
      clanDay(now),
      now,
      now,
    ],
  };
}
