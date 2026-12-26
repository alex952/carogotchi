import {
  choosePinRequestSchema,
  loginRequestSchema,
  redeemRequestSchema,
} from '@caromagotchi/contracts/auth';
import {
  bootstrapRequestSchema,
  emptySchema,
  resetClanAdminRequestSchema,
} from '@caromagotchi/contracts/clan';
import { ApiError } from './errors';
import type { Route } from './pipeline';

/** Contract step of story 1.5: a registered route answers `internal` until it has its logic. */
const notImplemented = (): never => {
  throw new ApiError('internal');
};

export const clanRoutes: readonly Route[] = [
  {
    method: 'POST',
    path: '/api/operator/bootstrap',
    action: 'operator.bootstrap',
    schema: bootstrapRequestSchema,
    handler: notImplemented,
  },
  {
    method: 'POST',
    path: '/api/operator/reset-clan-admin',
    action: 'operator.resetClanAdmin',
    schema: resetClanAdminRequestSchema,
    handler: notImplemented,
  },
  {
    method: 'POST',
    path: '/api/device-pass/redeem',
    action: 'devicePass.redeem',
    schema: redeemRequestSchema,
    rateLimited: true,
    handler: notImplemented,
  },
  {
    method: 'GET',
    path: '/api/profiles',
    action: 'profiles.list',
    handler: notImplemented,
  },
  {
    method: 'POST',
    path: '/api/session/login',
    action: 'session.login',
    schema: loginRequestSchema,
    rateLimited: true,
    handler: notImplemented,
  },
  {
    method: 'POST',
    path: '/api/session/logout',
    action: 'session.logout',
    schema: emptySchema,
    handler: notImplemented,
  },
  {
    method: 'GET',
    path: '/api/me',
    action: 'me.read',
    handler: notImplemented,
  },
  {
    method: 'POST',
    path: '/api/me/pin/choose',
    action: 'me.choosePin',
    schema: choosePinRequestSchema,
    handler: notImplemented,
  },
];
