import { type ClanView, clanViewSchema } from '@caromagotchi/contracts/clan-view';
import { apiGet, apiRefresh } from '../../app/api-client';

export const readClan = async (): Promise<ClanView> =>
  clanViewSchema.parse(await apiGet('/api/clan'));

/** For the refresh that nobody asked for: it does not keep the session alive. */
export const refreshClan = async (): Promise<ClanView> =>
  clanViewSchema.parse(await apiRefresh('/api/clan'));
