import { type ItemsResponse, itemsResponseSchema } from '@caromagotchi/contracts/items';
import { apiGet, apiRefresh } from '../../app/api-client';

export const listMyItems = async (): Promise<ItemsResponse> =>
  itemsResponseSchema.parse(await apiGet('/api/items'));

/** For the refresh that nobody asked for: it does not keep the session alive. */
export const refreshMyItems = async (): Promise<ItemsResponse> =>
  itemsResponseSchema.parse(await apiRefresh('/api/items'));
