import {
  type MarkSeenRequest,
  markSeenResponseSchema,
  type WhileAwayResponse,
  whileAwayResponseSchema,
} from '@caromagotchi/contracts/wall';
import { apiGet, apiPost, apiRefresh } from '../../app/api-client';

const PATH = '/api/while-away';

export const readWhileAway = async (): Promise<WhileAwayResponse> =>
  whileAwayResponseSchema.parse(await apiGet(PATH));

/** For a read that nobody asked for: it does not keep the session alive. */
export const refreshWhileAway = async (): Promise<WhileAwayResponse> =>
  whileAwayResponseSchema.parse(await apiRefresh(PATH));

/** The mark only goes up: sending it again changes nothing. */
export const markSeen = async (request: MarkSeenRequest, signal: AbortSignal): Promise<void> => {
  markSeenResponseSchema.parse(await apiPost(`${PATH}/seen`, request, signal));
};
