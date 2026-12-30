/** Who is in the Clan, for any Member. Only the active ones (AD-20). It never writes. */
import type { Profile } from '@caromagotchi/contracts/auth';
import type { Store } from '../../store/store';

export interface RosterFamily {
  readonly id: string;
  readonly name: string;
  /** For whoever orders them. It is not sent. */
  readonly nameKey: string;
  /** By `display_name_key` and `id`. Empty when nobody of the Family is active. */
  readonly members: readonly Profile[];
}

/** Every Family by `name_key` and `id`, also those without anybody. One query, with a `LIMIT` of 500. */
export async function listRoster(_store: Store): Promise<readonly RosterFamily[]> {
  throw new Error('not implemented');
}

export interface RosterMember extends Profile {
  readonly family: { readonly id: string; readonly name: string };
}

/** `null` if there is no such Member or they are retired. */
export async function readRosterMember(
  _store: Store,
  _memberId: string,
): Promise<RosterMember | null> {
  throw new Error('not implemented');
}
