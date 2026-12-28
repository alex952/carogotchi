/** The items of each Member. The only module that writes `item_stacks` (AD-62). */

import { items } from '@caromagotchi/content/data';
import type {
  Granted,
  ItemGrantReason,
  ItemStack,
  ItemsResponse,
} from '@caromagotchi/contracts/items';
import type { NewFact, Statement, Store } from '../../store/store';

/** One more of that item, whether or not the Member has any. For the batch that records its grant. */
export function grantStatements(_memberId: string, _itemId: string): Statement[] {
  throw new Error('not implemented');
}

export interface ItemGrantInput {
  /** The owner, who is also who acts. */
  readonly memberId: string;
  readonly familyId: string;
  readonly carogotchiId: string;
  /** What has just happened, in the order of the draws: `care_day`, `play_day` and the milestone. */
  readonly reasons: readonly ItemGrantReason[];
  readonly seed: number;
  /** That of the request: its Clan day is the one that counts. */
  readonly now: number;
  /** That of the facts of the command. */
  readonly occurredAt: number;
}

export interface ItemGrants {
  /** For each one, its row in `grants` and then its stack. */
  readonly statements: readonly Statement[];
  readonly facts: readonly NewFact[];
  readonly granted: readonly Granted[];
  /** For the next draw of the request, such as an egg. */
  readonly seed: number;
}

/**
 * What the Member wins now: leaves out what was already granted. If another command grants it before
 * the batch, the unique key refuses the batch and the attempt starts again (AD-60).
 */
export async function dueItemGrants(_store: Store, _input: ItemGrantInput): Promise<ItemGrants> {
  throw new Error('not implemented');
}

/** Those that are left of the items in use, in the order of the content. */
export async function listStacks(store: Store, memberId: string): Promise<ItemStack[]> {
  const rows = await store.query<{ item_id: string; quantity: number }>(
    'SELECT item_id, quantity FROM item_stacks WHERE member_id = ? AND quantity > 0 LIMIT 50',
    [memberId],
  );
  const inUse = items.filter(({ retired }) => !retired).map(({ id }) => id);
  return rows
    .filter(({ item_id: id }) => inUse.includes(id))
    .sort((one, other) => inUse.indexOf(one.item_id) - inUse.indexOf(other.item_id))
    .map(({ item_id: itemId, quantity }) => ({ itemId, quantity }));
}

export const listMyItems = async (
  { store, now }: { readonly store: Store; readonly now: number },
  memberId: string,
): Promise<ItemsResponse> => ({
  serverNow: now,
  memberId,
  items: await listStacks(store, memberId),
});
