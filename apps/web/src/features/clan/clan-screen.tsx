import type { Me } from '@caromagotchi/contracts/auth';
import type { ClanFamily, ClanView, Mini, NeedHelp } from '@caromagotchi/contracts/clan-view';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar, MeButton } from '../../app/avatar';
import { Button } from '../../app/button';
import { FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import { Screen } from '../../app/screen';
import { Shell, type Tab } from '../../app/shell';
import { holdTabs } from '../../app/tab-hold';
import { TOAST_MS } from '../../app/toast-queue';
import { useAction } from '../../app/use-action';
import { useAlive } from '../../app/use-alive';
import { useExpiry } from '../../app/use-expiry';
import { useRefresh } from '../../app/use-refresh';
import { useSettled } from '../../app/use-settled';
import { useToasts } from '../../app/use-toasts';
import { petText } from '../../scene/pet-text';
import { shownOf } from '../../scene/state';
import { PetThumb } from '../home/pet-thumb';
import { readClan, refreshClan } from './clan-api';

/**
 * How Clan opens: at its top, as it was left for a visit (D-E06-27) or without the one that was
 * being visited.
 */
export type ClanArrival = 'top' | 'card' | 'gone';

/** The card that opened the last visit, and where the page was. */
export interface ClanSpot {
  readonly memberId: string;
  readonly card: string;
  readonly y: number;
}

const NO_PET_YET = 'Aún sin Carogotchi';

interface ClanScreenProps {
  readonly me: Me;
  readonly tabs: readonly Tab[];
  /** What was last read of this Member, to show it at once. */
  readonly known: ClanView | undefined;
  /** Whoever keeps it drops an answer with an earlier `serverNow` than the one it has. */
  readonly onKnown: (answer: ClanView) => void;
  /** The Families and Members that this person has opened or closed, by id. */
  readonly unfolded: Map<string, boolean>;
  readonly arrival: ClanArrival;
  readonly spot: ClanSpot | undefined;
  /** `arrival` has been taken. */
  readonly onArrived: () => void;
  /** To «Yo». */
  readonly onMe: () => void;
  /** One of another Member: `card` says which of the cards was touched. */
  readonly onVisit: (id: string, card: string) => void;
  /** One of their own, which is seen in Casa. */
  readonly onOwn: (id: string) => void;
  /** The session in this browser is now of another profile. */
  readonly onSomebodyElse: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

/** «Clan», with the saved name of the Clan. */
export function ClanScreen({
  me,
  tabs,
  known,
  onKnown,
  unfolded,
  arrival,
  spot,
  onArrived,
  onMe,
  onVisit,
  onOwn,
  onSomebodyElse,
  onClosed,
}: ClanScreenProps) {
  const opening = useAction();
  /** What is open is kept outside: this renders the screen again. */
  const [, setFolds] = useState(0);
  const content = useRef<HTMLDivElement>(null);
  const needHelpId = useId();
  const familiesId = useId();
  /** As it opened: whoever keeps it forgets it at once. */
  const arrived = useRef(arrival).current;
  const settled = useSettled();
  const { told, toldKey, tell } = useToasts(
    !settled,
    arrived === 'gone' ? { said: { text: 'Ya no está' }, wins: [] } : undefined,
  );
  useExpiry(told, () => tell(), TOAST_MS);
  /** An answer can come when Clan is no longer on the screen. */
  const alive = useAlive();

  /** Throws what says nothing about the session. */
  const read = async (get: () => Promise<ClanView>): Promise<void> => {
    try {
      const answer = await get();
      if (!alive.current) return;
      if (answer.memberId !== me.id) return onSomebodyElse();
      onKnown(answer);
    } catch (error) {
      if (!alive.current) return;
      if (isApiError(error, 'unauthenticated')) onClosed(error);
      else if (isApiError(error, 'forbidden')) onSomebodyElse();
      else throw error;
    }
  };

  useEffect(() => {
    onArrived();
    opening.run(() => read(readClan));
  }, []);

  // A read that fails here changes nothing.
  useRefresh(() => {
    read(refreshClan).catch(() => {});
  });

  // After the focus that `Screen` takes, and before anything is seen.
  useLayoutEffect(() => {
    if (arrived === 'top') return;
    // From a visit: the second touch of a double one on «Atrás» would open «Yo» (D-E06-95).
    holdTabs();
    const main = content.current?.closest('main');
    let card: HTMLElement | null | undefined;
    if (arrived === 'card' && known && spot?.memberId === me.id) {
      window.scrollTo(0, spot.y);
      card = main?.querySelector<HTMLElement>(`[data-card="${spot.card}"] > button`);
    }
    (card ?? main?.querySelector('h1'))?.focus({ preventScroll: true });
  }, []);

  const toggle = (id: string, open: boolean) => {
    unfolded.set(id, !open);
    setFolds((count) => count + 1);
  };

  const failed = !known && opening.failed;

  return (
    <Shell tabs={tabs}>
      <Screen
        title={me.clanName}
        focusableTitle
        holdsWithTabs
        before={
          <div class="row">
            <MeButton avatarId={me.avatarId} onClick={onMe} />
          </div>
        }
      >
        <div ref={content} class="stack">
          <Notice compact reveal={failed && 'failed'}>
            {failed ? (
              <FailureToast error={opening.error} />
            ) : (
              !known && <p class="visually-hidden">Un momento…</p>
            )}
          </Notice>
          {!known && (opening.failed || opening.slow) && <RetryButton onRetry={opening.retry} />}
          {!known && !failed && (
            <div class="stack" aria-hidden="true">
              <div class="skeleton need-box" />
              <div class="skeleton need-box" />
              <div class="skeleton fold-box" />
              <div class="skeleton fold-box" />
              <div class="skeleton fold-box" />
            </div>
          )}
          {known && (
            <>
              <h2 id={needHelpId} class="title">
                Necesitan ayuda
              </h2>
              {known.needHelp.length === 0 ? (
                <p class="hint">¡Todos están bien!</p>
              ) : (
                <ul class="list" aria-labelledby={needHelpId}>
                  {known.needHelp.map((one) => (
                    <NeedHelpCard key={one.carogotchi.id} one={one} onVisit={onVisit} />
                  ))}
                </ul>
              )}
              <h2 id={familiesId} class="title">
                Familias
              </h2>
              <ul class="list" aria-labelledby={familiesId}>
                {known.families.map((family) => (
                  <Family
                    key={family.id}
                    family={family}
                    unfolded={unfolded}
                    onToggle={toggle}
                    onPet={(id, memberId) =>
                      memberId === me.id ? onOwn(id) : onVisit(id, `pet:${id}`)
                    }
                  />
                ))}
              </ul>
            </>
          )}
        </div>
        {/* Over the bar, wherever the list is, and under no card. */}
        <div class="said">
          <Notice>{told && <Toast key={toldKey} message={told} />}</Notice>
        </div>
      </Screen>
    </Shell>
  );
}

/** A card of «Necesitan ayuda». Its badge says why, also if it is asleep (D-E06-31). */
function NeedHelpCard({
  one: { carogotchi, owner },
  onVisit,
}: {
  readonly one: NeedHelp;
  readonly onVisit: (id: string, card: string) => void;
}) {
  const card = `need:${carogotchi.id}`;
  const { wellbeing } = carogotchi;
  const state = wellbeing === 'sick' ? 'está malito' : 'está triste';
  return (
    <li data-card={card}>
      <Button class="need-card" worksOffline onClick={() => onVisit(carogotchi.id, card)}>
        <span class="visually-hidden">{`${carogotchi.name}, de ${owner.displayName}, ${state}`}</span>
        <PetThumb pet={carogotchi} badge={wellbeing === 'well' ? undefined : wellbeing} />
        <span class="need-words" aria-hidden="true">
          <span class="title">{carogotchi.name}</span>
          <span class="need-owner">de {owner.displayName}</span>
        </span>
      </Button>
    </li>
  );
}

interface FamilyProps {
  readonly family: ClanFamily;
  readonly unfolded: ReadonlyMap<string, boolean>;
  readonly onToggle: (id: string, open: boolean) => void;
  readonly onPet: (id: string, memberId: string) => void;
}

/** A Family that opens to its Members, and each Member to their Carogotchis. */
function Family({ family, unfolded, onToggle, onPet }: FamilyProps) {
  // That of the person starts open and every other one closed, as every Member.
  const open = unfolded.get(family.id) ?? family.own;
  const hasPets = family.members.some(({ carogotchis }) => carogotchis.length > 0);
  return (
    <li class="stack">
      <Button
        variant="fold"
        class="family-fold"
        worksOffline
        expanded={open}
        onClick={() => onToggle(family.id, open)}
      >
        <span class="title">{family.name}</span>
        <span class="fold-arrow" aria-hidden="true" />
      </Button>
      {open && !hasPets && (
        <div class="stack clan-under">
          {family.members.length > 0 && (
            <ul class="clan-avatars">
              {family.members.map((member) => (
                <li key={member.id}>
                  <Avatar id={member.avatarId} />
                  <span class="visually-hidden">{member.displayName}</span>
                </li>
              ))}
            </ul>
          )}
          <p>{NO_PET_YET}</p>
        </div>
      )}
      {open && hasPets && (
        <ul class="list clan-under">
          {family.members.map((member) => {
            const shown = unfolded.get(member.id) ?? false;
            return (
              <li key={member.id} class="stack">
                <Button
                  variant="fold"
                  class="member-fold"
                  worksOffline
                  expanded={shown}
                  onClick={() => onToggle(member.id, shown)}
                >
                  <Avatar id={member.avatarId} />
                  <span class="member-name">{member.displayName}</span>
                  <span class="fold-arrow" aria-hidden="true" />
                </Button>
                {shown && member.carogotchis.length === 0 && <p>{NO_PET_YET}</p>}
                {shown && member.carogotchis.length > 0 && (
                  <ul class="clan-pets">
                    {member.carogotchis.map((pet) => (
                      <li key={pet.id} data-card={`pet:${pet.id}`}>
                        <PetCard pet={pet} onTouch={() => onPet(pet.id, member.id)} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

/** As a button of the strip of Casa. A list does not know how warm an egg is. */
function PetCard({ pet, onTouch }: { readonly pet: Mini; readonly onTouch: () => void }) {
  const isEgg = pet.stage === 'egg';
  return (
    <Button class="pet-choice" worksOffline onClick={onTouch}>
      <span class="visually-hidden">
        {isEgg ? 'Huevo' : petText(pet.name, pet.stage, shownOf(pet).phrase)}
      </span>
      <PetThumb pet={pet} />
      <span class="title pet-choice-name" aria-hidden="true">
        {isEgg ? 'Huevo' : pet.name}
      </span>
    </Button>
  );
}
