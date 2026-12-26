import {
  type ChoosePinRequest,
  type LoginRequest,
  type Me,
  meSchema,
  type Profile,
  profilesResponseSchema,
  type RedeemRequest,
} from '@caromagotchi/contracts/auth';
import { apiGet, apiPost } from '../../app/api-client';

export const readMe = async (): Promise<Me> => meSchema.parse(await apiGet('/api/me'));

export const listProfiles = async (): Promise<Profile[]> =>
  profilesResponseSchema.parse(await apiGet('/api/profiles')).profiles;

export const redeemCode = (request: RedeemRequest) => apiPost('/api/device-pass/redeem', request);

export const login = async (request: LoginRequest, signal: AbortSignal): Promise<Me> =>
  meSchema.parse(await apiPost('/api/session/login', request, signal));

export const logout = () => apiPost('/api/session/logout', {});

export const choosePin = (request: ChoosePinRequest) => apiPost('/api/me/pin/choose', request);
