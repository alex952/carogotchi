/** Items of the invented Members, seeded straight into D1 (story 4.1). */
import type { Browser } from './browser';
import { newCommandId } from './carogotchis';
import { testEnv } from './env';
import { rows } from './inspect';

export const listItems = (browser: Browser, headers: Record<string, string> = {}) =>
  browser.get('/api/items', headers);

/** A care that spends an item (story 4.2). */
export const takeCareWith = (
  browser: Browser,
  id: string,
  action: string,
  itemId: unknown,
  commandId = newCommandId(),
) => browser.post(`/api/carogotchis/${id}/care`, { commandId, action, itemId });

/** As if the Member had never won anything: takes away what `seedCarogotchi` leaves as won. */
export async function forgetItemGrants(memberId: string): Promise<void> {
  await testEnv.DB.prepare("DELETE FROM grants WHERE member_id = ? AND kind = 'item'")
    .bind(memberId)
    .run();
}

/** A stack that the Member has, with 0 for one that was used up. */
export async function seedStack(memberId: string, itemId: string, quantity: number): Promise<void> {
  await testEnv.DB.prepare(
    'INSERT INTO item_stacks (member_id, item_id, quantity, version) VALUES (?, ?, ?, 1)',
  )
    .bind(memberId, itemId, quantity)
    .run();
}

export const stacksOf = async (memberId: string) =>
  (await rows('item_stacks')).filter((row) => row.member_id === memberId);

export const itemGrantsOf = async (memberId: string) =>
  (await rows('grants')).filter((row) => row.member_id === memberId && row.kind === 'item');
