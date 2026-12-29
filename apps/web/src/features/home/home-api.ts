import {
  type AdoptRequest,
  type CareRequest,
  type CareResponse,
  type CarogotchiResponse,
  careResponseSchema,
  carogotchiResponseSchema,
  type EvolveRequest,
  type GrantingCarogotchiResponse,
  grantingCarogotchiResponseSchema,
  type HatchRequest,
  type MemberCarogotchis,
  type MyCarogotchis,
  memberCarogotchisSchema,
  myCarogotchisSchema,
  type RenameCarogotchiRequest,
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

// Neither a care nor a growth is cancelled when nobody waits for it: it can still give an item.

export const takeCare = async (id: string, request: CareRequest): Promise<CareResponse> =>
  careResponseSchema.parse(await apiPost(`/api/carogotchis/${id}/care`, request));

export const hatch = async (
  id: string,
  request: HatchRequest,
  signal: AbortSignal,
): Promise<GrantingCarogotchiResponse> =>
  grantingCarogotchiResponseSchema.parse(
    await apiPost(`/api/carogotchis/${id}/hatch`, request, signal),
  );

export const evolve = async (
  id: string,
  request: EvolveRequest,
): Promise<GrantingCarogotchiResponse> =>
  grantingCarogotchiResponseSchema.parse(await apiPost(`/api/carogotchis/${id}/evolve`, request));

/** One's own, or that of another for an administrator, which can answer `pin_required`. */
export const renameCarogotchi = async (
  id: string,
  request: RenameCarogotchiRequest,
  signal: AbortSignal,
): Promise<CarogotchiResponse> =>
  carogotchiResponseSchema.parse(await apiPost(`/api/carogotchis/${id}/rename`, request, signal));

export const listCarogotchisOf = async (memberId: string): Promise<MemberCarogotchis> =>
  memberCarogotchisSchema.parse(await apiGet(`/api/members/${memberId}/carogotchis`));
