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

/** The only way the web sends a `POST`. */
export async function apiPost(path: `/api/${string}`, body: unknown): Promise<unknown> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (response.ok) return response.json();

  // A response from the edge may carry no JSON at all.
  const envelope = errorEnvelopeSchema.safeParse(await response.json().catch(() => null));
  if (!envelope.success) throw new ApiError('internal');
  throw new ApiError(envelope.data.error.code, envelope.data.error.details);
}
