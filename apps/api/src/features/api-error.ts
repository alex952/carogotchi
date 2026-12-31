import type { ErrorCode, ValidationFailedDetails } from '@caromagotchi/contracts/errors';

/** A refusal that the caller must receive. Any other error is answered as `internal`. */
export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    readonly code: ErrorCode,
    readonly details?: Record<string, unknown>,
  ) {
    super(code);
  }
}

/** What was asked for has something in those fields that is not valid, or that is not there. */
export const invalidInput = (...fields: string[]) =>
  new ApiError('validation_failed', { fields } satisfies ValidationFailedDetails);
