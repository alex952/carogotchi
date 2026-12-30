import {
  type ActivityPayload,
  type ActivityType,
  activityPayloadSchemas,
  type Origin,
} from '@caromagotchi/contracts/activity';
import type { NewFact } from '../../store/store';
import { clanDay } from './clan-day';

/** A Member and the Family they were in: a fact keeps both, whatever changes later. */
interface Person {
  readonly memberId: string;
  readonly familyId: string;
}

export interface FactInput<Type extends ActivityType> {
  readonly type: Type;
  readonly payload: ActivityPayload<Type>;
  /** Absent when nobody acted: the wellbeing changed because time passed. */
  readonly actor?: Person;
  readonly owner: Person;
  /** Null only in an egg that waits: there is no Carogotchi yet. Always said. */
  readonly carogotchiId: string | null;
  /** The one that went to a date with it. Absent in everything else. */
  readonly otherCarogotchiId?: string;
  readonly origin?: Origin;
  /**
   * `max(now, last_updated_at)` for what a command does, so that it is never dated before what the
   * Carogotchi has already lived. The exact minute for a change of wellbeing.
   */
  readonly occurredAt: number;
  /** The `now` of the request. */
  readonly recordedAt: number;
  /** That of `transitionId` for a change of wellbeing; a new one otherwise. */
  readonly id?: string;
}

/** The only way to build a fact. It throws if the payload is not that of its type. */
export function newFact<Type extends ActivityType>({
  type,
  payload,
  actor,
  owner,
  carogotchiId,
  otherCarogotchiId,
  origin,
  occurredAt,
  recordedAt,
  id = crypto.randomUUID(),
}: FactInput<Type>): NewFact {
  return {
    id,
    type,
    actorMemberId: actor?.memberId ?? null,
    actorFamilyId: actor?.familyId ?? null,
    carogotchiId,
    otherCarogotchiId: otherCarogotchiId ?? null,
    ownerMemberId: owner.memberId,
    ownerFamilyId: owner.familyId,
    origin: origin ?? null,
    clanDay: clanDay(occurredAt),
    occurredAt,
    recordedAt,
    payload: activityPayloadSchemas[type].parse(payload),
  };
}
