/** «Clan»: every Family with its Carogotchis, and who needs help. It never writes (AD-95). */
import type { ClanView, NeedHelp } from '@caromagotchi/contracts/clan-view';
import type { Store } from '../../store/store';

interface Services {
  readonly store: Store;
  readonly now: number;
}

/** Whoever asks. Both ids are those of the session. */
export interface Reader {
  readonly memberId: string;
  readonly familyId: string;
}

/** Two queries, whatever the size of the Clan: `listRoster` and `listClanCarogotchis`. */
export async function readClan(_services: Services, _reader: Reader): Promise<ClanView> {
  throw new Error('not implemented');
}

/** The `needHelp` of `readClan` alone, for the Muro of E08. */
export async function needHelp(_services: Services, _reader: Reader): Promise<readonly NeedHelp[]> {
  throw new Error('not implemented');
}
