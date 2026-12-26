import { z } from 'zod';

export const errorStatus = {
  unauthenticated: 401,
  forbidden: 403,
  pin_required: 403,
  not_found: 404,
  validation_failed: 422,
  conflict: 409,
  daily_limit_reached: 409,
  state_changed: 409,
  pin_locked: 423,
  rate_limited: 429,
  internal: 500,
  pin_incorrect: 401,
  pin_too_weak: 422,
  family_full: 409,
  name_taken: 409,
  family_code_invalid: 401,
} as const;

export type ErrorCode = keyof typeof errorStatus;

export const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.enum(Object.keys(errorStatus) as [ErrorCode, ...ErrorCode[]]),
    requestId: z.string(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});

export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>;

/** `details` of `validation_failed`: names of the fields that are not valid, never their values. */
export const validationFailedDetailsSchema = z.strictObject({ fields: z.array(z.string()) });

export type ValidationFailedDetails = z.infer<typeof validationFailedDetailsSchema>;
