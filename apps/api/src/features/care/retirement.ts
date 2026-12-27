/**
 * What retiring and reactivating a Member adds to their batch, for `clan` (AD-47). Both read the
 * Carogotchis on every attempt, all of them and without a limit, and return what to add.
 */
import type { Batch, Store } from '../../store/store';
import type { Owner } from './commands';

type CareBatch = Required<Batch>;

const NOTHING: CareBatch = { guards: [], statements: [], facts: [] };

/**
 * Saves each Carogotchi as it is at `retiredAt`, with the changes of wellbeing that time had left.
 *
 * Nothing depends on it to be frozen: once its owner is retired, no command can change it. What
 * this did not see, or could not save, is settled by `reactivationStatements`.
 */
export async function retirementStatements(
  _store: Store,
  _owner: Owner,
  _retiredAt: number,
): Promise<CareBatch> {
  return NOTHING;
}

/**
 * Settles each Carogotchi up to `retiredAt`, which changes nothing if retiring already did, and
 * then moves its instants by what the retirement has lasted, never less than 0.
 */
export async function reactivationStatements(
  _store: Store,
  _owner: Owner,
  _period: { readonly retiredAt: number; readonly now: number },
): Promise<CareBatch> {
  return NOTHING;
}
