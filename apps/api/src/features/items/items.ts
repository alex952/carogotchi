/** The items of each Member. The only module that writes `item_stacks` (AD-62). */

import { drops, items } from '@caromagotchi/content/data';
import type {
  Granted,
  ItemGrantReason,
  ItemStack,
  ItemsResponse,
} from '@caromagotchi/contracts/items';
import { type DropEntry, dropEntries } from '@caromagotchi/rules/drops';
import { nextSeed, pick } from '@caromagotchi/rules/pick';
import type { Guard, NewFact, Statement, Store } from '../../store/store';
import { clanDay } from '../activity/clan-day';
import { newFact } from '../activity/facts';
import { grantedKeys, grantItem, itemGrantKey } from '../grants/grants';

/** One more of that item, whether or not the Member has any. For the batch that records its grant. */
export function grantStatements(memberId: string, itemId: string): Statement[] {
  return [
    {
      sql: `INSERT INTO item_stacks (member_id, item_id, quantity, version) VALUES (?, ?, 1, 1)
            ON CONFLICT (member_id, item_id) DO UPDATE
            SET quantity = item_stacks.quantity + 1, version = item_stacks.version + 1`,
      params: [memberId, itemId],
    },
  ];
}

/**
 * One less of that item. The two go in the same batch, that of whatever the item is spent on. A
 * stack that runs out stays with 0.
 */
export function spend(
  memberId: string,
  itemId: string,
): { readonly guard: Guard; readonly statement: Statement } {
  return {
    guard: { name: 'itemQuantityAtLeast', memberId, itemId, min: 1 },
    statement: {
      sql: `UPDATE item_stacks SET quantity = quantity - 1, version = version + 1
            WHERE member_id = ? AND item_id = ?`,
      params: [memberId, itemId],
    },
  };
}

/** How many of that item the Member has: 0 without a stack. */
export async function quantityOf(store: Store, memberId: string, itemId: string): Promise<number> {
  const [stack] = await store.query<{ quantity: number }>(
    'SELECT quantity FROM item_stacks WHERE member_id = ? AND item_id = ?',
    [memberId, itemId],
  );
  return stack?.quantity ?? 0;
}

const TABLES: Readonly<Record<ItemGrantReason, readonly DropEntry[]>> = {
  care_day: drops.careDay,
  play_day: drops.playDay,
  hatch: drops.hatch,
  evolve: drops.evolve,
};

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
export async function dueItemGrants(store: Store, input: ItemGrantInput): Promise<ItemGrants> {
  const { memberId, familyId, carogotchiId, reasons, now, occurredAt } = input;
  const of = { memberId, carogotchiId, clanDay: clanDay(now) };
  const candidates = reasons.map((reason) => ({ reason, key: itemGrantKey(reason, of) }));
  const already = await grantedKeys(
    store,
    candidates.map(({ key }) => key),
  );

  const statements: Statement[] = [];
  const facts: NewFact[] = [];
  const granted: Granted[] = [];
  let { seed } = input;
  const member = { memberId, familyId };
  for (const { reason, key } of candidates) {
    // Without a draw the seed stays as it is.
    if (already.has(key)) continue;
    const itemId = pick(dropEntries(TABLES[reason]), seed);
    seed = nextSeed(seed);
    statements.push(
      grantItem({ key, memberId, carogotchiId, itemId, reason, now }),
      ...grantStatements(memberId, itemId),
    );
    facts.push(
      newFact({
        type: 'item.granted',
        payload: { itemId, reason },
        actor: member,
        owner: member,
        carogotchiId,
        occurredAt,
        recordedAt: now,
      }),
    );
    granted.push({ kind: 'item', itemId });
  }
  return { statements, facts, granted, seed };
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
