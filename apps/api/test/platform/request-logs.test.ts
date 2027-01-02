import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../support/app';
import { captureConsole } from '../support/console';
import { ApiError, LOG_KEYS, PUBLIC_ACTION } from '../support/seams';

/** The captured console, with the lines that are request records picked out. */
function captureRequestLogs() {
  const { lines, text } = captureConsole();
  const records = () =>
    lines.flatMap(([first]) => {
      try {
        const value = typeof first === 'string' ? JSON.parse(first) : first;
        return value && typeof value === 'object' && LOG_KEYS.requestId in value
          ? [value as Record<string, unknown>]
          : [];
      } catch {
        return [];
      }
    });
  return { lines, text, records };
}

afterEach(() => {
  vi.restoreAllMocks();
});

async function failingRequest() {
  const app = buildApp({
    routes: [
      {
        method: 'POST',
        path: '/api/test/members/:id',
        action: PUBLIC_ACTION,
        handler: () => {
          throw new ApiError('validation_failed');
        },
      },
    ],
  });
  const logs = captureRequestLogs();
  const response = await app.request('/api/test/members/member-77?name=Leo-Inventado', {
    method: 'POST',
    headers: {
      origin: 'http://localhost:5173',
      'content-type': 'application/json',
      cookie: '__Host-session=cookie-token-abc',
      'cf-connecting-ip': '203.0.113.9',
      'user-agent': 'AgenteDeLeo',
    },
    body: JSON.stringify({ displayName: 'Leo-Inventado', pin: '4821' }),
  });
  const body = (await response.json()) as { error: { requestId: string } };
  return { logs, response, requestId: body.error.requestId };
}

describe('request logs', () => {
  it('E01-REQ-38: records request id, route, status, duration and error code, once', async () => {
    const { logs, response, requestId } = await failingRequest();

    expect(response.status).toBe(422);
    const records = logs.records();
    expect(records, `log output: ${logs.text()}`).toHaveLength(1);
    const [record] = records;
    expect(record?.[LOG_KEYS.requestId]).toBe(requestId);
    expect(record?.[LOG_KEYS.status]).toBe(422);
    expect(record?.[LOG_KEYS.errorCode]).toBe('validation_failed');
    expect(record?.[LOG_KEYS.duration]).toBeTypeOf('number');
    expect(record?.[LOG_KEYS.route]).toContain('/api/test/members');
  });

  it('E01-REQ-38: records nothing but those five fields and no personal data', async () => {
    const { logs, requestId } = await failingRequest();

    // All that is written, compared whole: a random id can have any four figures, those of the PIN too.
    expect(logs.lines).toEqual([
      [
        {
          [LOG_KEYS.requestId]: requestId,
          [LOG_KEYS.route]: '/api/test/members/:id',
          [LOG_KEYS.status]: 422,
          [LOG_KEYS.duration]: expect.any(Number),
          [LOG_KEYS.errorCode]: 'validation_failed',
        },
      ],
    ]);
  });

  it('E01-REQ-38, E01-REQ-152: the details of a refusal reach the answer and not the log', async () => {
    const details = { attemptsLeft: 2, note: 'Leo-Inventado' };
    const app = buildApp({
      routes: [
        {
          method: 'GET',
          path: '/api/test/details',
          action: PUBLIC_ACTION,
          handler: () => {
            throw new ApiError('pin_incorrect', details);
          },
        },
      ],
    });
    const { lines } = captureConsole();

    const response = await app.request('/api/test/details');

    const { error } = (await response.json()) as { error: Record<string, unknown> };
    expect(error).toEqual({ code: 'pin_incorrect', requestId: expect.any(String), details });
    // One call with one argument, and exactly these fields: an extra one fails whatever it holds.
    expect(lines).toEqual([
      [
        {
          [LOG_KEYS.requestId]: error.requestId,
          [LOG_KEYS.route]: '/api/test/details',
          [LOG_KEYS.status]: 401,
          [LOG_KEYS.duration]: expect.any(Number),
          [LOG_KEYS.errorCode]: 'pin_incorrect',
        },
      ],
    ]);
  });

  it('E01-REQ-38: an unexpected failure does not log its message', async () => {
    const app = buildApp({
      routes: [
        {
          method: 'GET',
          path: '/api/test/crash',
          action: PUBLIC_ACTION,
          handler: () => {
            throw new Error('PIN 4821 of Leo-Inventado');
          },
        },
      ],
    });
    const logs = captureRequestLogs();

    const response = await app.request('/api/test/crash');

    const { error } = (await response.json()) as { error: Record<string, unknown> };
    expect(logs.lines).toEqual([
      [
        {
          [LOG_KEYS.requestId]: error.requestId,
          [LOG_KEYS.route]: '/api/test/crash',
          [LOG_KEYS.status]: 500,
          [LOG_KEYS.duration]: expect.any(Number),
          [LOG_KEYS.errorCode]: 'internal',
        },
      ],
    ]);
  });
});
