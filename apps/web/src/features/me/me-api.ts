import {
  type ChangePinRequest,
  type Me,
  meSchema,
  type UpdateProfileRequest,
  type VerifyPinRequest,
} from '@caromagotchi/contracts/auth';
import { apiPost } from '../../app/api-client';
import { changeSession, confirmSession } from '../entry/browser-session';

export const updateProfile = (request: UpdateProfileRequest): Promise<Me> =>
  confirmSession(async () => meSchema.parse(await apiPost('/api/me/profile', request)));

/** The fifth wrong PIN in a row closes the session, and so does it in `changePin`. */
export const verifyPin = (request: VerifyPinRequest, signal: AbortSignal) =>
  changeSession(() => apiPost('/api/me/pin/verify', request, signal));

export const changePin = (request: ChangePinRequest, signal: AbortSignal) =>
  changeSession(() => apiPost('/api/me/pin/change', request, signal));
