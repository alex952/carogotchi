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
