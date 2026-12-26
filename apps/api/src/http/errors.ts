import { type ErrorCode, type ErrorEnvelope, errorStatus } from '@caromagotchi/contracts/errors';

export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    readonly code: ErrorCode,
    readonly details?: Record<string, unknown>,
  ) {
    super(code);
  }
}

export function errorResponse(
  code: ErrorCode,
  requestId: string,
  details?: Record<string, unknown>,
): Response {
  const body: ErrorEnvelope = { error: { code, requestId, details } };
  return Response.json(body, { status: errorStatus[code] });
}
