import {
  type AdoptRequest,
  type CareRequest,
  type CareResponse,
  type CarogotchiResponse,
  type ComeHomeRequest,
  careResponseSchema,
  carogotchiResponseSchema,
  type EvolveRequest,
  type GrantingCarogotchiResponse,
  grantingCarogotchiResponseSchema,
  type HatchRequest,
  type HatchResponse,
  hatchResponseSchema,
  type MemberCarogotchis,
  type MyCarogotchis,
  memberCarogotchisSchema,
  myCarogotchisSchema,
  type RenameCarogotchiRequest,
  type RestRequest,
} from '@caromagotchi/contracts/carogotchi';
import type { ClaimEggRequest } from '@caromagotchi/contracts/collection';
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
): Promise<HatchResponse> =>
  hatchResponseSchema.parse(await apiPost(`/api/carogotchis/${id}/hatch`, request, signal));

export const evolve = async (
  id: string,
  request: EvolveRequest,
): Promise<GrantingCarogotchiResponse> =>
  grantingCarogotchiResponseSchema.parse(await apiPost(`/api/carogotchis/${id}/evolve`, request));

export const rest = async (
  id: string,
  request: RestRequest,
  signal: AbortSignal,
): Promise<CarogotchiResponse> =>
  carogotchiResponseSchema.parse(await apiPost(`/api/carogotchis/${id}/rest`, request, signal));

export const comeHome = async (
  id: string,
  request: ComeHomeRequest,
  signal: AbortSignal,
): Promise<CarogotchiResponse> =>
  carogotchiResponseSchema.parse(
    await apiPost(`/api/carogotchis/${id}/come-home`, request, signal),
  );

/** Brings home an egg that waits, by the id of its grant. The answer has the new egg. */
export const claimEgg = async (
  grantId: string,
  request: ClaimEggRequest,
  signal: AbortSignal,
): Promise<CarogotchiResponse> =>
  carogotchiResponseSchema.parse(await apiPost(`/api/eggs/${grantId}/claim`, request, signal));

/** One's own, or that of another for an administrator, which can answer `pin_required`. */
export const renameCarogotchi = async (
  id: string,
  request: RenameCarogotchiRequest,
  signal: AbortSignal,
): Promise<CarogotchiResponse> =>
  carogotchiResponseSchema.parse(await apiPost(`/api/carogotchis/${id}/rename`, request, signal));

export const listCarogotchisOf = async (memberId: string): Promise<MemberCarogotchis> =>
  memberCarogotchisSchema.parse(await apiGet(`/api/members/${memberId}/carogotchis`));
