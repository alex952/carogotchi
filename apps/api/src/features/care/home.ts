/** Who is at home and who rests (AD-70, AD-71). */

import type { CarogotchiResponse } from '@caromagotchi/contracts/carogotchi';
import type { JudgedCarogotchi, Services } from './command-parts';
import type { Owner } from './transition-facts';

/** Sends an adult to rest, while somebody who is not an egg stays at home. */
export async function rest(
  _services: Services,
  _owner: Owner,
  _judged: JudgedCarogotchi,
): Promise<CarogotchiResponse> {
  throw new Error('not implemented');
}

/** Brings home one that rests, while there is room. */
export async function comeHome(
  _services: Services,
  _owner: Owner,
  _judged: JudgedCarogotchi,
): Promise<CarogotchiResponse> {
  throw new Error('not implemented');
}
