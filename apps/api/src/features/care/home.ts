/**
 * Who is at home and who rests (AD-70, AD-71). Whether there is room, or somebody left, is a count of
 * several rows: each batch repeats it with its guard and writes the Member, which is the row that two
 * of these commands have in common (AD-75).
 */

import { care, clan, speciesById } from '@caromagotchi/content/data';
import type { CarogotchiResponse } from '@caromagotchi/contracts/carogotchi';
import { comeHome as bringHome, rest as sendToRest } from '@caromagotchi/rules/care';
import type { Guard } from '../../store/store';
import { newFact } from '../activity/facts';
import { bumpMember } from '../clan/member-version';
import { deliverEgg, speciesOfPendingEgg } from '../grants/grants';
import {
  arrivingEgg,
  type Carogotchi,
  insertCarogotchi,
  stagesAtHome,
  updateCarogotchi,
  versionOf,
  viewForOwner,
} from './carogotchis';
import {
  alone,
  commit,
  factsOf,
  type JudgedCarogotchi,
  readJudged,
  refused,
  type Services,
} from './command-parts';
import { type Owner, transitionFacts } from './transition-facts';

/** Counted before the batch, so the one that leaves is one of them. */
const NON_EGGS_TO_REST = 2;

/** Sends an adult to rest, while somebody who is not an egg stays at home. */
export async function rest(
  services: Services,
  owner: Owner,
  judged: JudgedCarogotchi,
): Promise<CarogotchiResponse> {
  const { store, now } = services;
  const { memberId } = owner;
  const before = await readJudged(store, judged);
  const result = sendToRest(before.state, now, speciesById(before.speciesId), care);
  if (!result.ok) throw refused(result.reason);
  const nonEggs = (await stagesAtHome(store, memberId)).filter((stage) => stage !== 'egg');
  if (nonEggs.length < NON_EGGS_TO_REST) throw refused('last_at_home');

  const after = { ...before, state: result.state, version: before.version + 1 };
  return save(services, owner, before, after, {
    guard: { name: 'nonEggAtHomeAtLeast', memberId, min: NON_EGGS_TO_REST },
    facts: transitionFacts(result.transitions, after, alone(owner), now),
  });
}

/** Brings home one that rests, while there is room: eggs take it too. */
export async function comeHome(
  services: Services,
  owner: Owner,
  judged: JudgedCarogotchi,
): Promise<CarogotchiResponse> {
  const { store, now } = services;
  const before = await readJudged(store, judged);
  const result = bringHome(before.state, now);
  if (!result.ok) throw refused(result.reason);
  const guard = await placeAtHome(services, owner);

  const after = { ...before, state: result.state, version: before.version + 1 };
  return save(services, owner, before, after, { guard, facts: [] });
}

/**
 * Brings home, as a new egg, one that waits, while there is room. The grant is one that `authorise`
 * found to be of this Member; whether it still waits is for this to say.
 */
export async function claim(
  services: Services,
  owner: Owner,
  grantId: string,
): Promise<CarogotchiResponse> {
  const { store, now } = services;
  const { memberId } = owner;
  const speciesId = await speciesOfPendingEgg(store, grantId);
  if (speciesId === undefined) throw refused('already_claimed');
  const place = await placeAtHome(services, owner);

  const egg = arrivingEgg(memberId, speciesId, now);
  const delivery = deliverEgg(grantId, egg.id, now);
  const body = { serverNow: now, carogotchi: viewForOwner(egg, now) };
  await commit(services, owner, 201, body, {
    guards: [delivery.guard, place],
    statements: [insertCarogotchi(egg, now), delivery.statement, bumpMember(memberId)],
    facts: [
      newFact({ ...factsOf(egg, alone(owner), now), type: 'carogotchi.adopted', payload: {} }),
    ],
  });
  return body;
}

/** There is one now, and the guard says it again inside the batch, which must write the Member. */
async function placeAtHome({ store }: Services, { memberId }: Owner): Promise<Guard> {
  const max = clan.homeMax;
  if ((await stagesAtHome(store, memberId)).length >= max) throw refused('home_full');
  return { name: 'carogotchisAtHomeBelow', memberId, max };
}

async function save(
  services: Services,
  owner: Owner,
  before: Carogotchi,
  after: Carogotchi,
  { guard, facts }: { readonly guard: Guard; readonly facts: ReturnType<typeof transitionFacts> },
): Promise<CarogotchiResponse> {
  const { now } = services;
  const body = { serverNow: now, carogotchi: viewForOwner(after, now) };
  await commit(services, owner, 200, body, {
    guards: [versionOf(before), guard],
    statements: [updateCarogotchi(after), bumpMember(owner.memberId)],
    facts,
  });
  return body;
}
