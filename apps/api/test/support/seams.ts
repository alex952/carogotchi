/**
 * THE ONLY FILE that names implementation modules and exports. The story and the
 * architecture fix some paths (contract index) but not every public name. If the
 * implementation differs, adjust this file; never adjust the assertions.
 *
 * Types are the real ones, so a mismatch fails the type check. A test that needs
 * invalid input casts it where it uses it and says why.
 */
import { type Action, type Actor, authorise, type Resource } from '../../src/http/policy';
import type { Guard } from '../../src/store/store';

export { type AppDependencies, createApp } from '../../src/http/app';
export { ApiError } from '../../src/http/errors';
export type { Route } from '../../src/http/routes';
export { loadAppConfig } from '../../src/platform/cloudflare/app-config';
export { createD1Store } from '../../src/platform/cloudflare/d1-store';
export { runWithRetry } from '../../src/store/commit-batch';
export type { Statement, Store } from '../../src/store/store';
export type { Action, Actor, Guard };

/** Guard shape: a name plus data, never SQL. */
export const guards = {
  versionIs: (table: string, id: string, version: number): Guard => ({
    name: 'versionIs',
    table,
    id,
    version,
  }),
};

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
