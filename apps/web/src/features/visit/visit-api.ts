import { type CarogotchiPage, carogotchiPageSchema } from '@caromagotchi/contracts/clan-view';
import {
  type HelpRequest,
  type HelpResponse,
  helpResponseSchema,
} from '@caromagotchi/contracts/interactions';
import { apiGet, apiPost, apiRefresh } from '../../app/api-client';

export const readPage = async (id: string): Promise<CarogotchiPage> =>
  carogotchiPageSchema.parse(await apiGet(`/api/carogotchis/${id}`));

/** For the refresh that nobody asked for: it does not keep the session alive. */
export const refreshPage = async (id: string): Promise<CarogotchiPage> =>
  carogotchiPageSchema.parse(await apiRefresh(`/api/carogotchis/${id}`));

/** Writes the visit down. Its answer says nothing, and nobody is told if it fails (UXQ-100). */
export const sendVisit = async (id: string): Promise<void> => {
  await apiPost(`/api/carogotchis/${id}/visit`, {});
};

/**
 * A retry sends the same request, `commandId` included, and never spends twice. Nobody cancels it: a
 * help that is on its way can be done although its answer is no longer waited for.
 */
export const sendHelp = async (id: string, request: HelpRequest): Promise<HelpResponse> =>
  helpResponseSchema.parse(await apiPost(`/api/carogotchis/${id}/help`, request));
