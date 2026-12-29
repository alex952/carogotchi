/** What a Member does with a Carogotchi. The rules decide; this reads and saves. */

import { care, clan, findItem, speciesById } from '@caromagotchi/content/data';
import type {
  AdoptRequest,
  CareAction,
  CareRequest,
  CareResponse,
  CarogotchiResponse,
  GrantingCarogotchiResponse,
  HatchRequest,
  MyCarogotchis,
  RenameCarogotchiRequest,
  StateChangedDetails,
  StateChangedReason,
} from '@caromagotchi/contracts/carogotchi';
import type { Role } from '@caromagotchi/contracts/clan';
import type { ValidationFailedDetails } from '@caromagotchi/contracts/errors';
import { type ItemGrantReason, itemActionSchema } from '@caromagotchi/contracts/items';
import {
  applyCare,
  evolve as evolveBaby,
  hatch as hatchEgg,
  newEgg,
} from '@caromagotchi/rules/care';
import { type ReceiptKey, receiptStatement } from '../../store/receipts';
import { type Batch, RetryableStoreError, type Store } from '../../store/store';
import { newFact } from '../activity/facts';
import { ApiError } from '../api-error';
import type { AccessTokens } from '../clan/access';
import { bumpMember } from '../clan/member-version';
import { passOfSession, recordSecurityEvent } from '../clan/security-log';
import { grantAdoption, hasAdopted } from '../grants/grants';
import { dueItemGrants, type ItemGrants, quantityOf, spend } from '../items/items';
import { useCommand } from '../usage/daily-usage';
import {
  advanceTo,
  type Carogotchi,
  findCarogotchi,
  insertCarogotchi,
  listVisibleCarogotchis,
  renameStatement,
  updateCarogotchi,
  versionOf,
  viewForOwner,
  viewOf,
} from './carogotchis';
import { type Owner, transitionFacts } from './transition-facts';

interface Services {
  readonly store: Store;
  readonly now: number;
  readonly receipt?: ReceiptKey;
}

/** For the commands that draw something. */
interface DrawingServices extends Services {
  readonly seed: number;
}

/** The Carogotchi that `authorise` judged. */
export interface JudgedCarogotchi {
  readonly id: string;
  readonly version: number;
}

export async function listMine({ store, now }: Services, memberId: string): Promise<MyCarogotchis> {
  const [adopted, carogotchis] = await Promise.all([
    hasAdopted(store, memberId),
    listVisibleCarogotchis(store, memberId),
  ]);
  return {
    serverNow: now,
    memberId,
    canAdopt: !adopted,
    carogotchis: carogotchis.map((carogotchi) => viewForOwner(carogotchi, now)),
  };
}

export async function adopt(
  services: DrawingServices,
  owner: Owner,
  { memberId }: AdoptRequest,
): Promise<CarogotchiResponse> {
  const { store, now, seed } = services;
  // Another tab entered with another profile: the person believes they adopt for the first one.
  if (memberId !== owner.memberId) throw new ApiError('forbidden');
  if (await hasAdopted(store, owner.memberId)) throw refused('already_adopted');

  const { adoptionSpeciesIds } = clan;
  const species = speciesById(adoptionSpeciesIds[seed % adoptionSpeciesIds.length] as string);
  const egg: Carogotchi = {
    id: crypto.randomUUID(),
    ownerId: owner.memberId,
    speciesId: species.id,
    name: null,
    state: newEgg(now, species),
    hatchedAt: null,
    evolvedAt: null,
    version: 1,
  };
  const body = { serverNow: now, carogotchi: viewForOwner(egg, now) };
  const fact = factsOf(egg, owner, now);
  await commit(services, owner, 201, body, {
    guards: [],
    // The grant and the facts refer to the egg, so it goes first.
    statements: [
      insertCarogotchi(egg, now),
      grantAdoption(owner.memberId, egg, now),
      bumpMember(owner.memberId),
    ],
    facts: [
      newFact({
        ...fact,
        type: 'egg.granted',
        origin: species.origin,
        payload: { speciesId: species.id, reason: 'adoption' },
      }),
      newFact({ ...fact, type: 'carogotchi.adopted', payload: {} }),
    ],
  });
  return body;
}

export async function takeCare(
  services: DrawingServices,
  owner: Owner,
  judged: JudgedCarogotchi,
  { action, itemId }: CareRequest,
): Promise<CareResponse> {
  const { now } = services;
  const { before, species, state, pending } = await advanceJudged(services, judged);
  const item = itemId === undefined ? undefined : itemInUse(itemId);
  const result = applyCare(state, action, { by: 'owner', now, item }, species, care);
  // Having none left is told before the reason of the rule, and after an item that does not fit.
  if (!result.ok) {
    if (result.reason === 'wrong_item') throw invalidItem();
    await requireUnit(services, owner, itemId);
    throw refused(result.reason);
  }
  await requireUnit(services, owner, itemId);

  const after = { ...before, state: result.state, version: before.version + 1 };
  const won = await winItems(services, owner, after, occasionsOf(action));
  const body = {
    serverNow: now,
    carogotchi: viewForOwner(after, now),
    transitions: [...pending, ...result.transitions],
    granted: [...won.granted],
  };
  const fact = factsOf(after, owner, now);
  await commit(services, owner, 200, body, {
    ...saved(before, after, won, itemId === undefined ? undefined : spend(owner.memberId, itemId)),
    facts: [
      ...transitionFacts(pending, after, owner, now),
      // Waking it up is not taking care of it.
      ...(action === 'wake'
        ? []
        : [
            newFact({
              ...fact,
              type: 'care.performed',
              payload: { action, ...(itemId !== undefined && { itemId }) },
            }),
          ]),
      ...transitionFacts(result.transitions, after, owner, now),
      ...(itemId === undefined
        ? []
        : [
            newFact({
              ...fact,
              type: 'item.used',
              payload: { itemId, action: itemActionSchema.parse(action) },
            }),
          ]),
      ...won.facts,
    ],
  });
  return body;
}

export async function hatch(
  services: DrawingServices,
  owner: Owner,
  judged: JudgedCarogotchi,
  { name }: HatchRequest,
): Promise<GrantingCarogotchiResponse> {
  const { now } = services;
  const { before, species, state, pending } = await advanceJudged(services, judged);
  const result = hatchEgg(state, now, species, care);
  if (!result.ok) throw refused(result.reason);

  const after = {
    ...before,
    name,
    state: result.state,
    hatchedAt: now,
    version: before.version + 1,
  };
  const won = await winItems(services, owner, after, ['hatch']);
  const body = {
    serverNow: now,
    carogotchi: viewForOwner(after, now),
    granted: [...won.granted],
  };
  await commit(services, owner, 200, body, {
    ...saved(before, after, won),
    facts: [
      ...transitionFacts(pending, after, owner, now),
      newFact({
        ...factsOf(after, owner, now),
        type: 'carogotchi.hatched',
        origin: species.origin,
        payload: { speciesId: species.id },
      }),
      ...won.facts,
    ],
  });
  return body;
}

/** Growing only counts while it is well, so it needs no other condition: also sad, sick or asleep. */
export async function evolve(
  services: DrawingServices,
  owner: Owner,
  judged: JudgedCarogotchi,
): Promise<GrantingCarogotchiResponse> {
  const { now } = services;
  const { before, species, state, pending } = await advanceJudged(services, judged);
  const result = evolveBaby(state, now, species, care);
  if (!result.ok) throw refused(result.reason);

  const after = { ...before, state: result.state, evolvedAt: now, version: before.version + 1 };
  const won = await winItems(services, owner, after, ['evolve']);
  const body = {
    serverNow: now,
    carogotchi: viewForOwner(after, now),
    granted: [...won.granted],
  };
  await commit(services, owner, 200, body, {
    ...saved(before, after, won),
    facts: [
      ...transitionFacts(pending, after, owner, now),
      newFact({ ...factsOf(after, owner, now), type: 'carogotchi.evolved', payload: {} }),
      ...won.facts,
    ],
  });
  return body;
}

/**
 * By its owner or, when it is that of another, by an administrator, which leaves a security event.
 * It neither advances what is saved nor leaves a fact.
 */
export async function rename(
  { store, now, tokens }: Services & { readonly tokens: AccessTokens },
  actor: { readonly memberId: string; readonly role: Role },
  owner: Owner,
  judged: JudgedCarogotchi,
  { memberId, name }: RenameCarogotchiRequest,
): Promise<CarogotchiResponse> {
  // As in `adopt`: another tab entered with another profile.
  if (memberId !== actor.memberId) throw new ApiError('forbidden');
  const isOwner = actor.memberId === owner.memberId;
  const before = await readJudged(store, judged);
  if (before.state.stage === 'egg') throw refused('egg');

  const answer = (carogotchi: Carogotchi): CarogotchiResponse => ({
    serverNow: now,
    carogotchi: isOwner
      ? viewForOwner(carogotchi, now)
      : viewOf(carogotchi, advanceTo(carogotchi, now)),
  });
  // Nothing is saved, so it is not a command of the day either.
  if (name === before.name) return answer(before);

  const use = await useCommand(store, actor.memberId, now);
  const { guards, statements } = isOwner
    ? { guards: [{ name: 'memberActive', memberId: actor.memberId } as const], statements: [] }
    : await administered(store, tokens, actor, owner, now);
  await store.commitBatch({
    guards: [...guards, versionOf(before), use.guard],
    statements: [renameStatement(before.id, name), use.statement, ...statements],
  });
  return answer({ ...before, name, version: before.version + 1 });
}

/** What the batch of an administrator adds: still being one, an owner who is active, the record. */
async function administered(
  store: Store,
  tokens: AccessTokens,
  { memberId, role }: { readonly memberId: string; readonly role: Role },
  owner: Owner,
  now: number,
): Promise<Pick<Batch, 'guards' | 'statements'>> {
  const devicePassId = await passOfSession(store, tokens);
  return {
    guards: [
      { name: 'memberActive', memberId, role },
      { name: 'memberActive', memberId: owner.memberId },
    ],
    statements: [recordSecurityEvent({ type: 'carogotchi_renamed', ...owner, devicePassId }, now)],
  };
}

const refused = (reason: StateChangedReason) =>
  new ApiError('state_changed', { reason } satisfies StateChangedDetails);

/** An item that is not for that action, that is retired or that does not exist (D-E04-30). */
const invalidItem = () =>
  new ApiError('validation_failed', { fields: ['itemId'] } satisfies ValidationFailedDetails);

function itemInUse(itemId: string) {
  const item = findItem(itemId);
  if (!item || item.retired) throw invalidItem();
  return item;
}

/** The guard of `spend` repeats it inside the batch. */
async function requireUnit(
  { store }: Services,
  { memberId }: Owner,
  itemId: string | undefined,
): Promise<void> {
  if (itemId !== undefined && (await quantityOf(store, memberId, itemId)) === 0) {
    throw refused('no_item');
  }
}

/** The same version that was authorised, or the attempt starts again. */
async function readJudged(store: Store, { id, version }: JudgedCarogotchi): Promise<Carogotchi> {
  const found = await findCarogotchi(store, id);
  if (found?.version !== version) throw new RetryableStoreError('The Carogotchi has changed');
  return found;
}

/** That one, with what time has done to it since its last command. */
async function advanceJudged({ store, now }: Services, judged: JudgedCarogotchi) {
  const before = await readJudged(store, judged);
  const { state, transitions } = advanceTo(before, now);
  return { before, species: speciesById(before.speciesId), state, pending: transitions };
}

/** Waking it up is not taking care of it. */
function occasionsOf(action: CareAction): readonly ItemGrantReason[] {
  if (action === 'wake') return [];
  return action === 'play' ? ['care_day', 'play_day'] : ['care_day'];
}

/** Only once the rules have accepted the command. What it gives goes in the batch of the command. */
const winItems = (
  { store, now, seed }: DrawingServices,
  owner: Owner,
  after: Carogotchi,
  reasons: readonly ItemGrantReason[],
): Promise<ItemGrants> =>
  dueItemGrants(store, {
    memberId: owner.memberId,
    familyId: owner.familyId,
    carogotchiId: after.id,
    reasons,
    seed,
    now,
    occurredAt: factsOf(after, owner, now).occurredAt,
  });

/** The unit that is spent goes before what is won: it had to be there already. */
const saved = (
  before: Carogotchi,
  after: Carogotchi,
  won: ItemGrants,
  spent?: ReturnType<typeof spend>,
) => ({
  guards: [versionOf(before), ...(spent ? [spent.guard] : [])],
  statements: [updateCarogotchi(after), ...(spent ? [spent.statement] : []), ...won.statements],
});

/** Adds what every command of the game saves: who acts, the use of the day and the receipt. */
async function commit(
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

/** What the facts of one command share. They are never dated before what it has already lived. */
const factsOf = ({ id, state }: Carogotchi, owner: Owner, now: number) => ({
  carogotchiId: id,
  actor: owner,
  owner,
  occurredAt: Math.max(now, state.lastUpdatedAt),
  recordedAt: now,
});
