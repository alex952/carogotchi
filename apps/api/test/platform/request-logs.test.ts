import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../support/app';
import { ApiError, LOG_KEYS, PUBLIC_ACTION } from '../support/seams';

const methods = ['log', 'info', 'warn', 'error', 'debug'] as const;

function captureConsole() {
  const lines: unknown[][] = [];
  for (const method of methods) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      lines.push(args);
    });
  }
  const text = () =>
    lines
      .flat()
      .map((a) =>
        typeof a === 'string' ? a : a instanceof Error ? String(a.stack) : JSON.stringify(a),
      )
      .join('\n');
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

const personal = [
  'Leo-Navarro',
  '4821',
  'cookie-token-abc',
  '203.0.113.9',
  'AgenteDeLeo',
  'member-77',
];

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
  const logs = captureConsole();
  const response = await app.request('/api/test/members/member-77?name=Leo-Navarro', {
    method: 'POST',
    headers: {
      origin: 'http://localhost:5173',
      'content-type': 'application/json',
      cookie: '__Host-session=cookie-token-abc',
      'cf-connecting-ip': '203.0.113.9',
      'user-agent': 'AgenteDeLeo',
    },
    body: JSON.stringify({ displayName: 'Leo-Navarro', pin: '4821' }),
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
    const { logs } = await failingRequest();

    const allowed: string[] = Object.values(LOG_KEYS);
    for (const record of logs.records()) {
      expect(Object.keys(record).filter((k) => !allowed.includes(k))).toEqual([]);
    }
    const text = logs.text();
    expect(text).not.toBe('');
    for (const value of personal) expect(text).not.toContain(value);
  });

  it('E01-REQ-38, E01-REQ-152: the details of a refusal reach the answer and not the log', async () => {
    const details = { attemptsLeft: 2, note: 'Leo-Navarro' };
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
            throw new Error('PIN 4821 of Leo-Navarro');
          },
        },
      ],
    });
    const logs = captureConsole();

    await app.request('/api/test/crash');

    expect(logs.records()).toHaveLength(1);
    expect(logs.text()).not.toContain('Leo-Navarro');
    expect(logs.text()).not.toContain('4821');
  });
});
