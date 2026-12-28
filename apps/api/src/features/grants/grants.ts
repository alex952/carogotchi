import type { ItemGrantReason } from '@caromagotchi/contracts/items';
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

/** Which of those keys have been granted already. */
export async function grantedKeys(
  _store: Store,
  _keys: readonly string[],
): Promise<ReadonlySet<string>> {
  throw new Error('not implemented');
}

/** The key of a grant of an item: that of a day for the Member, that of a milestone for the pet. */
export function itemGrantKey(
  _reason: ItemGrantReason,
  _of: { readonly memberId: string; readonly carogotchiId: string; readonly clanDay: string },
): string {
  throw new Error('not implemented');
}

/** An item delivered at once: its stack and its fact go in the same batch (AD-60). */
export function grantItem(_grant: {
  readonly key: string;
  readonly memberId: string;
  readonly carogotchiId: string;
  readonly itemId: string;
  readonly reason: ItemGrantReason;
  readonly now: number;
}): Statement {
  throw new Error('not implemented');
}
