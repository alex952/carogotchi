/** What administrators do with the Clan, its Families, their codes and their Members. */
import type {
  AddMemberRequest,
  AddMemberResponse,
  AdminFamiliesResponse,
  AdminMember,
  AvatarId,
  CreateFamilyRequest,
  CreateFamilyResponse,
  FamilyMembersResponse,
  IssueFamilyCodeResponse,
  RenameClanRequest,
  RenameClanResponse,
  RenameMemberRequest,
  Role,
  SetRoleRequest,
  TemporaryPinResponse,
} from '@caromagotchi/contracts/clan';
import {
  type Guard,
  RetryableStoreError,
  type Statement,
  type Store,
  type VersionedTable,
} from '../../store/store';
import { ApiError } from '../api-error';
import { drawTemporaryPin, hashToken, newFamilyCode } from './crypto';
import { annulFamilyPasses } from './device-pass';
import type { Services } from './entry';
import { formatFamilyCode, insertFamilyCode, replaceFamilyCode, touchFamily } from './family-code';
import {
  closeSessionsOf,
  insertMember,
  MAX_ACTIVE_MEMBERS,
  replacePin,
  requireFreeName,
  requirePlace,
} from './members';
import { nameKey } from './names';
import { recordSecurityEvent, type SecurityEvent } from './security-log';

/** A row as `authorise` judged it: the command changes that version or none. */
export interface Judged {
  readonly id: string;
  readonly version: number;
}

export interface JudgedMember extends Judged {
  readonly familyId: string;
  readonly role: Role;
}

/** Who acts, with the role that `authorise` saw. */
export interface Administrator {
  readonly memberId: string;
  readonly role: Role;
}

/** The design has no cursor here: a Clan has a few Families. */
const MAX_LISTED_FAMILIES = 100;

export async function listFamilies(store: Store): Promise<AdminFamiliesResponse> {
  const rows = await store.query<{
    id: string;
    name: string;
    active_codes: number;
    active_members: number;
  }>(
    `SELECT families.id, families.name,
            (SELECT COUNT(*) FROM family_codes
             WHERE family_codes.family_id = families.id AND family_codes.status = 'active'
            ) AS active_codes,
            (SELECT COUNT(*) FROM members
             WHERE members.family_id = families.id AND members.status = 'active'
            ) AS active_members
     FROM families
     ORDER BY families.name_key
     LIMIT ${MAX_LISTED_FAMILIES}`,
  );
  return {
    families: rows.map((row) => ({
      id: row.id,
      name: row.name,
      hasActiveCode: row.active_codes > 0,
      activeMemberCount: row.active_members,
    })),
  };
}

export async function listFamilyMembers(
  store: Store,
  familyId: string,
): Promise<FamilyMembersResponse> {
  const rows = await store.query<MemberRow>(
    `SELECT id, display_name, avatar_id, role FROM members
     WHERE family_id = ? AND status = 'active'
     ORDER BY display_name_key
     LIMIT ${MAX_ACTIVE_MEMBERS}`,
    [familyId],
  );
  return { members: rows.map(toAdminMember) };
}

export async function renameClan(
  services: Services,
  administrator: Administrator,
  { clanName }: RenameClanRequest,
): Promise<RenameClanResponse> {
  await administer(services, administrator, { type: 'clan_renamed' }, [
    // There is only one (`clans.singleton`).
    { sql: 'UPDATE clans SET name = ?, version = version + 1', params: [clanName] },
  ]);
  return { clanName };
}

/** The unique index on the key rejects the second of two at once, which then finds the name. */
export async function createFamily(
  services: Services,
  administrator: Administrator,
  { name }: CreateFamilyRequest,
): Promise<CreateFamilyResponse> {
  const { store, peppered, now } = services;
  const key = nameKey(name);
  const [clan] = await store.query<{ id: string; same_name: number }>(
    `SELECT clans.id,
            (SELECT COUNT(*) FROM families
             WHERE families.clan_id = clans.id AND families.name_key = ?) AS same_name
     FROM clans`,
    [key],
  );
  // Whoever administers belongs to a Clan.
  if (!clan) throw new ApiError('unauthenticated');
  if (clan.same_name > 0) throw new ApiError('name_taken');

  const id = crypto.randomUUID();
  const code = newFamilyCode();
  await administer(services, administrator, { type: 'family_created', familyId: id }, [
    {
      sql: `INSERT INTO families (id, clan_id, name, name_key, created_at, version)
            VALUES (?, ?, ?, ?, ?, 1)`,
      params: [id, clan.id, name, key, now],
    },
    insertFamilyCode(id, await peppered.hashFamilyCode(code), now),
  ]);
  return { family: { id, name }, familyCode: formatFamilyCode(code) };
}

/** The passes that were granted go on working. */
export async function issueFamilyCode(
  services: Services,
  administrator: Administrator,
  family: Judged,
): Promise<IssueFamilyCodeResponse> {
  const code = newFamilyCode();
  await administer(
    services,
    administrator,
    { type: 'family_code_issued', familyId: family.id },
    replaceFamilyCode(family.id, await services.peppered.hashFamilyCode(code), services.now),
    unchanged('families', family),
  );
  return { familyCode: formatFamilyCode(code) };
}

/** Neither the code nor any pass of the Family gives access any more. Open sessions go on. */
export async function annulFamilyCode(
  services: Services,
  administrator: Administrator,
  family: Judged,
): Promise<void> {
  const { store, now } = services;
  const active = await store.query(
    "SELECT id FROM family_codes WHERE family_id = ? AND status = 'active'",
    [family.id],
  );
  if (active.length === 0) throw new ApiError('state_changed');

  await administer(
    services,
    administrator,
    { type: 'family_code_annulled', familyId: family.id },
    [
      {
        sql: `UPDATE family_codes SET status = 'annulled', ended_at = ?, version = version + 1
              WHERE family_id = ? AND status = 'active'`,
        params: [now, family.id],
      },
      annulFamilyPasses(family.id, now),
      touchFamily(family.id),
    ],
    unchanged('families', family),
  );
}

/** That of whoever asks too, if it is their Family. */
export async function closeFamilySessions(
  services: Services,
  administrator: Administrator,
  { id }: Judged,
): Promise<void> {
  await administer(services, administrator, { type: 'family_sessions_closed', familyId: id }, [
    {
      sql: 'DELETE FROM sessions WHERE member_id IN (SELECT id FROM members WHERE family_id = ?)',
      params: [id],
    },
  ]);
}

/** Their sessions end with their role: they write their PIN again. */
export async function setMemberRole(
  services: Services,
  administrator: Administrator,
  member: JudgedMember,
  { role }: SetRoleRequest,
): Promise<AdminMember> {
  if (member.role === role) throw new ApiError('state_changed');
  const row = await readJudged(services.store, member);
  await administer(
    services,
    administrator,
    { type: 'member_role_changed', memberId: member.id, familyId: member.familyId },
    [
      {
        sql: 'UPDATE members SET role = ?, version = version + 1 WHERE id = ?',
        params: [role, member.id],
      },
      closeSessionsOf(member.id),
    ],
    unchanged('members', member),
  );
  return toAdminMember({ ...row, role });
}

/** They enter with a PIN that only the answer tells, and then choose their own. */
export async function addMember(
  services: Services,
  administrator: Administrator,
  { id: familyId }: Judged,
  { displayName, avatarId }: AddMemberRequest,
): Promise<AddMemberResponse> {
  await requirePlace(services.store, familyId, displayName);
  const id = crypto.randomUUID();
  const role = 'member';
  const { pin, ...credential } = await drawTemporaryPin(services.peppered, id);
  await administer(
    services,
    administrator,
    { type: 'member_added', memberId: id, familyId },
    [
      insertMember(
        { id, familyId, displayName, avatarId, role, credential, pinTemporary: true },
        services.now,
      ),
      // The anchor of the places of the Family (E01-REQ-131).
      touchFamily(familyId),
    ],
    { name: 'activeMembersBelow', familyId, max: MAX_ACTIVE_MEMBERS },
  );
  return { member: { id, displayName, avatarId, role }, temporaryPin: pin };
}

export async function renameMember(
  services: Services,
  administrator: Administrator,
  member: JudgedMember,
  { displayName }: RenameMemberRequest,
): Promise<AdminMember> {
  const row = await readJudged(services.store, member);
  await requireFreeName(services.store, member, displayName);
  await administer(
    services,
    administrator,
    { type: 'member_renamed', memberId: member.id, familyId: member.familyId },
    [
      {
        sql: `UPDATE members SET display_name = ?, display_name_key = ?, version = version + 1
              WHERE id = ?`,
        params: [displayName, nameKey(displayName), member.id],
      },
    ],
    unchanged('members', member),
  );
  return toAdminMember({ ...row, display_name: displayName });
}

/** For a forgotten PIN and for a blocked profile. */
export async function resetMemberPin(
  services: Services,
  administrator: Administrator,
  member: JudgedMember,
): Promise<TemporaryPinResponse> {
  const { pin, ...credential } = await drawTemporaryPin(services.peppered, member.id);
  await administer(
    services,
    administrator,
    { type: 'member_pin_reset', memberId: member.id, familyId: member.familyId },
    replacePin(member.id, credential),
    unchanged('members', member),
  );
  return { temporaryPin: pin };
}

/** What the answer says of the Member, as `authorise` judged them. */
async function readJudged(store: Store, { id, version }: Judged): Promise<MemberRow> {
  const [row] = await store.query<MemberRow>(
    'SELECT id, display_name, avatar_id, role FROM members WHERE id = ? AND version = ?',
    [id, version],
  );
  if (!row) throw new RetryableStoreError('The Member changed after it was judged');
  return row;
}

/**
 * The one way to commit here: whoever acts must still have the role that allowed it, and the
 * command leaves its event in the same batch.
 */
async function administer(
  { store, tokens, now }: Services,
  { memberId, role }: Administrator,
  event: Pick<SecurityEvent, 'type'> & Partial<SecurityEvent>,
  statements: readonly Statement[],
  ...guards: readonly Guard[]
): Promise<void> {
  // The pass of the session, which may have been annulled since: it is where the request comes from.
  const [session] = await store.query<{ device_pass_id: string }>(
    'SELECT device_pass_id FROM sessions WHERE token_hash = ?',
    [await hashToken(tokens.session ?? '')],
  );
  if (!session) throw new ApiError('unauthenticated');
  const recorded = { memberId: null, familyId: null, ...event };
  await store.commitBatch({
    guards: [{ name: 'memberActive', memberId, role }, ...guards],
    statements: [
      ...statements,
      recordSecurityEvent({ ...recorded, devicePassId: session.device_pass_id }, now),
    ],
  });
}

const unchanged = (table: VersionedTable, { id, version }: Judged): Guard => ({
  name: 'versionIs',
  table,
  id,
  version,
});

interface MemberRow {
  readonly id: string;
  readonly display_name: string;
  readonly avatar_id: AvatarId;
  readonly role: Role;
}

const toAdminMember = (row: MemberRow): AdminMember => ({
  id: row.id,
  displayName: row.display_name,
  avatarId: row.avatar_id,
  role: row.role,
});
