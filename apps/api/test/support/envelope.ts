import { expect } from 'vitest';

export interface ErrorEnvelope {
  error: { code: string; requestId: string; details?: unknown };
}

/** Asserts the exact E01-REQ-143 envelope and returns it. */
export async function expectEnvelope(
  response: Response,
  status: number,
  code: string,
): Promise<ErrorEnvelope> {
  const text = await response.text();
  expect(response.status, `status for ${code}, body: ${text}`).toBe(status);
  expect(response.headers.get('content-type') ?? '').toContain('application/json');
  const body = JSON.parse(text) as ErrorEnvelope;
  expect(Object.keys(body)).toEqual(['error']);
  expect(
    Object.keys(body.error).filter((k) => !['code', 'requestId', 'details'].includes(k)),
    'unexpected fields in the error envelope',
  ).toEqual([]);
  expect(body.error.code).toBe(code);
  expect(typeof body.error.requestId).toBe('string');
  expect(body.error.requestId.length).toBeGreaterThan(0);
  return body;
}
