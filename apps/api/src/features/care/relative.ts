/** What somebody does to the Carogotchi of another, for `social`, which saves it (AD-90, AD-91). */
import { care, speciesById } from '@caromagotchi/content/data';
import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
import {
  applyCare,
  availableHelps,
  type CareRefusal,
  type HelpKind,
  type ItemUse,
  type Transition,
} from '@caromagotchi/rules/care';
import type { Guard, NewFact, Statement } from '../../store/store';
import { advanceTo, updateCarogotchi, versionOf, viewOf } from './carogotchis';
import {
  advanceJudged,
  factsOf,
  type JudgedCarogotchi,
  type People,
  readJudged,
  type Services,
} from './command-parts';
import { transitionFacts } from './transition-facts';

export type RelativeCare =
  | { readonly ok: false; readonly reason: CareRefusal }
  | {
      readonly ok: true;
      /** Nobody has changed it since it was judged. Those of the Members are for whoever saves it. */
      readonly guard: Guard;
      /** The Carogotchi, with its `sick_help_count` and its next `version`. */
      readonly statements: readonly Statement[];
      /** What the fact of the interaction shares with the others of its batch. */
      readonly fact: ReturnType<typeof factsOf>;
      /** What time had left to save. They go before the fact of the interaction. */
      readonly pendingFacts: readonly NewFact[];
      /** `carogotchi.recovered`, if this heals it. After the fact of the interaction. */
      readonly ownFacts: readonly NewFact[];
      /** As it is left. Never with `actions`. */
      readonly carogotchi: CarogotchiView;
      /** What another help would get now. */
      readonly helps: ReturnType<typeof availableHelps>;
      /** Those of `pendingFacts` and `ownFacts`, in that order. */
      readonly transitions: readonly Transition[];
    };

/** What acts on the Carogotchi of another. A toy does not: it goes to its owner. */
export type RelativeUse =
  { readonly help: HelpKind } | { readonly item: Exclude<ItemUse, { kind: 'toy' }> };

const ACTION_OF = { food: 'feed', medicine: 'heal' } as const;

/**
 * Decides over the version that the policy judged, or the attempt starts again (D-E06-17). It saves
 * nothing and looks at no limit of the day.
 */
export async function planRelativeCare(
  services: Services,
  judged: JudgedCarogotchi,
  people: People,
  use: RelativeUse,
): Promise<RelativeCare> {
  const { now } = services;
  const { before, species, state, pending } = await advanceJudged(services, judged);
  const result =
    'item' in use
      ? applyCare(state, ACTION_OF[use.item.kind], { by: 'relative', now, ...use }, species, care)
      : applyCare(state, use.help, { by: 'relative', now, ...use }, species, care);
  if (!result.ok) {
    if (result.reason === 'wrong_item') throw new Error('The item is not for that action');
    return { ok: false, reason: result.reason };
  }

  const after = { ...before, state: result.state, version: before.version + 1 };
  return {
    ok: true,
    guard: versionOf(before),
    statements: [updateCarogotchi(after)],
    fact: factsOf(after, people, now),
    pendingFacts: transitionFacts(pending, after, people, now),
    ownFacts: transitionFacts(result.transitions, after, people, now),
    carogotchi: viewOf(after, advanceTo(after, now)),
    helps: availableHelps(after.state, now, species, care),
    transitions: [...pending, ...result.transitions],
  };
}

export interface RelativeLook {
  /** What the fact of the interaction shares with those of every command. */
  readonly fact: ReturnType<typeof factsOf>;
  /** As it is now, with what time has done and nobody has saved. Never with `actions`. */
  readonly carogotchi: CarogotchiView;
  /** What a help would get now. */
  readonly helps: ReturnType<typeof availableHelps>;
}

/**
 * The Carogotchi of another for what changes nothing of it: a toy, which goes to its owner, and an
 * Emote (D-E06-70). Of the version that the policy judged, or the attempt starts again. There is no
 * guard for its row, so whoever saves something needs only those of the Members (race 16).
 */
export async function lookAtRelative(
  { store, now }: Services,
  judged: JudgedCarogotchi,
  people: People,
): Promise<RelativeLook> {
  const found = await readJudged(store, judged);
  const advanced = advanceTo(found, now);
  return {
    fact: factsOf(found, people, now),
    carogotchi: viewOf(found, advanced),
    helps: availableHelps(advanced.state, now, speciesById(found.speciesId), care),
  };
}
