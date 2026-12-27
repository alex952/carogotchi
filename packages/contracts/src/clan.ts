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

/**
 * `details` of `state_changed` when naming a family admin: the Member has not chosen a PIN yet.
 * Without `details`, they already had that role.
 */
export const pinTemporaryDetailsSchema = z.strictObject({ reason: z.literal('pin_temporary') });

export type PinTemporaryDetails = z.infer<typeof pinTemporaryDetailsSchema>;

/** `POST /api/clan/rename` */
export const renameClanRequestSchema = z.strictObject({ clanName: groupNameSchema });

export type RenameClanRequest = z.infer<typeof renameClanRequestSchema>;

/** The name as stored. */
export const renameClanResponseSchema = z.strictObject({ clanName: groupNameSchema });

export type RenameClanResponse = z.infer<typeof renameClanResponseSchema>;

/** `POST /api/families/{id}/members`: an administrator adds a Member, who then chooses a PIN. */
export const addMemberRequestSchema = z.strictObject({
  displayName: displayNameSchema,
  avatarId: avatarIdSchema,
});

export type AddMemberRequest = z.infer<typeof addMemberRequestSchema>;

/** The only time that the temporary PIN is seen. */
export const addMemberResponseSchema = z.strictObject({
  member: adminMemberSchema,
  temporaryPin: pinSchema,
});

export type AddMemberResponse = z.infer<typeof addMemberResponseSchema>;

/** `POST /api/members/{id}/rename`, answered with `adminMemberSchema`. */
export const renameMemberRequestSchema = z.strictObject({ displayName: displayNameSchema });

export type RenameMemberRequest = z.infer<typeof renameMemberRequestSchema>;

/** Answer of `reset-pin` and `reactivate`: the only time that the temporary PIN is seen. */
export const temporaryPinResponseSchema = z.strictObject({ temporaryPin: pinSchema });

export type TemporaryPinResponse = z.infer<typeof temporaryPinResponseSchema>;

/** What the clan admin sees of a retired Member. */
export const retiredMemberSchema = z.strictObject({
  id: idSchema,
  displayName: displayNameSchema,
  avatarId: avatarIdSchema,
  /** The one that they get back. The clan admin is never retired. */
  role: roleSchema.extract(['member', 'family_admin']),
  family: familyRefSchema,
  /** Milliseconds UTC. */
  retiredAt: z.int(),
  /** The code that they could know gives no access: annulled since, or none was active then. */
  codeAnnulledSince: z.boolean(),
});

export type RetiredMember = z.infer<typeof retiredMemberSchema>;

/** `GET /api/members/retired` */
export const retiredMembersResponseSchema = z.strictObject({
  members: z.array(retiredMemberSchema),
});

export type RetiredMembersResponse = z.infer<typeof retiredMembersResponseSchema>;

/** `POST /api/members/{id}/reactivate`. Another name, for when theirs is taken. */
export const reactivateMemberRequestSchema = z.strictObject({
  displayName: displayNameSchema.optional(),
});

export type ReactivateMemberRequest = z.infer<typeof reactivateMemberRequestSchema>;
