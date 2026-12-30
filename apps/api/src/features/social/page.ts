/** A visit, as it is read. Opening it is another request: see `visit.ts`. It never writes. */
import type { CarogotchiPage } from '@caromagotchi/contracts/clan-view';
import type { Store } from '../../store/store';
import type { Reader } from './clan';

/**
 * The policy has already said that the reader may see it. If by now it cannot be seen, `not_found`; to
 * its owner, one that rests can.
 */
export async function readPage(
  _services: { readonly store: Store; readonly now: number },
  _reader: Reader,
  _carogotchiId: string,
): Promise<CarogotchiPage> {
  throw new Error('not implemented');
}
