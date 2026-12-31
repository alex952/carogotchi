import { type ErrorCode, type ErrorEnvelope, errorStatus } from '@caromagotchi/contracts/errors';

export { ApiError, invalidInput } from '../features/api-error';

export function errorResponse(
  code: ErrorCode,
  requestId: string,
  details?: Record<string, unknown>,
): Response {
  const body: ErrorEnvelope = { error: { code, requestId, details } };
  return Response.json(body, { status: errorStatus[code] });
}
