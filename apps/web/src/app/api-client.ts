import { type ErrorCode, errorEnvelopeSchema } from '@caromagotchi/contracts/errors';

export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    readonly code: ErrorCode,
    readonly details?: Record<string, unknown>,
  ) {
    super(code);
  }
}

type ApiPath = `/api/${string}`;

export function apiGet(path: ApiPath): Promise<unknown> {
  return send(path);
}

/** The only way the web sends a `POST`. */
export function apiPost(path: ApiPath, body: unknown, signal?: AbortSignal): Promise<unknown> {
  return send(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
}

async function send(path: ApiPath, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, init);
  if (response.ok) return response.json();

  // A response from the edge may carry no JSON at all.
  const envelope = errorEnvelopeSchema.safeParse(await response.json().catch(() => null));
  if (!envelope.success) throw new ApiError('internal');
  throw new ApiError(envelope.data.error.code, envelope.data.error.details);
}

export const isApiError = (error: unknown, ...codes: ErrorCode[]): boolean =>
  error instanceof ApiError && codes.includes(error.code);
