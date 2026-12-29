import { type ItemsResponse, itemsResponseSchema } from '@caromagotchi/contracts/items';
import { apiGet, apiRefresh } from '../../app/api-client';

export const listMyItems = async (): Promise<ItemsResponse> =>
  itemsResponseSchema.parse(await apiGet('/api/items'));

/** For the refresh that nobody asked for: it does not keep the session alive. */
export const refreshMyItems = async (): Promise<ItemsResponse> =>
  itemsResponseSchema.parse(await apiRefresh('/api/items'));

/**
 * Reads the list of that Member again for whoever keeps it, who may be on another screen by then. A
 * read that fails, or that is of another Member, changes nothing and says nothing.
 */
export async function rereadItems(
  memberId: string,
  keep: (answer: ItemsResponse) => void,
): Promise<void> {
  let answer: ItemsResponse;
  try {
    answer = await refreshMyItems();
  } catch {
    return;
  }
  if (answer.memberId === memberId) keep(answer);
}
