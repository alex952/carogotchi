/** The Muro. It puts together what other modules read, and none of them imports it (AD-117). */
import { idSchema } from '@caromagotchi/contracts/clan';
import {
  SICK_TYPE,
  WALL_DAYS,
  WALL_PAGE,
  type WallEntry,
  type WallQuery,
  type WallResponse,
  wallPayloadSchemas,
} from '@caromagotchi/contracts/wall';
import { transitionId } from '@caromagotchi/rules/care';
import { shiftDay } from '@caromagotchi/rules/streak';
import type { Store } from '../../store/store';
import { clanDay, startOfClanDay } from '../activity/clan-day';
import {
  findWallInstant,
  listSickFacts,
  listWallFacts,
  newestFirst,
  type SickFact,
  type WallFact,
  type WallPlace,
} from '../activity/wall-facts';
import { invalidInput } from '../api-error';
import type { Services } from '../care/command-parts';
import { type ClanCarogotchi, listClanCarogotchis, readWallCarogotchis } from '../care/queries';
import type { Owner } from '../care/transition-facts';
import { describeMembers, listRoster } from '../clan/roster';

/** A page of the Muro for `reader`, whose Family is that of `scope` `family`. It never writes. */
export async function readWall(
  { store, now }: Services,
  reader: Owner,
  { scope, cursor }: WallQuery,
): Promise<WallResponse> {
  const ofFamily = scope === 'family';
  const today = clanDay(now);
  const days = Array.from({ length: WALL_DAYS }, (_, ago) => shiftDay(today, -ago));
  const since = startOfClanDay(shiftDay(today, 1 - WALL_DAYS));

  // The Carogotchis before the Activity: a sickness that a command saves between both is then seen
  // twice, with the same id. The other way round it would not be seen at all.
  const [visible, roster, after] = await Promise.all([
    listClanCarogotchis(store, now),
    ofFamily ? listRoster(store) : [],
    cursor === undefined ? null : placeOf(store, cursor),
  ]);
  const [facts, sickFacts] = await Promise.all([
    listWallFacts(store, {
      ...(ofFamily && { familyId: reader.familyId }),
      since,
      after,
      limit: WALL_PAGE + 1,
    }),
    listSickFacts(store, days),
  ]);

  const family = roster.find(({ id }) => id === reader.familyId)?.members.map(({ id }) => id) ?? [];
  const inScope = ofFamily ? visible.filter(({ ownerId }) => family.includes(ownerId)) : visible;
  const sick = sicknessesOf(inScope, sickFacts).filter(
    (one) => one.occurredAt >= since && (after === null || newestFirst(after, one) < 0),
  );
  const found = [...facts, ...sick].sort(newestFirst);
  const page = found.slice(0, WALL_PAGE);
  return {
    serverNow: now,
    memberId: reader.memberId,
    today,
    entries: await entriesOf(store, page, visible, reader),
    nextCursor: found.length > WALL_PAGE ? (page.at(-1)?.id ?? null) : null,
  };
}

/** That of a sickness says its own place, also once it is healed and its entry is gone. */
async function placeOf(store: Store, cursor: string): Promise<WallPlace> {
  const occurredAt = sickInstantOf(cursor) ?? (await findWallInstant(store, cursor));
  if (occurredAt === null) throw invalidInput('cursor');
  return { occurredAt, id: cursor };
}

/** The instant in an id of `transitionId`; null if it is not that of a sickness. */
export function sickInstantOf(id: string): number | null {
  const [type, carogotchiId, digits = '', ...rest] = id.split(':');
  const isSickness =
    type === SICK_TYPE && idSchema.safeParse(carogotchiId).success && rest.length === 0;
  const instant = Number(digits);
  return isSickness && /^\d+$/.test(digits) && Number.isSafeInteger(instant) ? instant : null;
}

/**
 * One for each of those that are sick now: the change that nobody has saved yet or, if there is none,
 * the latest one saved (D-E08-16). One that has neither has no entry.
 */
function sicknessesOf(carogotchis: readonly ClanCarogotchi[], saved: readonly SickFact[]) {
  const latest = new Map(
    [...saved]
      .sort(newestFirst)
      .reverse()
      .map((fact) => [fact.carogotchiId, fact]),
  );
  return carogotchis.flatMap(({ ownerId, mini, pendingTransitions }): SickFact[] => {
    if (mini.wellbeing !== 'sick') return [];
    const pending = pendingTransitions.findLast(({ type }) => type === SICK_TYPE);
    if (!pending) {
      const stored = latest.get(mini.id);
      return stored ? [stored] : [];
    }
    const { occurredAt } = pending;
    return [
      {
        id: transitionId(mini.id, pending),
        type: SICK_TYPE,
        carogotchiId: mini.id,
        ownerMemberId: ownerId,
        clanDay: clanDay(occurredAt),
        occurredAt,
      },
    ];
  });
}

/** With the names of now, also of who is retired and of one that rests (AD-20). */
async function entriesOf(
  store: Store,
  page: readonly (WallFact | SickFact)[],
  visible: readonly ClanCarogotchi[],
  { memberId }: Owner,
): Promise<WallEntry[]> {
  const told = page.map((one) => ({ ...one, ...whoIsIn(one) }));
  const [members, carogotchis] = await Promise.all([
    describeMembers(store, idsOf(told.flatMap((one) => [one.actorMemberId, one.ownerMemberId]))),
    readWallCarogotchis(
      store,
      idsOf(told.flatMap((one) => [one.carogotchiId, one.otherCarogotchiId])),
    ),
  ]);
  const visitable = new Set(
    visible.filter(({ ownerId }) => ownerId !== memberId).map(({ mini }) => mini.id),
  );
  const named = <Named>(names: ReadonlyMap<string, Named>, id: string | null) =>
    (id !== null && names.get(id)) || null;
  return told.map((one) => ({
    id: one.id,
    type: one.type,
    clanDay: one.clanDay,
    actor: named(members, one.actorMemberId),
    carogotchi: named(carogotchis, one.carogotchiId),
    other: named(carogotchis, one.otherCarogotchiId),
    owner: named(members, one.ownerMemberId),
    detail: one.detail,
    visitable: one.carogotchiId !== null && visitable.has(one.carogotchiId),
  }));
}

/** What an entry says besides its owner, still by id. */
function whoIsIn(
  one: WallFact | SickFact,
): Pick<WallFact, 'actorMemberId' | 'carogotchiId' | 'otherCarogotchiId'> &
  Pick<WallEntry, 'detail'> {
  const { carogotchiId } = one;
  if (one.type === SICK_TYPE) {
    return { actorMemberId: null, carogotchiId, otherCarogotchiId: null, detail: {} };
  }
  const { type, origin, payload, actorMemberId, otherCarogotchiId } = one;
  // The fact of an egg of friendship has the friend as its actor, whom nobody is told of, nor of which
  // two it came (D-E08-13).
  const isOfFriendship = type === 'egg.granted' && origin === 'friendship';
  return {
    ...(isOfFriendship
      ? { actorMemberId: null, carogotchiId: null, otherCarogotchiId: null }
      : { actorMemberId, carogotchiId, otherCarogotchiId }),
    detail: {
      ...(origin !== null && { origin }),
      ...wallPayloadSchemas[type].safeParse(payload).data,
    },
  };
}

const idsOf = (ids: readonly (string | null)[]): string[] => [
  ...new Set(ids.filter((id) => id !== null)),
];
