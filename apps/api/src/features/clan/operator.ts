import type {
  BootstrapRequest,
  BootstrapResponse,
  ResetClanAdminRequest,
  ResetClanAdminResponse,
} from '@caromagotchi/contracts/clan';
import type { Guard, Statement, Store } from '../../store/store';
import { ApiError } from '../api-error';
import { drawTemporaryPin, newFamilyCode, type PepperedCrypto } from './crypto';
import { formatFamilyCode } from './family-code';
import { nameKey } from './names';
import { recordSecurityEvent } from './security-log';

interface Services {
  readonly store: Store;
  readonly peppered: PepperedCrypto;
  readonly now: number;
}

/** For a request without `clanName`, only until story 1.8 makes it required. */
const CLAN_NAME = 'Caro';

/** Of two at the same time, the unique `singleton` rejects one, which then finds a Clan. */
export async function bootstrapClan(
  { store, peppered, now }: Services,
  { clanName = CLAN_NAME, familyName, adminDisplayName, adminAvatarId }: BootstrapRequest,
): Promise<BootstrapResponse> {
  const clans = await store.query('SELECT id FROM clans LIMIT 1');
  if (clans.length > 0) throw new ApiError('state_changed');

  const clanId = crypto.randomUUID();
  const familyId = crypto.randomUUID();
  const memberId = crypto.randomUUID();
  const code = newFamilyCode();
  const { pin, salt, pinHmac } = await drawTemporaryPin(peppered, memberId);

  await store.commitBatch({
    guards: [],
    statements: [
      {
        sql: 'INSERT INTO clans (id, singleton, name, created_at, version) VALUES (?, 1, ?, ?, 1)',
        params: [clanId, clanName, now],
      },
      {
        sql: `INSERT INTO families (id, clan_id, name, name_key, created_at, version)
              VALUES (?, ?, ?, ?, ?, 1)`,
        params: [familyId, clanId, familyName, nameKey(familyName), now],
      },
      insertFamilyCode(familyId, await peppered.hashFamilyCode(code), now),
      {
        sql: `INSERT INTO members (id, family_id, display_name, display_name_key, avatar_id, role,
                                   status, pin_salt, pin_hmac, pin_temporary, created_at, version)
              VALUES (?, ?, ?, ?, ?, 'clan_admin', 'active', ?, ?, 1, ?, 1)`,
        params: [
          memberId,
          familyId,
          adminDisplayName,
          nameKey(adminDisplayName),
          adminAvatarId,
          salt,
          pinHmac,
          now,
        ],
      },
      recordSecurityEvent(
        { type: 'clan_bootstrapped', memberId, familyId, devicePassId: null },
        now,
      ),
    ],
  });
  return { clanName, familyId, memberId, familyCode: formatFamilyCode(code), temporaryPin: pin };
}

export async function resetClanAdmin(
  { store, peppered, now }: Services,
  { issueFamilyCode }: ResetClanAdminRequest,
): Promise<ResetClanAdminResponse> {
  const [admin] = await store.query<{
    id: string;
    version: number;
    family_id: string;
    family_version: number;
  }>(
    `SELECT members.id, members.version, members.family_id, families.version AS family_version
     FROM members
     JOIN families ON families.id = members.family_id
     WHERE members.role = 'clan_admin'`,
  );
  if (!admin) throw new ApiError('state_changed');

  const { pin, salt, pinHmac } = await drawTemporaryPin(peppered, admin.id);
  const guards: Guard[] = [
    { name: 'versionIs', table: 'members', id: admin.id, version: admin.version },
  ];
  const statements: Statement[] = [
    {
      sql: `UPDATE members
            SET pin_salt = ?, pin_hmac = ?, pin_temporary = 1,
                pin_failed_count = 0, pin_locked_until = NULL, version = version + 1
            WHERE id = ?`,
      params: [salt, pinHmac, admin.id],
    },
    { sql: 'DELETE FROM sessions WHERE member_id = ?', params: [admin.id] },
    recordSecurityEvent(
      {
        type: 'clan_admin_pin_reset',
        memberId: admin.id,
        familyId: admin.family_id,
        devicePassId: null,
      },
      now,
    ),
  ];
  const code = issueFamilyCode ? newFamilyCode() : undefined;
  if (code) {
    guards.push({
      name: 'versionIs',
      table: 'families',
      id: admin.family_id,
      version: admin.family_version,
    });
    statements.push(
      {
        sql: `UPDATE family_codes SET status = 'replaced', ended_at = ?, version = version + 1
              WHERE family_id = ? AND status = 'active'`,
        params: [now, admin.family_id],
      },
      insertFamilyCode(admin.family_id, await peppered.hashFamilyCode(code), now),
      { sql: 'UPDATE families SET version = version + 1 WHERE id = ?', params: [admin.family_id] },
    );
  }
  await store.commitBatch({ guards, statements });
  return { temporaryPin: pin, ...(code && { familyCode: formatFamilyCode(code) }) };
}

function insertFamilyCode(familyId: string, codeHmac: string, now: number): Statement {
  return {
    sql: `INSERT INTO family_codes (id, family_id, code_hmac, status, created_at, version)
          VALUES (?, ?, ?, 'active', ?, 1)`,
    params: [crypto.randomUUID(), familyId, codeHmac, now],
  };
}
