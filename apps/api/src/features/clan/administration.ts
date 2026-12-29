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
  PinTemporaryDetails,
  ReactivateMemberRequest,
  RenameClanRequest,
  RenameClanResponse,
  RenameMemberRequest,
  RetiredMember,
  RetiredMembersResponse,
  Role,
  SetRoleRequest,
  TemporaryPinResponse,
} from '@caromagotchi/contracts/clan';
import {
  type Batch,
  type Guard,
  RetryableStoreError,
  type Statement,
  type Store,
  type VersionedTable,
} from '../../store/store';
import { ApiError } from '../api-error';
import { reactivationStatements, retirementStatements } from '../care/retirement';
import { streakReactivation } from '../collection/streaks';
import { drawTemporaryPin, newFamilyCode } from './crypto';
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
import type { MemberStatus } from './resources';
import {
  passOfSession,
  recordSecurityEvent,
  type SecurityEvent,
  type SecurityEventType,
} from './security-log';

/** A row as `authorise` judged it: the command changes that version or none. */
export interface Judged {
  readonly id: string;
  readonly version: number;
}

export interface JudgedMember extends Judged {
  readonly familyId: string;
  readonly role: Role;
  readonly status: MemberStatus;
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

/**
 * Their sessions end with their role: they write their PIN again. Nobody becomes family admin with a
 * temporary PIN, because whoever handed it out could enter as them.
 */
export async function setMemberRole(
  services: Services,
  administrator: Administrator,
  member: JudgedMember,
  { role }: SetRoleRequest,
): Promise<AdminMember> {
  if (member.role === role) throw new ApiError('state_changed');
  const promotes = role === 'family_admin';
  // Only naming depends on more than the role: whether the PIN is still a temporary one.
  const row = await (promotes
    ? readJudged(services.store, member)
    : readMember(services.store, member.id));
  if (promotes && row.pin_temporary === 1) {
    throw new ApiError('state_changed', { reason: 'pin_temporary' } satisfies PinTemporaryDetails);
  }
  await administer(
    services,
    administrator,
    about('member_role_changed', member),
    [
      {
        sql: 'UPDATE members SET role = ?, version = version + 1 WHERE id = ?',
        params: [role, member.id],
      },
      closeSessionsOf(member.id),
    ],
    promotes ? unchanged('members', member) : sameRole(member),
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
    about('member_added', { id, familyId }),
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
    about('member_renamed', member),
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
    about('member_pin_reset', member),
    replacePin(member.id, credential),
    sameRole(member),
  );
  return { temporaryPin: pin };
}

interface RetirementServices extends Services {
  readonly lastAttempt: boolean;
  readonly logFailure: (code: 'internal') => void;
}

/**
 * What saves the Carogotchis with the retirement, or nothing: they never stop it, and reactivating
 * settles what was not saved. The last attempt leaves them out, because a Member could otherwise
 * stop it by caring between attempts. So does one that cannot read or advance them.
 */
async function freeze(
  { store, now, lastAttempt, logFailure }: RetirementServices,
  { id, familyId }: JudgedMember,
): Promise<Batch | undefined> {
  if (lastAttempt) return;
  try {
    return await retirementStatements(store, { memberId: id, familyId }, now);
  } catch (error) {
    if (error instanceof RetryableStoreError) throw error;
    logFailure('internal');
  }
}

/**
 * Reversible: the row stays with its name, avatar and role, and so do the passes of the Family. What
 * another epic freezes with the Member goes in this same batch (AD-20).
 */
export async function retireMember(
  services: RetirementServices,
  administrator: Administrator,
  member: JudgedMember,
): Promise<void> {
  if (member.status === 'retired') throw new ApiError('state_changed');
  const { now } = services;
  const frozen = await freeze(services, member);
  await administerBatch(services, administrator, about('member_retired', member), {
    guards: [sameRole(member), ...(frozen?.guards ?? [])],
    statements: [
      {
        sql: 'INSERT INTO member_retirements (id, member_id, retired_at, version) VALUES (?, ?, ?, 1)',
        params: [crypto.randomUUID(), member.id, now],
      },
      {
        sql: `UPDATE members
              SET status = 'retired', pin_salt = NULL, pin_hmac = NULL, pin_temporary = 0,
                  pin_failed_count = 0, pin_locked_until = NULL, version = version + 1
              WHERE id = ?`,
        params: [member.id],
      },
      closeSessionsOf(member.id),
      ...(frozen?.statements ?? []),
    ],
    facts: frozen?.facts,
  });
}

/** The design has no cursor here either: the newest ones. */
const MAX_LISTED_RETIRED = 100;

export async function listRetiredMembers(store: Store): Promise<RetiredMembersResponse> {
  // A Family without an active code has no active pass either: annulling ends them all (AD-12).
  const rows = await store.query<{
    id: string;
    display_name: string;
    avatar_id: AvatarId;
    role: RetiredMember['role'];
    family_id: string;
    family_name: string;
    retired_at: number;
    codes_active_then: number;
    codes_annulled_since: number;
  }>(
    `SELECT members.id, members.display_name, members.avatar_id, members.role, members.family_id,
            families.name AS family_name, member_retirements.retired_at,
            (SELECT COUNT(*) FROM family_codes
             WHERE family_codes.family_id = members.family_id
               AND family_codes.created_at <= member_retirements.retired_at
               AND (family_codes.ended_at IS NULL
                    OR family_codes.ended_at >= member_retirements.retired_at)
            ) AS codes_active_then,
            (SELECT COUNT(*) FROM family_codes
             WHERE family_codes.family_id = members.family_id
               AND family_codes.status = 'annulled'
               AND family_codes.ended_at >= member_retirements.retired_at
            ) AS codes_annulled_since
     FROM members
     JOIN member_retirements ON member_retirements.member_id = members.id
     JOIN families ON families.id = members.family_id
     WHERE members.status = 'retired' AND member_retirements.reactivated_at IS NULL
     ORDER BY member_retirements.retired_at DESC, members.display_name_key, members.id
     LIMIT ${MAX_LISTED_RETIRED}`,
  );
  return {
    members: rows.map((row) => ({
      id: row.id,
      displayName: row.display_name,
      avatarId: row.avatar_id,
      role: row.role,
      family: { id: row.family_id, name: row.family_name },
      retiredAt: row.retired_at,
      codeAnnulledSince: row.codes_annulled_since > 0 || row.codes_active_then === 0,
    })),
  };
}

/** To the same Family with the same role, if there is a place and the name is free. */
export async function reactivateMember(
  services: Services,
  administrator: Administrator,
  member: JudgedMember,
  { displayName }: ReactivateMemberRequest,
): Promise<TemporaryPinResponse> {
  if (member.status === 'active') throw new ApiError('state_changed');
  const { store, peppered, now } = services;
  const { id, familyId } = member;
  const name = displayName ?? (await readJudged(store, member)).display_name;
  await requirePlace(store, familyId, name);
  const { pin, salt, pinHmac } = await drawTemporaryPin(peppered, id);
  const away = { retiredAt: await openRetirementOf(store, id), now };
  const restored = await reactivationStatements(store, { memberId: id, familyId }, away);
  const streak = await streakReactivation(store, id, away);
  await administerBatch(services, administrator, about('member_reactivated', member), {
    guards: [
      unchanged('members', member),
      { name: 'activeMembersBelow', familyId, max: MAX_ACTIVE_MEMBERS },
      ...restored.guards,
      ...streak.guards,
    ],
    statements: [
      {
        // Never before it started, whatever the clock says now.
        sql: `UPDATE member_retirements
              SET reactivated_at = CASE WHEN retired_at > ? THEN retired_at ELSE ? END,
                  version = version + 1
              WHERE member_id = ? AND reactivated_at IS NULL`,
        params: [now, now, id],
      },
      {
        // In one statement: the schema wants a PIN for whoever is active, and for nobody else.
        sql: `UPDATE members
              SET status = 'active', display_name = ?, display_name_key = ?,
                  pin_salt = ?, pin_hmac = ?, pin_temporary = 1,
                  pin_failed_count = 0, pin_locked_until = NULL, version = version + 1
              WHERE id = ?`,
        params: [name, nameKey(name), salt, pinHmac, id],
      },
      closeSessionsOf(id),
      touchFamily(familyId),
      ...restored.statements,
      ...streak.statements,
    ],
    facts: restored.facts,
  });
  return { temporaryPin: pin };
}

/** When the period that is still open started. The `version` of the Member guards that it is. */
async function openRetirementOf(store: Store, memberId: string): Promise<number> {
  const [period] = await store.query<{ retired_at: number }>(
    'SELECT retired_at FROM member_retirements WHERE member_id = ? AND reactivated_at IS NULL',
    [memberId],
  );
  // Whoever was judged retired has one, unless somebody has just reactivated them.
  if (!period) throw new RetryableStoreError('The Member changed after it was judged');
  return period.retired_at;
}

/** What the answer says of the Member, as `authorise` judged them. */
async function readJudged(store: Store, { id, version }: Judged): Promise<ReadMember> {
  const row = await readMember(store, id);
  if (row.version !== version) {
    throw new RetryableStoreError('The Member changed after it was judged');
  }
  return row;
}

async function readMember(store: Store, id: string): Promise<ReadMember> {
  const [row] = await store.query<ReadMember>(
    'SELECT id, display_name, avatar_id, role, pin_temporary, version FROM members WHERE id = ?',
    [id],
  );
  // The policy found them, and no Member is ever deleted.
  if (!row) throw new ApiError('not_found');
  return row;
}

/** `administer` adds the pass, and `null` for an id that does not apply. */
type AdministrationEvent = Pick<SecurityEvent, 'type'> & Partial<SecurityEvent>;

/** `administerBatch` for a command without facts. */
const administer = (
  services: Services,
  administrator: Administrator,
  event: AdministrationEvent,
  statements: readonly Statement[],
  ...guards: readonly Guard[]
): Promise<void> => administerBatch(services, administrator, event, { guards, statements });

/**
 * The one way to commit here: whoever acts must still have the role that allowed it, and the
 * command leaves its event in the same batch.
 */
async function administerBatch(
  { store, tokens, now }: Services,
  { memberId, role }: Administrator,
  event: AdministrationEvent,
  { guards, statements, facts }: Batch,
): Promise<void> {
  const devicePassId = await passOfSession(store, tokens);
  const recorded = { memberId: null, familyId: null, ...event };
  await store.commitBatch({
    guards: [{ name: 'memberActive', memberId, role }, ...guards],
    statements: [...statements, recordSecurityEvent({ ...recorded, devicePassId }, now)],
    facts,
  });
}

const about = (
  type: SecurityEventType,
  { id, familyId }: Pick<JudgedMember, 'id' | 'familyId'>,
): AdministrationEvent => ({ type, memberId: id, familyId });

/**
 * For what must not depend on anything else about the Member: they change their own version when
 * they save their profile, and could stop their retirement, their reset or their dismissal that way.
 */
const sameRole = ({ id, role }: JudgedMember): Guard => ({
  name: 'memberActive',
  memberId: id,
  role,
});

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

interface ReadMember extends MemberRow {
  readonly pin_temporary: number;
  readonly version: number;
}

const toAdminMember = (row: MemberRow): AdminMember => ({
  id: row.id,
  displayName: row.display_name,
  avatarId: row.avatar_id,
  role: row.role,
});
