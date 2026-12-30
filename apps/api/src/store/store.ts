import type { Role } from '@caromagotchi/contracts/clan';

export type SqlValue = string | number | null;

export interface Statement {
  readonly sql: string;
  readonly params: readonly SqlValue[];
}

/** Tables whose rows a command may guard by version. A story that adds one names it here. */
export type VersionedTable = 'families' | 'members' | 'carogotchis' | 'streaks' | 'friendships';

/** Tables whose rows a command may guard by status, because every request changes their version. */
export type StatusTable = 'device_passes' | 'family_codes' | 'grants';

/** The row of `table` whose key is `id` still has this `version`. That of `streaks` is the Member. */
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

/**
 * What is counted per Member and Clan day in `daily_usage`: the commands on their own Carogotchis, and
 * the five of `social` and `friendship` (AD-94).
 */
export type UsageType = 'command' | SocialUse;

export type SocialUse = 'help' | 'gift' | 'emote' | 'visit' | 'date';

/**
 * The Member has fewer than `max` uses of that type on that Clan day; without a row, none. Its
 * batch must also add to that row: that write is what shows the collision (AD-42).
 */
export interface UsageBelow {
  readonly name: 'usageBelow';
  readonly memberId: string;
  readonly usageType: UsageType;
  /** `YYYY-MM-DD` */
  readonly clanDay: string;
  readonly max: number;
}

/**
 * The Member has at least `min` of that item; without a row, it does not hold. Its batch must also
 * take them away from that row: that write is what shows the collision (AD-61).
 */
export interface ItemQuantityAtLeast {
  readonly name: 'itemQuantityAtLeast';
  readonly memberId: string;
  readonly itemId: string;
  readonly min: number;
}

/**
 * The Member has fewer than `max` Carogotchis at home, eggs included. Its batch must also increase
 * the `version` of the Member: that write is what shows the collision (AD-75).
 */
export interface CarogotchisAtHomeBelow {
  readonly name: 'carogotchisAtHomeBelow';
  readonly memberId: string;
  readonly max: number;
}

/**
 * The Member has at least `min` Carogotchis at home that are not eggs. Its batch must also increase
 * the `version` of the Member, as with `carogotchisAtHomeBelow`.
 */
export interface NonEggAtHomeAtLeast {
  readonly name: 'nonEggAtHomeAtLeast';
  readonly memberId: string;
  readonly min: number;
}

export type Guard =
  | VersionIs
  | StatusIs
  | CredentialIs
  | MemberActive
  | ActiveMembersBelow
  | UsageBelow
  | ItemQuantityAtLeast
  | CarogotchisAtHomeBelow
  | NonEggAtHomeAtLeast;

/**
 * Something that happened, for the Activity (AD-8). Only ids, never a name. Build it with `newFact`
 * of the `activity` module, which checks its payload.
 */
export interface NewFact {
  /** A repeated one makes the batch fail like any unique key. */
  readonly id: string;
  readonly type: string;
  /** Who acted; null when time did. */
  readonly actorMemberId: string | null;
  readonly actorFamilyId: string | null;
  readonly carogotchiId: string | null;
  readonly otherCarogotchiId: string | null;
  readonly ownerMemberId: string | null;
  readonly ownerFamilyId: string | null;
  readonly origin: 'normal' | 'friendship' | null;
  /** That of `occurredAt`. */
  readonly clanDay: string;
  readonly occurredAt: number;
  /** The instant of the request that saves it. */
  readonly recordedAt: number;
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface ConfirmedFact extends NewFact {
  /** Grows with each fact. Only the store assigns it. */
  readonly seq: number;
}

export interface Batch {
  readonly guards: readonly Guard[];
  readonly statements: readonly Statement[];
  /** Saved after the statements, in this order. The only way to write in `activity` (AD-40). */
  readonly facts?: readonly NewFact[];
}

export interface Committed {
  /** Those of the batch, in its order. */
  readonly facts: readonly ConfirmedFact[];
}

export interface Store {
  query<Row>(sql: string, params?: readonly SqlValue[]): Promise<Row[]>;
  /** Atomic: throws `RetryableStoreError` and saves nothing when a guard or unique key fails. */
  commitBatch(batch: Batch): Promise<Committed>;
  /** Reads the database; fails when it is unreachable or not migrated. */
  ping(): Promise<void>;
}

export class RetryableStoreError extends Error {
  override readonly name = 'RetryableStoreError';
}
