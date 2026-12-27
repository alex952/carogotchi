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
  clanName: groupNameSchema,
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

/** What an administrator sees of an active Member. */
export const adminMemberSchema = z.strictObject({
  id: idSchema,
  displayName: displayNameSchema,
  avatarId: avatarIdSchema,
  role: roleSchema,
});

export type AdminMember = z.infer<typeof adminMemberSchema>;

/** What the clan admin sees of a Family. Its code is never here: only whether it has one. */
export const adminFamilySchema = z.strictObject({
  id: idSchema,
  name: groupNameSchema,
  hasActiveCode: z.boolean(),
  activeMemberCount: z.int().min(0).max(12),
});

export type AdminFamily = z.infer<typeof adminFamilySchema>;

/** `GET /api/admin/families` */
export const adminFamiliesResponseSchema = z.strictObject({ families: z.array(adminFamilySchema) });

export type AdminFamiliesResponse = z.infer<typeof adminFamiliesResponseSchema>;

/** `GET /api/families/{id}/members` */
export const familyMembersResponseSchema = z.strictObject({ members: z.array(adminMemberSchema) });

export type FamilyMembersResponse = z.infer<typeof familyMembersResponseSchema>;

/** `POST /api/families` */
export const createFamilyRequestSchema = z.strictObject({ name: groupNameSchema });

export type CreateFamilyRequest = z.infer<typeof createFamilyRequestSchema>;

export const createFamilyResponseSchema = z.strictObject({
  family: familyRefSchema,
  familyCode: familyCodeSchema,
});

export type CreateFamilyResponse = z.infer<typeof createFamilyResponseSchema>;

/** Answer of `POST /api/families/{id}/code/issue`: the only time that the code is seen. */
export const issueFamilyCodeResponseSchema = z.strictObject({ familyCode: familyCodeSchema });

export type IssueFamilyCodeResponse = z.infer<typeof issueFamilyCodeResponseSchema>;

/** `POST /api/members/{id}/role`, answered with `adminMemberSchema`. Nobody becomes clan admin. */
export const setRoleRequestSchema = z.strictObject({
  role: roleSchema.extract(['member', 'family_admin']),
});

export type SetRoleRequest = z.infer<typeof setRoleRequestSchema>;

/** `POST /api/clan/rename` */
export const renameClanRequestSchema = z.strictObject({ clanName: groupNameSchema });

export type RenameClanRequest = z.infer<typeof renameClanRequestSchema>;

/** The name as stored. */
export const renameClanResponseSchema = z.strictObject({ clanName: groupNameSchema });

export type RenameClanResponse = z.infer<typeof renameClanResponseSchema>;
