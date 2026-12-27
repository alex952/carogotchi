import { z } from 'zod';

export const idSchema = z.uuid();

/** The rule for every name that a person types (AD-28). The server stores what this returns. */
const nameSchema = (maxLength: number) =>
  z
    .string()
    .transform((name) => name.normalize('NFC').trim().replace(/ +/g, ' ').replaceAll('’', "'"))
    // The length counts code points: with the `u` flag a character outside the BMP counts as one.
    // Some letters are invisible, such as U+3164: a name could look empty or like another one.
    .pipe(
      z
        .string()
        .regex(
          new RegExp(
            `^(?:(?!\\p{Default_Ignorable_Code_Point})[\\p{L}\\p{N} '-]){1,${maxLength}}$`,
            'u',
          ),
        ),
    );

/** Names of Members and of Carogotchis. */
export const displayNameSchema = nameSchema(12);

/** Names of the Clan and of Families (E01-REQ-166). */
export const groupNameSchema = nameSchema(24);

export const avatarIdSchema = z.enum([
  'avatar-1',
  'avatar-2',
  'avatar-3',
  'avatar-4',
  'avatar-5',
  'avatar-6',
  'avatar-7',
  'avatar-8',
]);

export type AvatarId = z.infer<typeof avatarIdSchema>;

export const roleSchema = z.enum(['member', 'family_admin', 'clan_admin']);

export type Role = z.infer<typeof roleSchema>;

export const pinSchema = z.string().regex(/^[0-9]{4}$/);

/** A complete code, as shown once by the response that issues it. What a person types is freer. */
export const familyCodeSchema = z.string().regex(/^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/);

/** The body of a command without data, and the answer of one that has nothing to tell. */
export const emptySchema = z.strictObject({});

export const familyRefSchema = z.strictObject({ id: idSchema, name: groupNameSchema });

/** `POST /api/operator/bootstrap` */
export const bootstrapRequestSchema = z.strictObject({
  // Temporarily optional, only between the contracts commit of story 1.8 and its implementation,
  // which makes it required (E01-REQ-163) and removes this note.
  clanName: groupNameSchema.optional(),
  familyName: groupNameSchema,
  adminDisplayName: displayNameSchema,
  adminAvatarId: avatarIdSchema,
});

export type BootstrapRequest = z.infer<typeof bootstrapRequestSchema>;

export const bootstrapResponseSchema = z.strictObject({
  /** As stored. */
  clanName: groupNameSchema,
  familyId: idSchema,
  memberId: idSchema,
  familyCode: familyCodeSchema,
  temporaryPin: pinSchema,
});

export type BootstrapResponse = z.infer<typeof bootstrapResponseSchema>;

/** `POST /api/operator/reset-clan-admin` */
export const resetClanAdminRequestSchema = z.strictObject({
  issueFamilyCode: z.boolean().default(false),
});

export type ResetClanAdminRequest = z.infer<typeof resetClanAdminRequestSchema>;

export const resetClanAdminResponseSchema = z.strictObject({
  temporaryPin: pinSchema,
  /** Only when `issueFamilyCode` was true. */
  familyCode: familyCodeSchema.optional(),
});

export type ResetClanAdminResponse = z.infer<typeof resetClanAdminResponseSchema>;
