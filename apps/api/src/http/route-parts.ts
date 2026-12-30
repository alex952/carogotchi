/** What the files of routes share. */
import type { JudgedCarogotchi } from '../features/care/command-parts';
import type { Owner } from '../features/care/transition-facts';
import { ApiError } from './errors';
import type { Route } from './pipeline';
import type { Actor, Resource } from './policy';

/** Infers the input of the handler from the schema beside it; the table forgets both. */
export const route = <Input, Reserved>(definition: Route<Input, Reserved>): Route => definition;

// The policy has already refused whoever lacks these; the checks give the compiler its proof.

export function memberOf(actor: Actor) {
  if (actor.kind !== 'member') throw new ApiError('unauthenticated');
  return actor;
}

export function ownerOf({ memberId, familyId }: Resource): Owner {
  if (!memberId || !familyId) throw new ApiError('not_found');
  return { memberId, familyId };
}

export function judged({ carogotchiId, version }: Resource): JudgedCarogotchi {
  if (!carogotchiId || version === undefined) throw new ApiError('not_found');
  return { id: carogotchiId, version };
}
