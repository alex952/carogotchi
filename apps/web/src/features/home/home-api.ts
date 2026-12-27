import {
  type AdoptRequest,
  type CareRequest,
  type CareResponse,
  type CarogotchiResponse,
  careResponseSchema,
  carogotchiResponseSchema,
  type HatchRequest,
  type MyCarogotchis,
  myCarogotchisSchema,
} from '@caromagotchi/contracts/carogotchi';
import { apiGet, apiPost, apiRefresh } from '../../app/api-client';

export const listMyCarogotchis = async (): Promise<MyCarogotchis> =>
  myCarogotchisSchema.parse(await apiGet('/api/carogotchis'));

/** For the refresh that nobody asked for: it does not keep the session alive. */
export const refreshMyCarogotchis = async (): Promise<MyCarogotchis> =>
  myCarogotchisSchema.parse(await apiRefresh('/api/carogotchis'));

// A retry sends the same request, `commandId` included: the server then answers what it saved.

export const adopt = async (
  request: AdoptRequest,
  signal: AbortSignal,
): Promise<CarogotchiResponse> =>
  carogotchiResponseSchema.parse(await apiPost('/api/carogotchis/adopt', request, signal));

export const takeCare = async (
  id: string,
  request: CareRequest,
  signal: AbortSignal,
): Promise<CareResponse> =>
  careResponseSchema.parse(await apiPost(`/api/carogotchis/${id}/care`, request, signal));

export const hatch = async (
  id: string,
  request: HatchRequest,
  signal: AbortSignal,
): Promise<CarogotchiResponse> =>
  carogotchiResponseSchema.parse(await apiPost(`/api/carogotchis/${id}/hatch`, request, signal));
