/** «Mientras no estabas». As the Muro, it puts together what other modules read (AD-117). */
import { limits } from '@caromagotchi/content/data';
import {
  type DateRow,
  type MarkSeenRequest,
  type PersonRow,
  WHILE_AWAY_COUNTS,
  WHILE_AWAY_FACTS,
  WHILE_AWAY_ROWS,
  type WhileAwayCounts,
  type WhileAwayResponse,
  type WhileAwayType,
  whileAwayPayloadSchemas,
} from '@caromagotchi/contracts/wall';
import { shiftDay } from '@caromagotchi/rules/streak';
import { clanDay, startOfClanDay } from '../activity/clan-day';
import {
  advanceMark,
  hasReceivedUpTo,
  listReceivedFacts,
  type ReceivedFact,
  readMark,
} from '../activity/seen';
import { invalidInput } from '../api-error';
import { requireProfile, type Services } from '../care/command-parts';
import { type ClanCarogotchi, listClanCarogotchis } from '../care/queries';
import type { Owner } from '../care/transition-facts';
import { describeMembers } from '../clan/roster';
import { friendshipEggKey, listPendingEggKeys } from '../grants/grants';
import { dailyUsage } from '../usage/daily-usage';

/** What the facts say by themselves: the names, the eggs that still wait and the uses are read apart. */
export interface WhileAwaySummary extends Pick<WhileAwayResponse, 'upToSeq' | 'more' | 'dates'> {
  readonly people: readonly (Omit<PersonRow, 'member'> & { readonly memberId: string })[];
  /** Those whose date is among the facts, by `friendshipEggKey` and in the order of their facts. */
  readonly eggs: readonly {
    readonly key: string;
    readonly ownCarogotchiId: string;
    readonly otherCarogotchiId: string;
  }[];
  /** The ids of those that somebody gave something to. */
  readonly gifted: ReadonlySet<string>;
}

/**
 * Pure. `facts` are those of `listReceivedFacts` over `mark`, in their order, and `visible` those of
 * `listClanCarogotchis`, in theirs.
 */
export function summariseWhileAway(
  facts: readonly ReceivedFact[],
  visible: readonly ClanCarogotchi[],
  memberId: string,
  mark: number,
): WhileAwaySummary {
  const interactions = facts.filter(isInteraction);
  const people = peopleOf(interactions, visible);
  return {
    upToSeq: facts.at(-1)?.seq ?? mark,
    people: people.slice(0, WHILE_AWAY_ROWS),
    more: people.length > WHILE_AWAY_ROWS,
    dates: datesOf(interactions, visible).slice(-WHILE_AWAY_ROWS),
    eggs: eggsOf(facts, memberId),
    gifted: new Set(
      interactions.flatMap(({ type, carogotchiId }) =>
        type === 'interaction.gift' && carogotchiId !== null ? [carogotchiId] : [],
      ),
    ),
  };
}

type Interaction = ReceivedFact & { readonly type: WhileAwayType };

const isInteraction = (fact: ReceivedFact): fact is Interaction => fact.type !== 'egg.granted';

/** Everybody who did something, from whoever did the last thing. The friend of an egg is not one. */
function peopleOf(
  interactions: readonly Interaction[],
  visible: readonly ClanCarogotchi[],
): WhileAwaySummary['people'] {
  const byPerson = new Map<string, [Interaction, ...Interaction[]]>();
  // From the last one: that is the order of the people, and the first of each is their latest.
  for (const fact of interactions.toReversed()) {
    const theirs = byPerson.get(fact.actorMemberId);
    if (theirs) theirs.push(fact);
    else byPerson.set(fact.actorMemberId, [fact]);
  }
  return [...byPerson].map(([memberId, theirs]) => {
    const counts: WhileAwayCounts = { visit: 0, help: 0, gift: 0, date: 0, emote: 0 };
    for (const { type } of theirs) counts[WHILE_AWAY_COUNTS[type]] += 1;
    const dated = theirs.find(({ type }) => type === 'interaction.date')?.otherCarogotchiId;
    const replyTo =
      visible.find(({ mini }) => mini.id === dated) ??
      visible.find(({ ownerId }) => ownerId === memberId);
    return { memberId, counts, clanDay: theirs[0].clanDay, replyTo: replyTo?.mini.id ?? null };
  });
}

/** Those that can be shown: both are seen, and their hearts can be read. */
function datesOf(
  interactions: readonly Interaction[],
  visible: readonly ClanCarogotchi[],
): readonly DateRow[] {
  const minis = minisOf(visible);
  return interactions.flatMap(({ type, carogotchiId, otherCarogotchiId, clanDay, payload }) => {
    if (type !== 'interaction.date') return [];
    const own = minis.get(carogotchiId);
    const other = minis.get(otherCarogotchiId);
    const read = whileAwayPayloadSchemas[type].safeParse(payload);
    return own && other && read.success ? [{ own, other, level: read.data.level, clanDay }] : [];
  });
}

/**
 * Those that a date of somebody else gave. Whoever had the date saw their egg then, and among the facts
 * there is none of a date of one's own (D-E08-21).
 */
function eggsOf(facts: readonly ReceivedFact[], memberId: string): WhileAwaySummary['eggs'] {
  return facts.flatMap(({ type, occurredAt, payload }) => {
    if (type !== 'egg.granted') return [];
    const read = whileAwayPayloadSchemas[type].safeParse(payload);
    if (!read.success) return [];
    const { friendshipId, milestone, ownCarogotchiId, otherCarogotchiId } = read.data;
    const hasItsDate = facts.some(
      (fact) =>
        fact.type === 'interaction.date' &&
        fact.occurredAt === occurredAt &&
        fact.carogotchiId === ownCarogotchiId &&
        fact.otherCarogotchiId === otherCarogotchiId,
    );
    const key = friendshipEggKey(friendshipId, milestone, memberId);
    return hasItsDate ? [{ key, ownCarogotchiId, otherCarogotchiId }] : [];
  });
}

const minisOf = (visible: readonly ClanCarogotchi[]) =>
  new Map<string | null, ClanCarogotchi['mini']>(visible.map(({ mini }) => [mini.id, mini]));

/** For `reader`, about their own. It never writes. */
export async function readWhileAway(
  { store, now }: Services,
  { memberId }: Owner,
): Promise<WhileAwayResponse> {
  const today = clanDay(now);
  const mark = await readMark(store, memberId);
  // The facts before what they speak of. The other way round, a date saved in between would be told
  // without its egg or without its Carogotchi, and the mark would then leave it behind for ever.
  const facts = await listReceivedFacts(store, memberId, { after: mark, limit: WHILE_AWAY_FACTS });
  const [visible, waiting, used] = await Promise.all([
    listClanCarogotchis(store, now),
    listPendingEggKeys(store, memberId),
    dailyUsage(store, memberId, today),
  ]);
  const { upToSeq, people, more, dates, eggs, gifted } = summariseWhileAway(
    facts,
    visible,
    memberId,
    mark,
  );
  const members = await describeMembers(
    store,
    people.map((person) => person.memberId),
  );
  const minis = minisOf(visible);
  const grants = new Map(waiting.map((egg) => [egg.key, egg]));
  return {
    serverNow: now,
    memberId,
    today,
    nextDayAt: startOfClanDay(shiftDay(today, 1)),
    upToSeq,
    eggs: eggs.flatMap(({ key, ownCarogotchiId, otherCarogotchiId }) => {
      const grant = grants.get(key);
      if (!grant) return [];
      return [
        {
          grantId: grant.grantId,
          speciesId: grant.speciesId,
          own: minis.get(ownCarogotchiId) ?? null,
          other: minis.get(otherCarogotchiId) ?? null,
        },
      ];
    }),
    people: people.flatMap(({ memberId: id, ...did }): PersonRow[] => {
      const member = members.get(id);
      return member ? [{ member, ...did }] : [];
    }),
    more,
    dates: [...dates],
    carogotchis: visible
      .filter(({ ownerId }) => ownerId === memberId)
      .map(({ mini }) => ({ ...mini, gifted: gifted.has(mini.id) })),
    emotes: { used: used.emote, max: limits.emote },
  };
}

/**
 * Moves the mark of `actor` up to there, or leaves it if it is already further. Repeating it changes
 * nothing, so it leaves no receipt.
 */
export async function markSeen(
  { store }: Services,
  actor: Owner,
  { memberId, upToSeq }: MarkSeenRequest,
): Promise<Record<string, never>> {
  requireProfile(actor, memberId);
  // Not over the last `seq` of the Clan, nor of one's own: both say how much the others do (R379).
  const isPossible =
    upToSeq <= (await readMark(store, memberId)) ||
    (await hasReceivedUpTo(store, memberId, upToSeq));
  if (!isPossible) throw invalidInput('upToSeq');
  await store.commitBatch({
    guards: [{ name: 'memberActive', memberId }],
    statements: advanceMark(memberId, upToSeq),
  });
  return {};
}
