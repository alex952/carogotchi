import type { ErrorCode } from '@caromagotchi/contracts/errors';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../support/app';
import { callWorker } from '../support/env';
import { expectEnvelope } from '../support/envelope';
import { ApiError, PUBLIC_ACTION, type Route } from '../support/seams';

// Transcribed from "Consistency conventions" in the architecture spine.
const CODES: ReadonlyArray<[ErrorCode, number]> = [
  ['unauthenticated', 401],
  ['forbidden', 403],
  ['pin_required', 403],
  ['not_found', 404],
  ['validation_failed', 422],
  ['conflict', 409],
  ['daily_limit_reached', 409],
  ['state_changed', 409],
  ['pin_locked', 423],
  ['rate_limited', 429],
  ['internal', 500],
  ['pin_incorrect', 401],
  ['pin_too_weak', 422],
  ['family_full', 409],
  ['name_taken', 409],
  ['family_code_invalid', 401],
];

const throwing = (path: Route['path'], error: () => Error): Route => ({
  method: 'GET',
  path,
  action: PUBLIC_ACTION,
  handler: () => {
    throw error();
  },
});

describe('error envelope', () => {
  it.each(CODES)('E01-REQ-143: %s is answered with status %i', async (code, status) => {
    const app = buildApp({ routes: [throwing('/api/test/error', () => new ApiError(code))] });

    await expectEnvelope(await app.request('/api/test/error'), status, code);
  });

  it('E01-REQ-143: keeps the details of an error', async () => {
    const details = { retryAfterSeconds: 60 };
    const app = buildApp({
      routes: [throwing('/api/test/error', () => new ApiError('rate_limited', details))],
    });

    const body = await expectEnvelope(await app.request('/api/test/error'), 429, 'rate_limited');

    expect(body.error.details).toEqual(details);
  });

  it('E01-REQ-143: gives each request its own requestId', async () => {
    const app = buildApp({ routes: [throwing('/api/test/error', () => new ApiError('conflict'))] });

    const first = await expectEnvelope(await app.request('/api/test/error'), 409, 'conflict');
    const second = await expectEnvelope(await app.request('/api/test/error'), 409, 'conflict');

    expect(first.error.requestId).not.toBe(second.error.requestId);
  });

  it('E01-REQ-143: an unexpected failure is `internal` and leaks nothing', async () => {
    const app = buildApp({
      routes: [throwing('/api/test/crash', () => new Error('secret-detail-4821'))],
    });

    const response = await app.request('/api/test/crash');
    const body = await expectEnvelope(response, 500, 'internal');

    expect(JSON.stringify(body)).not.toContain('secret-detail-4821');
  });

  it('E01-REQ-143, E01-REQ-01: an unknown /api route is a JSON `not_found`, not the web shell', async () => {
    await expectEnvelope(await callWorker('/api/does-not-exist'), 404, 'not_found');
  });
});
