import type { Role } from '@caromagotchi/contracts/clan';

export type SqlValue = string | number | null;

export interface Statement {
  readonly sql: string;
  readonly params: readonly SqlValue[];
}

/** Tables whose rows a command may guard by version. A story that adds one names it here. */
export type VersionedTable = 'families' | 'members';

/** Tables whose rows a command may guard by status, because every request changes their version. */
export type StatusTable = 'device_passes' | 'family_codes';

/** The row `id` of `table` still has this `version`. */
export interface VersionIs {
  readonly name: 'versionIs';
  readonly table: VersionedTable;
  readonly id: string;
  readonly version: number;
}

/** The row `id` of `table` exists with this `status`. */
export interface StatusIs {
  readonly name: 'statusIs';
  readonly table: StatusTable;
  readonly id: string;
  readonly status: string;
}

/** The Member is active and still has the PIN that was checked. */
export interface CredentialIs {
  readonly name: 'credentialIs';
  readonly memberId: string;
  readonly pinHmac: string;
}

/** The Member is active and, when `role` is given, still has that role. */
export interface MemberActive {
  readonly name: 'memberActive';
  readonly memberId: string;
  readonly role?: Role;
}

/**
 * The Family has fewer than `max` active Members. Its batch must also increase the `version` of the
 * Family: in a store with snapshot isolation, only that row shows the collision (AD-5).
 */
export interface ActiveMembersBelow {
  readonly name: 'activeMembersBelow';
  readonly familyId: string;
  readonly max: number;
}

export type Guard = VersionIs | StatusIs | CredentialIs | MemberActive | ActiveMembersBelow;

export interface Batch {
  readonly guards: readonly Guard[];
  readonly statements: readonly Statement[];
}

export interface Store {
  query<Row>(sql: string, params?: readonly SqlValue[]): Promise<Row[]>;
  /** Atomic: throws `RetryableStoreError` and saves nothing when a guard or unique key fails. */
  commitBatch(batch: Batch): Promise<void>;
  /** Reads the database; fails when it is unreachable or not migrated. */
  ping(): Promise<void>;
}

export class RetryableStoreError extends Error {
  override readonly name = 'RetryableStoreError';
}
