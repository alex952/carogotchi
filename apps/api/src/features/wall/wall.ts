/** The Muro. It puts together what other modules read, and none of them imports it (AD-117). */
import type { WallQuery, WallResponse } from '@caromagotchi/contracts/wall';
import type { Services } from '../care/command-parts';
import type { Owner } from '../care/transition-facts';

/** A page of the Muro for `reader`, whose Family is that of `scope` `family`. It never writes. */
export async function readWall(
  _services: Services,
  _reader: Owner,
  _query: WallQuery,
): Promise<WallResponse> {
  throw new Error('not implemented');
}
