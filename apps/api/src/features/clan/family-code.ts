import type { Statement } from '../../store/store';

/**
 * Reads a code the way a person writes it: any case, spaces and hyphens, and the letters that
 * Crockford's Base32 leaves out because they look like a digit. `null` when it cannot be a code.
 */
export function normaliseFamilyCode(text: string): string | null {
  const code = text.replace(/[\s-]/g, '').toUpperCase().replaceAll('O', '0').replace(/[IL]/g, '1');
  return /^[0-9A-HJKMNP-TV-Z]{10}$/.test(code) ? code : null;
}

/** The form in which a person sees it. */
export const formatFamilyCode = (code: string): string => `${code.slice(0, 5)}-${code.slice(5)}`;

/** What collides with any other command that depends on the state of the Family. */
export const touchFamily = (familyId: string): Statement => ({
  sql: 'UPDATE families SET version = version + 1 WHERE id = ?',
  params: [familyId],
});

export function insertFamilyCode(familyId: string, codeHmac: string, now: number): Statement {
  return {
    sql: `INSERT INTO family_codes (id, family_id, code_hmac, status, created_at, version)
          VALUES (?, ?, ?, 'active', ?, 1)`,
    params: [crypto.randomUUID(), familyId, codeHmac, now],
  };
}

/** For a Family with or without an active code. Its batch needs the `versionIs` of the Family. */
export function replaceFamilyCode(familyId: string, codeHmac: string, now: number): Statement[] {
  return [
    {
      sql: `UPDATE family_codes SET status = 'replaced', ended_at = ?, version = version + 1
            WHERE family_id = ? AND status = 'active'`,
      params: [now, familyId],
    },
    insertFamilyCode(familyId, codeHmac, now),
    touchFamily(familyId),
  ];
}
