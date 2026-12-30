/** What the commands on a Carogotchi share: what they are given, how they refuse and how they save. */

import { speciesById } from '@caromagotchi/content/data';
import type { StateChangedDetails, StateChangedReason } from '@caromagotchi/contracts/carogotchi';
import { type ReceiptKey, receiptStatement } from '../../store/receipts';
import { type Batch, RetryableStoreError, type Store } from '../../store/store';
import { ApiError } from '../api-error';
import { useCommand } from '../usage/daily-usage';
import { advanceTo, type Carogotchi, findCarogotchi } from './carogotchis';
import type { Owner } from './transition-facts';

export interface Services {
  readonly store: Store;
  readonly now: number;
  readonly receipt?: ReceiptKey;
}

/** The Carogotchi that `authorise` judged. */
export interface JudgedCarogotchi {
  readonly id: string;
  readonly version: number;
}

export const refused = (reason: StateChangedReason) =>
  new ApiError('state_changed', { reason } satisfies StateChangedDetails);

/** The same version that was authorised, or the attempt starts again. */
export async function readJudged(
  store: Store,
  { id, version }: JudgedCarogotchi,
): Promise<Carogotchi> {
  const found = await findCarogotchi(store, id);
  if (found?.version !== version) throw new RetryableStoreError('The Carogotchi has changed');
  return found;
}

/** That one, with what time has done to it since its last command. */
export async function advanceJudged({ store, now }: Services, judged: JudgedCarogotchi) {
  const before = await readJudged(store, judged);
  const { state, transitions } = advanceTo(before, now);
  return { before, species: speciesById(before.speciesId), state, pending: transitions };
}

/** Adds what every command of the game saves: who acts, the use of the day and the receipt. */
export async function commit(
  { store, now, receipt }: Services,
  { memberId }: Owner,
  status: 200 | 201,
  body: object,
  { guards, statements, facts }: Batch,
): Promise<void> {
  const use = await useCommand(store, memberId, now);
  await store.commitBatch({
    guards: [{ name: 'memberActive', memberId }, ...guards, use.guard],
    statements: [...statements, use.statement, receiptStatement({ receipt, now }, status, body)],
    facts,
  });
}

/** Who does it and whose Carogotchi it is. */
export interface People {
  readonly actor: Owner;
  readonly owner: Owner;
}

/** Somebody with their own. */
export const alone = (owner: Owner): People => ({ actor: owner, owner });

/** What the facts of one command share. They are never dated before what it has already lived. */
export const factsOf = ({ id, state }: Carogotchi, { actor, owner }: People, now: number) => ({
  carogotchiId: id,
  actor,
  owner,
  occurredAt: Math.max(now, state.lastUpdatedAt),
  recordedAt: now,
});
