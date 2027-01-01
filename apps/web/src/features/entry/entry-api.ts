import {
  type ChoosePinRequest,
  type CreateProfileRequest,
  type LoginRequest,
  type Me,
  meSchema,
  type Profile,
  profilesResponseSchema,
  type RedeemRequest,
} from '@caromagotchi/contracts/auth';
import { tolerant } from '@caromagotchi/contracts/tolerant';
import { apiGet, apiPost, apiRefresh } from '../../app/api-client';
import { changeSession, confirmSession } from './browser-session';

export const readMe = (): Promise<Me> =>
  confirmSession(async () => tolerant(meSchema).parse(await apiGet('/api/me')));

/** Fails with `unauthenticated` when the session is over, and does not renew one that is not. */
export const checkSession = async (): Promise<Me> =>
  tolerant(meSchema).parse(await apiRefresh('/api/me'));

export const listProfiles = async (): Promise<Profile[]> =>
  tolerant(profilesResponseSchema).parse(await apiGet('/api/profiles')).profiles;

export const redeemCode = (request: RedeemRequest) =>
  changeSession(() => apiPost('/api/device-pass/redeem', request));

/** «Otra familia». The browser keeps its pass, which no longer gives access to anything. */
export const releaseDevicePass = () => changeSession(() => apiPost('/api/device-pass/release', {}));

/** For what opens a session: the answer says whose it is. */
const openSession = (...request: Parameters<typeof apiPost>): Promise<Me> =>
  changeSession(() =>
    confirmSession(async () => tolerant(meSchema).parse(await apiPost(...request))),
  );

/** «Soy nuevo». */
export const createProfile = (request: CreateProfileRequest, signal: AbortSignal): Promise<Me> =>
  openSession('/api/profiles', request, signal);

export const login = (request: LoginRequest, signal: AbortSignal): Promise<Me> =>
  openSession('/api/session/login', request, signal);

export const logout = () => changeSession(() => apiPost('/api/session/logout', {}));

export const choosePin = (request: ChoosePinRequest, signal: AbortSignal) =>
  apiPost('/api/me/pin/choose', request, signal);
