/**
 * THE ONLY FILE that names implementation modules and exports. The story and the
 * architecture fix some paths (contract index) but not every public name. If the
 * implementation differs, adjust this file; never adjust the assertions.
 *
 * Types are the real ones, so a mismatch fails the type check. A test that needs
 * invalid input casts it where it uses it and says why.
 */
import type { Role } from '@caromagotchi/contracts/clan';
import { builtInRoutes } from '../../src/http/app';
import { type Action, type Actor, authorise, callerOf, type Resource } from '../../src/http/policy';
import { createD1Store } from '../../src/platform/cloudflare/d1-store';
import type { Guard, StatusTable, UsageType, VersionedTable } from '../../src/store/store';

export { isWeakPin } from '@caromagotchi/contracts/pin';
export { transitionId } from '@caromagotchi/rules/care';
export { clanDay, startOfClanDay } from '../../src/features/activity/clan-day';
export { type FactInput, newFact } from '../../src/features/activity/facts';
export {
  type CarogotchiForMetrics,
  type CarogotchiReading,
  type ClanCarogotchi,
  listCarogotchisForMetrics,
  listCarogotchisOf,
  listClanCarogotchis,
  readCarogotchi,
} from '../../src/features/care/queries';
export { loadVisibleCarogotchi } from '../../src/features/care/resources';
export {
  createPepperedCrypto,
  hashToken,
  newPinSalt,
  newToken,
} from '../../src/features/clan/crypto';
export { listRoster, readRosterMember } from '../../src/features/clan/roster';
export { loadEggGrant } from '../../src/features/grants/grants';
export { dueItemGrants, grantStatements, quantityOf, spend } from '../../src/features/items/items';
export { okr3CrossFamily, okr4FamilyPairs } from '../../src/features/metrics/queries';
export { needHelp } from '../../src/features/social/clan';
export { consumeDaily, dailyUsage } from '../../src/features/usage/daily-usage';
export { type AppDependencies, createApp } from '../../src/http/app';
export { ApiError } from '../../src/http/errors';
export type { Route } from '../../src/http/pipeline';
export type { RateLimiter } from '../../src/http/platform-ports';
export { loadAppConfig } from '../../src/platform/cloudflare/app-config';
export { runWithRetry } from '../../src/store/commit-batch';
export {
  type ConfirmedFact,
  type NewFact,
  RetryableStoreError,
  type Statement,
  type Store,
} from '../../src/store/store';
export type { Action, Actor, Guard };
export { createD1Store };

/** Guard shape: a name plus data, never SQL. */
export const guards = {
  /** Any name, because some tests guard tables that exist only for them. */
  versionIs: (table: string, id: string, version: number): Guard => ({
    name: 'versionIs',
    table: table as VersionedTable,
    id,
    version,
  }),
  statusIs: (table: StatusTable, id: string, status: string): Guard => ({
    name: 'statusIs',
    table,
    id,
    status,
  }),
  credentialIs: (memberId: string, pinHmac: string): Guard => ({
    name: 'credentialIs',
    memberId,
    pinHmac,
  }),
  memberActive: (memberId: string, role?: Role): Guard => ({
    name: 'memberActive',
    memberId,
    role,
  }),
  activeMembersBelow: (familyId: string, max: number): Guard => ({
    name: 'activeMembersBelow',
    familyId,
    max,
  }),
  usageBelow: (
    memberId: string,
    clanDay: string,
    max: number,
    usageType: UsageType = 'command',
  ): Guard => ({
    name: 'usageBelow',
    memberId,
    usageType,
    clanDay,
    max,
  }),
  itemQuantityAtLeast: (memberId: string, itemId: string, min: number): Guard => ({
    name: 'itemQuantityAtLeast',
    memberId,
    itemId,
    min,
  }),
  carogotchisAtHomeBelow: (memberId: string, max: number): Guard => ({
    name: 'carogotchisAtHomeBelow',
    memberId,
    max,
  }),
  nonEggAtHomeAtLeast: (memberId: string, min: number): Guard => ({
    name: 'nonEggAtHomeAtLeast',
    memberId,
    min,
  }),
};

/** Every route that the app serves, as it registers them (E01-REQ-93). */
export const registeredRoutes = () =>
  builtInRoutes.map(({ method, path, action }) => ({
    method,
    path,
    action,
    caller: callerOf(action),
  }));

export function isAllowed(actor: Actor, action: string, resource: Resource): boolean {
  // Deliberate: the policy must also deny names that are not actions at all.
  return authorise(actor, action as Action, resource);
}

/** Action declared by `GET /api/health`: the only one these tests expect anonymous to hold. */
export const PUBLIC_ACTION = 'health.read' satisfies Action;

/** The only keys a request log record may carry (E01-REQ-38). */
export const LOG_KEYS = {
  requestId: 'requestId',
  route: 'route',
  status: 'status',
  duration: 'durationMs',
  errorCode: 'code',
} as const;
