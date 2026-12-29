/**
 * The Carodex: what each Member has discovered. It is derived from the Carogotchis, and nothing keeps
 * it (AD-74). It never writes.
 */

import type { FamilyCarodex, MyCarodex } from '@caromagotchi/contracts/collection';
import type { Store } from '../../store/store';

interface Services {
  readonly store: Store;
  readonly now: number;
}

/** That of the Member of the session, with their streak. */
export async function readMyCarodex(
  _services: Services,
  _actor: { readonly memberId: string },
): Promise<MyCarodex> {
  throw new Error('not implemented');
}

/** That of the Family of the Member of the session. Both ids are those of the session. */
export async function readFamilyCarodex(
  _services: Services,
  _actor: { readonly memberId: string; readonly familyId: string },
): Promise<FamilyCarodex> {
  throw new Error('not implemented');
}
