/**
 * What retiring and reactivating a Member adds to their batch, for `clan` (AD-47). Both read the
 * Carogotchis on every attempt, all of them and without a limit, and return what to add.
 */
import { type CareState, rebase, type Transition } from '@caromagotchi/rules/care';
import type { Batch, Store } from '../../store/store';
import { advanceTo, type Carogotchi, listAllCarogotchis, updateCarogotchi } from './carogotchis';
import { type Owner, transitionFact } from './transition-facts';

type CareBatch = Required<Batch>;

/**
 * Saves each Carogotchi as it is at `retiredAt`, with the changes of wellbeing that time had left.
 *
 * Nothing depends on it to be frozen: once its owner is retired, no command can change it. What
 * this did not see, or could not save, is settled by `reactivationStatements`.
 */
export async function retirementStatements(
  store: Store,
  owner: Owner,
  retiredAt: number,
): Promise<CareBatch> {
  const found = await listAllCarogotchis(store, owner.memberId);
  return savingAll(found, owner, retiredAt, (carogotchi) => advanceTo(carogotchi, retiredAt));
}

/**
 * Settles each Carogotchi up to `retiredAt`, which changes nothing if retiring already did, and
 * then moves its instants by what the retirement has lasted, never less than 0.
 */
export async function reactivationStatements(
  store: Store,
  owner: Owner,
  { retiredAt, now }: { readonly retiredAt: number; readonly now: number },
): Promise<CareBatch> {
  const found = await listAllCarogotchis(store, owner.memberId);
  const away = Math.max(0, now - retiredAt);
  return savingAll(found, owner, now, (carogotchi) => {
    const { state, transitions } = advanceTo(carogotchi, retiredAt);
    return { state: rebase(state, away), transitions };
  });
}

/** Each one in the state that `change` gives, if nobody has changed it since it was read. */
function savingAll(
  carogotchis: readonly Carogotchi[],
  owner: Owner,
  recordedAt: number,
  change: (carogotchi: Carogotchi) => {
    readonly state: CareState;
    readonly transitions: readonly Transition[];
  },
): CareBatch {
  const changed = carogotchis.map((before) => ({ before, ...change(before) }));
  return {
    guards: changed.map(({ before: { id, version } }) => ({
      name: 'versionIs',
      table: 'carogotchis',
      id,
      version,
    })),
    statements: changed.map(({ before, state }) =>
      updateCarogotchi({ ...before, state, version: before.version + 1 }),
    ),
    facts: changed.flatMap(({ before, transitions }) =>
      transitions.map((transition) => transitionFact(transition, before, owner, recordedAt)),
    ),
  };
}
