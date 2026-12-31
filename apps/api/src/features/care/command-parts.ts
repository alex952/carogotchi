/** What the commands on a Carogotchi share: what they are given, how they refuse and how they save. */

import { findItem, speciesById } from '@caromagotchi/content/data';
import type { StateChangedDetails, StateChangedReason } from '@caromagotchi/contracts/carogotchi';
import type { ValidationFailedDetails } from '@caromagotchi/contracts/errors';
import { type ReceiptKey, receiptStatement } from '../../store/receipts';
import { type Batch, RetryableStoreError, type Store } from '../../store/store';
import { ApiError } from '../api-error';
import { quantityOf } from '../items/items';
import { type Use, useCommand } from '../usage/daily-usage';
import { advanceTo, type Carogotchi, findCarogotchi } from './carogotchis';
import type { Owner } from './transition-facts';

export interface Services {
  readonly store: Store;
  readonly now: number;
  readonly receipt?: ReceiptKey;
}

/** For the commands that draw something. */
export interface DrawingServices extends Services {
  readonly seed: number;
}

/** The Carogotchi that `authorise` judged. */
export interface JudgedCarogotchi {
  readonly id: string;
  readonly version: number;
}

export const refused = (reason: StateChangedReason) =>
  new ApiError('state_changed', { reason } satisfies StateChangedDetails);

/**
 * The profile that the screen shows, `shownId`, is that of the session. Another tab may have entered
 * with another one, and the person believes that they act as the first.
 */
export function requireProfile({ memberId }: Pick<Owner, 'memberId'>, shownId: string): void {
  if (memberId !== shownId) throw new ApiError('forbidden');
}

/** An item that is not for that action, that is retired or that does not exist (D-E04-30). */
export const invalidItem = () =>
  new ApiError('validation_failed', { fields: ['itemId'] } satisfies ValidationFailedDetails);

export function itemInUse(itemId: string) {
  const item = findItem(itemId);
  if (!item || item.retired) throw invalidItem();
  return item;
}

/** The guard of `spend` repeats it inside the batch. */
export async function requireUnit(
  { store }: Services,
  { memberId }: Owner,
  itemId: string | undefined,
): Promise<void> {
  if (itemId !== undefined && (await quantityOf(store, memberId, itemId)) === 0) {
    throw refused('no_item');
  }
}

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

/**
 * Adds what every command of the game saves: who acts, the use that it is given and the receipt. Of
 * the Members it only guards who acts: on the Carogotchi of another, the batch brings the
 * `memberActive` of its owner, because retiring them may not touch the Carogotchi (D-E02-27).
 */
export async function save(
  { store, now, receipt }: Services,
  { memberId }: Owner,
  use: Use,
  status: 200 | 201,
  body: object,
  { guards, statements, facts }: Batch,
): Promise<void> {
  await store.commitBatch({
    guards: [{ name: 'memberActive', memberId }, ...guards, use.guard],
    statements: [...statements, use.statement, receiptStatement({ receipt, now }, status, body)],
    facts,
  });
}

/** `save` for somebody with their own, with one of their game commands of the day. */
export async function commit(
  services: Services,
  owner: Owner,
  status: 200 | 201,
  body: object,
  batch: Batch,
): Promise<void> {
  const use = await useCommand(services.store, owner.memberId, services.now);
  await save(services, owner, use, status, body, batch);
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
