import type { ErrorCode } from '@caromagotchi/contracts/errors';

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
