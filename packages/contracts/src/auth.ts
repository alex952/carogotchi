import { z } from 'zod';
import {
  avatarIdSchema,
  displayNameSchema,
  familyRefSchema,
  groupNameSchema,
  idSchema,
  pinSchema,
  roleSchema,
} from './clan';

/**
 * `POST /api/device-pass/redeem`. The code stays free text: one that cannot exist answers
 * `family_code_invalid`, like one that does not.
 */
export const redeemRequestSchema = z.strictObject({ code: z.string().min(1).max(64) });

export type RedeemRequest = z.infer<typeof redeemRequestSchema>;

export const profileSchema = z.strictObject({
  id: idSchema,
  displayName: displayNameSchema,
  avatarId: avatarIdSchema,
});

export type Profile = z.infer<typeof profileSchema>;

/** `GET /api/profiles` */
export const profilesResponseSchema = z.strictObject({ profiles: z.array(profileSchema) });

export type ProfilesResponse = z.infer<typeof profilesResponseSchema>;

/** `POST /api/session/login`, answered with `meSchema`. */
export const loginRequestSchema = z.strictObject({ memberId: idSchema, pin: pinSchema });

export type LoginRequest = z.infer<typeof loginRequestSchema>;

/** `POST /api/profiles`, answered with `meSchema`. */
export const createProfileRequestSchema = z.strictObject({
  displayName: displayNameSchema,
  avatarId: avatarIdSchema,
  pin: pinSchema,
});

export type CreateProfileRequest = z.infer<typeof createProfileRequestSchema>;

/** `GET /api/me` */
export const meSchema = z.strictObject({
  id: idSchema,
  displayName: displayNameSchema,
  avatarId: avatarIdSchema,
  role: roleSchema,
  family: familyRefSchema,
  /** The stored name of the Clan: the web names it with this and nothing of its own (INV-10). */
  clanName: groupNameSchema,
  /** True while the PIN is a temporary one: the only thing to do is to choose another. */
  mustChoosePin: z.boolean(),
});

export type Me = z.infer<typeof meSchema>;

/** `POST /api/me/pin/choose` */
export const choosePinRequestSchema = z.strictObject({ newPin: pinSchema });

export type ChoosePinRequest = z.infer<typeof choosePinRequestSchema>;

/** `POST /api/me/pin/verify` */
export const verifyPinRequestSchema = z.strictObject({ pin: pinSchema });

export type VerifyPinRequest = z.infer<typeof verifyPinRequestSchema>;

/** `POST /api/me/pin/change` */
export const changePinRequestSchema = z.strictObject({ currentPin: pinSchema, newPin: pinSchema });

export type ChangePinRequest = z.infer<typeof changePinRequestSchema>;

/** `POST /api/me/profile`, answered with `meSchema`. At least one of the two. */
export const updateProfileRequestSchema = z
  .strictObject({ displayName: displayNameSchema.optional(), avatarId: avatarIdSchema.optional() })
  .refine(({ displayName, avatarId }) => displayName !== undefined || avatarId !== undefined);

export type UpdateProfileRequest = z.infer<typeof updateProfileRequestSchema>;

/** `details` of `unauthenticated`: only for a session that exists and is past one of its limits. */
export const unauthenticatedDetailsSchema = z.strictObject({ reason: z.literal('expired') });

export type UnauthenticatedDetails = z.infer<typeof unauthenticatedDetailsSchema>;

/** `details` of `pin_incorrect`: only at login, one or two attempts before the first wait. */
export const pinIncorrectDetailsSchema = z.strictObject({ attemptsLeft: z.literal([1, 2]) });

export type PinIncorrectDetails = z.infer<typeof pinIncorrectDetailsSchema>;

/** `details` of `pin_locked`. */
export const pinLockedDetailsSchema = z.discriminatedUnion('reason', [
  z.strictObject({ reason: z.literal('wait'), retryAfterSeconds: z.int().min(1) }),
  z.strictObject({ reason: z.literal('reset'), resetBy: z.enum(['family', 'clan']) }),
]);

export type PinLockedDetails = z.infer<typeof pinLockedDetailsSchema>;

/** `details` of `rate_limited`. */
export const rateLimitedDetailsSchema = z.strictObject({ retryAfterSeconds: z.literal(60) });

export type RateLimitedDetails = z.infer<typeof rateLimitedDetailsSchema>;
