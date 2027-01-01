import type { LoginRequest, Me, Profile } from '@caromagotchi/contracts/auth';
import type {
  CarogotchiResponse,
  CarogotchiView,
  MyCarogotchis,
} from '@caromagotchi/contracts/carogotchi';
import type { ClanView } from '@caromagotchi/contracts/clan-view';
import type { FamilyCarodex, MyCarodex } from '@caromagotchi/contracts/collection';
import type { Granted, ItemsResponse } from '@caromagotchi/contracts/items';
import type { WhileAwayResponse } from '@caromagotchi/contracts/wall';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ApiError, isApiError, isSessionExpired } from '../../app/api-client';
import { ForbiddenScreen } from '../../app/forbidden-screen';
import type { ProfileDraft } from '../../app/profile-form';
import { isReloading } from '../../app/register-sw';
import { letReload } from '../../app/reload-gate';
import type { Tab } from '../../app/shell';
import { type Message, NOTHING_TO_SAY, say, type ToastQueue, win } from '../../app/toast-queue';
import { SLOW_MS } from '../../app/use-action';
import { useOnline } from '../../app/use-online';
import { useReturn } from '../../app/use-return';
import { AFTER_SCENE_MS } from '../../app/use-settled';
import { useSteps } from '../../app/use-steps';
import { AdminClanScreen } from '../admin-clan/admin-clan-screen';
import { ClanProgressScreen } from '../admin-clan/clan-progress-screen';
import { AdminFamilyScreen } from '../admin-family/admin-family-screen';
import { BackpackScreen } from '../backpack/backpack-screen';
import { winsOf } from '../backpack/items';
import { CarodexScreen } from '../carodex/carodex-screen';
import { cardOf, type Species } from '../carodex/catalogue';
import { NewSpeciesScreen } from '../carodex/new-species-screen';
import { type ClanArrival, ClanScreen, type ClanSpot } from '../clan/clan-screen';
import { changedText } from '../home/changed-text';
import { eggOf, type GrantedEgg } from '../home/eggs';
import { type Known, keepClaimed, keepNewest } from '../home/freshness';
import { GrownScreen } from '../home/grown-screen';
import { HatchScreen } from '../home/hatch-screen';
import { refreshMyCarogotchis } from '../home/home-api';
import { HomeScreen, type Prize } from '../home/home-screen';
import { createPetChoice } from '../home/pet-choice';
import { PrizeScreen } from '../home/prize-screen';
import type { OnCard } from '../install/install-card';
import { isLeavingHome } from '../install/install-state';
import { isInstalling, useInstall } from '../install/install-store';
import { ConfirmPinScreen } from '../me/confirm-pin-screen';
import { changePin } from '../me/me-api';
import { MeScreen } from '../me/me-screen';
import { VisitScreen } from '../visit/visit-screen';
import { newWallMemory, type WallMemory } from '../wall/wall-list';
import { type WallArrival, WallScreen } from '../wall/wall-screen';
import { hasNews, isAnotherDay } from '../wall/while-away';
import { readWhileAway, refreshWhileAway } from '../wall/while-away-api';
import { WhileAwayScreen } from '../wall/while-away-screen';
import { isSessionConfirmed, onSessionChanged } from './browser-session';
import { ChoosePinScreen } from './choose-pin-screen';
import { CodeScreen } from './code-screen';
import {
  checkSession,
  choosePin,
  createProfile,
  listProfiles,
  login,
  logout,
  readMe,
} from './entry-api';
import { LoadingScreen } from './loading-screen';
import { NewProfileScreen, type ProfileRefusal } from './new-profile-screen';
import { PinScreen } from './pin-screen';
import { ProfilesScreen } from './profiles-screen';

/** The tabs that open a visit. */
type VisitOpener = 'clan' | 'wall';

type Step =
  | { readonly name: 'code' }
  | {
      readonly name: 'profiles';
      readonly profiles: Profile[];
      /** Found because the session had expired. */
      readonly expired: boolean;
    }
  | { readonly name: 'pin'; readonly profile: Profile }
  | { readonly name: 'choose-pin'; readonly me: Me; readonly repeat: boolean }
  | { readonly name: 'home'; readonly me: Me }
  /** «Mientras no estabas», on top of `home`: all its screens are one step (R350). */
  | { readonly name: 'while-away'; readonly me: Me; readonly answer: WhileAwayResponse }
  /** «Mochila», on top of `home`. */
  | { readonly name: 'backpack'; readonly me: Me }
  /** «¡Va a nacer!», from `home`. */
  | { readonly name: 'hatch'; readonly me: Me; readonly egg: CarogotchiView }
  /** «¡{nombre} ha crecido!», from `home`. With an egg, its prize comes after it. */
  | {
      readonly name: 'grown';
      readonly me: Me;
      readonly pet: CarogotchiView;
      readonly egg?: GrantedEgg;
    }
  /** «¡Huevo nuevo!», on top of `home` or of `backpack`, or in the place of `grown`. */
  | { readonly name: 'prize'; readonly me: Me; readonly egg: GrantedEgg }
  /** «Carodex», on top of `home`, as `backpack`: one takes the place of the other. */
  | { readonly name: 'carodex'; readonly me: Me }
  /** «Clan», on top of `home`, as `backpack`. */
  | { readonly name: 'clan'; readonly me: Me }
  /** «Muro», on top of `home`, as `backpack`. */
  | { readonly name: 'wall'; readonly me: Me }
  /** «Visita», on top of the tab that opened it, which is the one that it goes back to (R305). */
  | {
      readonly name: 'visit';
      readonly me: Me;
      readonly id: string;
      readonly from: VisitOpener;
    }
  /** «¡Nueva especie!», in the place of `hatch`. */
  | {
      readonly name: 'new-species';
      readonly me: Me;
      readonly pet: CarogotchiView;
      readonly species: Species;
    }
  /** «Soy nuevo», from `profiles`. */
  | {
      readonly name: 'new-profile';
      readonly draft?: ProfileDraft;
      readonly refusal?: ProfileRefusal;
    }
  /** Its PIN, twice. */
  | { readonly name: 'new-profile-pin'; readonly draft: ProfileDraft; readonly repeat: boolean }
  /** «Yo», from any of the tabs. */
  | { readonly name: 'me'; readonly me: Me }
  /** «Cambiar PIN», from `me`: the current PIN and then the new one, twice. */
  | { readonly name: 'change-pin'; readonly me: Me; readonly wrong?: boolean }
  | {
      readonly name: 'change-pin-new';
      readonly me: Me;
      readonly currentPin: string;
      readonly repeat: boolean;
    }
  /** Clan (administración), from `me`. */
  | { readonly name: 'admin-clan'; readonly me: Me }
  /** «Cómo va el clan», from `admin-clan`. */
  | { readonly name: 'clan-progress'; readonly me: Me }
  /** «Mi Familia», from `me`. */
  | { readonly name: 'admin-family'; readonly me: Me }
  /** «Aquí no se puede pasar», in the place of the step that the server refused. */
  | { readonly name: 'forbidden'; readonly me: Me };

interface Search {
  readonly find: () => Promise<Step>;
  readonly show: (found: Step) => void;
  /** To Casa without asking for «Mientras no estabas». */
  readonly quiet?: boolean;
}

/** What a lost answer leaves open: any other step needs the session that may exist to be closed. */
const NEW_PROFILE: readonly Step['name'][] = ['new-profile', 'new-profile-pin'];

/** Where a person returns after their session ended. From the PINs of «Cambiar PIN», to «Yo». */
const RETURNS: readonly Step['name'][] = [
  'backpack',
  'carodex',
  'clan',
  'wall',
  'visit',
  'me',
  'admin-clan',
  'clan-progress',
  'admin-family',
];

/**
 * What the server last said of the Member `shownId`, and what keeps an answer. In memory only. One
 * with an earlier `serverNow` than what is kept of the same Member is dropped.
 */
function useNewest<Answer extends { readonly memberId: string; readonly serverNow: number }>(
  shownId: string | undefined,
  lastMemberId: { readonly current: string | undefined },
) {
  const [kept, setKept] = useState<Answer>();
  const keep = useCallback(
    (answer: Answer) => {
      // Asked for by a screen that has closed, and somebody else is here now.
      if (answer.memberId !== lastMemberId.current) return;
      setKept((now) =>
        now?.memberId === answer.memberId && answer.serverNow < now.serverNow ? now : answer,
      );
    },
    [lastMemberId],
  );
  return [kept?.memberId === shownId ? kept : undefined, keep] as const;
}

const stepOf = (me: Me): Step =>
  me.mustChoosePin ? { name: 'choose-pin', me, repeat: false } : { name: 'home', me };

/** No answer, or one that settles nothing: the server may have done what it was asked for. */
const isUnanswered = (error: unknown): boolean =>
  !(error instanceof ApiError) || error.code === 'internal';

/** Only the server knows whether the session cookie is worth anything, and then the pass. */
async function findStart(): Promise<Step> {
  try {
    return stepOf(await readMe());
  } catch (error) {
    if (!isApiError(error, 'unauthenticated')) throw error;
    return findProfiles(isSessionExpired(error));
  }
}

async function findProfiles(expired = false): Promise<Step> {
  try {
    return { name: 'profiles', profiles: await listProfiles(), expired };
  } catch (error) {
    if (!isApiError(error, 'unauthenticated')) throw error;
    return { name: 'code' };
  }
}

/**
 * What `get` says of «Mientras no estabas», or nothing if it fails in any way, is of another profile or
 * takes too long: it never keeps anybody out of Casa (R347).
 */
async function newsOf(
  me: Me,
  get: () => Promise<WhileAwayResponse>,
): Promise<WhileAwayResponse | undefined> {
  const tooLong = new Promise<undefined>((resolve) =>
    setTimeout(() => resolve(undefined), SLOW_MS),
  );
  const answer = await Promise.race([get().catch(() => undefined), tooLong]);
  return answer?.memberId === me.id ? answer : undefined;
}

export function Entry() {
  /** Covers the step while the next one is not known. */
  const [loading, setLoading] = useState<
    | {
        attempt: number;
        failed: boolean;
        error?: unknown;
        /** Casa is what comes next, and it opens whatever the answer is. */
        goesOn?: boolean;
      }
    | undefined
  >({ attempt: 0, failed: false });
  /** An action is on its way: leaving now would not stop it. */
  const held = useRef(false);
  /** Somebody came back, or changed the session, while an action was on its way. */
  const unchecked = useRef(false);
  /**
   * A login or a new profile left and nobody refused it: this browser may have its session without
   * knowing.
   */
  const unsettled = useRef(false);
  /** The name of a new profile whose answer was lost: there may be a profile with it. */
  const lostName = useRef<string | undefined>(undefined);

  const { markCardSeen } = useInstall();
  /** While the card for installing is in Casa: whether it has been in the view since that Casa opened. */
  const isCardSeen = useRef<() => boolean>(undefined);
  const keepCard = useCallback<OnCard>((isSeen) => {
    isCardSeen.current = isSeen;
  }, []);

  const mayMove = (from: Step, to: Step): boolean => {
    if (unsettled.current && !NEW_PROFILE.includes(to.name)) {
      abandonLogin();
      return false;
    }
    // The way in is the current PIN, each time.
    if (to.name === 'change-pin-new' && from.name !== 'change-pin-new') return false;
    // It is seen once, when it happens.
    if (to.name === 'grown' && from.name !== 'grown') return false;
    if (to.name === 'prize' && from.name !== 'prize') return false;
    if (to.name === 'new-species' && from.name !== 'new-species') return false;
    if (to.name === 'while-away' && from.name !== 'while-away') return false;
    // Choosing a PIN cannot be skipped. Casa needs no rule: it is always the first step.
    return from.name !== 'choose-pin' || to.name === 'choose-pin';
  };
  const { step, push, replace, reset, rewind, revise, trail, cover, back } = useSteps<Step>(
    { name: 'code' },
    {
      isHeld: () => !!loading || held.current,
      mayMove,
      isSecret: ({ name }) => name === 'change-pin-new',
      onShow: (next) => {
        // `step` is what is on the screen until `next` renders.
        // What opens over Casa by itself does not spend the card (D-E09-14).
        if (isLeavingHome(next.name) && isCardSeen.current?.()) markCardSeen();
        if (step.name === 'clan' && next.name === 'visit' && clanSpot.current) {
          // Also forward, with the browser: it is left again from where it is now.
          clanSpot.current = { ...clanSpot.current, y: window.scrollY };
        }
        if (step.name === 'wall' && !loading) {
          // A scroll that no event has told yet, such as that of the touch that leaves it.
          const wall = wallOf(step.me.id);
          wall.scrolls[wall.segment] = window.scrollY;
        }
        if (step.name === 'while-away' && next.name === 'home') {
          // Whichever way it is left, also with the back of the browser.
          setArrival({
            memberId: step.me.id,
            queue: NOTHING_TO_SAY,
            focusPet: true,
            held: true,
          });
        }
        if (step.name === 'visit' && next.name === step.from) {
          if (step.from === 'clan') clanArrival.current = leavingVisit.current;
          else wallArrival.current = leavingVisit.current;
          leavingVisit.current = 'card';
        }
      },
    },
  );

  /** Who last had a session here. In memory only: after a reload the person chooses again. */
  const lastMemberId = useRef<string | undefined>(undefined);
  if ('me' in step) lastMemberId.current = step.me.id;

  /** For the PIN screen, only when this component and not the person goes to it. */
  const [expired, setExpired] = useState(false);
  const forgetExpired = useCallback(() => setExpired(false), []);

  /** The PIN has just been changed: for «Yo», until the person does something else. */
  const [pinChanged, setPinChanged] = useState(false);
  const forgetPinChanged = useCallback(() => setPinChanged(false), []);

  /** The Carogotchis last read, and whose they are. In memory only. */
  const pets = useRef<{ readonly memberId: string; readonly known: Known } | undefined>(undefined);
  const shownId = 'me' in step ? step.me.id : undefined;
  const knownHere = pets.current?.memberId === shownId ? pets.current?.known : undefined;
  const keepPets = useCallback(
    (known: Known) => {
      if (shownId) pets.current = { memberId: shownId, known };
    },
    [shownId],
  );

  useLayoutEffect(() => {
    // The session is over: whoever comes next reads them before anything is decided with them.
    if (!shownId) pets.current = undefined;
  }, [shownId]);

  /** Which Carogotchi of this Member is on the screen. In memory only. */
  const choice = useMemo(createPetChoice, [shownId]);

  const [backpack, keepBackpack] = useNewest<ItemsResponse>(shownId, lastMemberId);
  const [myCarodex, keepMyCarodex] = useNewest<MyCarodex>(shownId, lastMemberId);
  const [familyCarodex, keepFamilyCarodex] = useNewest<FamilyCarodex>(shownId, lastMemberId);
  const [clan, keepClan] = useNewest<ClanView>(shownId, lastMemberId);

  /** What each Member has opened and closed in Clan, while the page is open. */
  const unfolded = useRef(new Map<string, Map<string, boolean>>());
  const unfoldedOf = (memberId: string) => {
    const known = unfolded.current.get(memberId) ?? new Map<string, boolean>();
    unfolded.current.set(memberId, known);
    return known;
  };
  /** Where Clan was when a visit was opened. */
  const clanSpot = useRef<ClanSpot | undefined>(undefined);
  /** How Clan opens next: at its top, unless a visit has just been left. */
  const clanArrival = useRef<ClanArrival>('top');
  /** What the Muro keeps of each Member, while the page is open. */
  const walls = useRef(new Map<string, WallMemory>());
  const wallOf = (memberId: string) => {
    const known = walls.current.get(memberId) ?? newWallMemory();
    walls.current.set(memberId, known);
    return known;
  };
  /**
   * Nobody but `memberId`, if there is one, has anything of the Muro nor of «Mientras no estabas» kept here
   * any more (R382). A session that ends by itself is not this: its Member goes back to where they were.
   */
  const forgetOthers = (memberId?: string) => {
    for (const kept of [walls.current, told.current]) {
      for (const id of kept.keys()) if (id !== memberId) kept.delete(id);
    }
  };
  useLayoutEffect(() => {
    if (shownId) forgetOthers(shownId);
  }, [shownId]);
  /** How the Muro opens next: as it was left, unless a visit that it opened has just been left. */
  const wallArrival = useRef<WallArrival>('as-it-was');
  /**
   * And how the one that opened the visit on the screen opens after it: with «Atrás» it is as it was
   * left.
   */
  const leavingVisit = useRef<ClanArrival>('card');

  const isBackpack = step.name === 'backpack';
  const isBackpackOpen = useRef(isBackpack);
  isBackpackOpen.current = isBackpack;
  /** Who has won something that they have not seen in their backpack. In memory only. */
  const [winnerId, setWinnerId] = useState<string>();
  /** Each win answered in this page, for a Mochila that is already open. */
  const [wins, setWins] = useState(0);
  const haveWon = (me: Me) => {
    // Told late by a screen that has closed, and somebody else is here now.
    if (me.id !== lastMemberId.current) return;
    // With Mochila open it is seen there, also if the prize of an egg comes over it.
    if (!isBackpackOpen.current) setWinnerId(me.id);
    setWins((count) => count + 1);
  };
  useLayoutEffect(() => {
    // The next one to use this browser forgets it too, also for when the first one comes back.
    if (shownId && (isBackpack || shownId !== winnerId)) setWinnerId(undefined);
  }, [shownId, isBackpack, winnerId]);

  /** Keeps what an answer says of the Carogotchis of that Member, for the screen that is open too. */
  const keepAnswer = (memberId: string, answer: MyCarogotchis | CarogotchiResponse) => {
    const before = pets.current?.memberId === memberId ? pets.current.known : undefined;
    pets.current = { memberId, known: keepNewest(before, answer) };
    setListed((count) => count + 1);
  };

  /** How many answers have had an egg, for a Casa that is already open. */
  const [eggsWon, setEggsWon] = useState(0);
  /** A list read here, which a screen without a list of its own has to paint. */
  const [, setListed] = useState(0);
  const shown = useRef(shownId);
  shown.current = shownId;

  /**
   * Reads the Carogotchis and the eggs that wait, for whatever screen is open. `left` if that person
   * is not here any more, and nothing if the read failed.
   */
  const readPets = async (memberId: string): Promise<MyCarogotchis | 'left' | undefined> => {
    let answer: MyCarogotchis;
    try {
      answer = await refreshMyCarogotchis();
    } catch (error) {
      if (shown.current !== memberId) return 'left';
      if (isApiError(error, 'unauthenticated')) closed(error);
      else if (isApiError(error, 'forbidden')) startAgain();
      else return undefined;
      return 'left';
    }
    if (shown.current !== memberId) return 'left';
    if (answer.memberId !== memberId) {
      startAgain();
      return 'left';
    }
    keepAnswer(memberId, answer);
    return answer;
  };

  const haveAnEgg = (me: Me) => {
    // Told late by a screen that has closed, and somebody else is here now.
    if (me.id !== shown.current) return;
    readPets(me.id);
    setEggsWon((count) => count + 1);
  };

  /** What the next screen with tabs says when it opens again, and to whom. */
  const [arrival, setArrival] = useState<{
    readonly memberId: string;
    readonly queue: ToastQueue;
    /** Casa opens with «Todos» open. */
    readonly allPets?: boolean;
    /** Casa gives the focus to its pet, from the prize, «¡Nueva especie!» or «Mientras no estabas». */
    readonly focusPet?: boolean;
    /** Casa takes no touch for a moment. */
    readonly held?: boolean;
    /** The Carodex gives the focus to this card, from «Ver en el Carodex». */
    readonly card?: string;
  }>();
  const arrivalHere = arrival?.memberId === shownId ? arrival : undefined;
  const forgetArrival = useCallback(() => setArrival(undefined), []);
  /** `granted` is what the milestone gave, after `message` and what was `untold`. */
  const arrive = (
    me: Me,
    message?: Message,
    granted?: readonly Granted[],
    untold: readonly Message[] = [],
    focusPet = false,
  ) => {
    const wins = winsOf(granted);
    const queue = win(say(NOTHING_TO_SAY, message), [...untold, ...wins]);
    setArrival({ memberId: me.id, queue, focusPet });
    if (wins.length) haveWon(me);
  };

  /** What the care had to say and what it won wait for the screen that the prize goes back to. */
  const showPrize = (me: Me, { egg, said, wins }: Prize) => {
    setArrival({ memberId: me.id, queue: win(say(NOTHING_TO_SAY, said), wins), focusPet: true });
    push({ name: 'prize', me, egg });
  };

  /**
   * From the prize to Casa. The result of the care was about another one, so only `message` and the
   * items won are said.
   */
  const leavePrize = (me: Me, message?: Message, allPets?: boolean) => {
    setArrival((now) => ({
      memberId: me.id,
      queue: win(say(NOTHING_TO_SAY, message), now?.queue.wins ?? []),
      allPets,
      // «Todos» takes it for itself.
      focusPet: !allPets,
    }));
    toHome(me);
  };

  /** Those that «¡Vale!» has just told that were given something, and whose they are. In memory only. */
  const [gifts, setGifts] = useState<{
    readonly memberId: string;
    readonly ids: readonly string[];
  }>();
  useLayoutEffect(() => {
    // The session is over.
    setGifts((now) => (now?.memberId === shownId ? now : undefined));
  }, [shownId]);

  /**
   * The last answer of «Mientras no estabas» for each Member, and when it came. By the clock of the
   * device: that of `performance` may stop while a phone sleeps (R348).
   */
  const told = useRef(
    new Map<
      string,
      Pick<WhileAwayResponse, 'serverNow' | 'nextDayAt'> & { readonly cameAt: number }
    >(),
  );
  const keepTold = ({ memberId, serverNow, nextDayAt }: WhileAwayResponse) =>
    told.current.set(memberId, { serverNow, nextDayAt, cameAt: Date.now() });

  /** It is being asked for: a return is told more than once. */
  const asking = useRef(false);
  /** Somebody is back in Casa: on another day it is asked for again (R349). */
  const askAgain = async (me: Me, isFree: () => boolean) => {
    const last = told.current.get(me.id);
    if (asking.current || !isFree()) return;
    if (!isAnotherDay(last, last ? Date.now() - last.cameAt : 0)) return;
    asking.current = true;
    const answer = await newsOf(me, refreshWhileAway);
    asking.current = false;
    // The new page asks for it again. And if it opened now, a new version would have to wait.
    if (!answer || (await isReloading())) return;
    if (!hasNews(answer)) return keepTold(answer);
    // Something has been opened or sent meanwhile: it is still to be asked for.
    if (!isFree()) return;
    keepTold(answer);
    push({ name: 'while-away', me, answer });
  };

  /** Where the session of a Member ended, for when they write their PIN (E01-REQ-36). */
  const origin = useRef<{ readonly memberId: string; readonly steps: readonly Step[] } | undefined>(
    undefined,
  );

  /** Where a session that ended leaves the person: at the PIN of the same profile, if it is there. */
  const resume = useCallback(
    (found: Step) => {
      const steps = trail().filter(({ name }) => RETURNS.includes(name));
      reset(found);
      if (found.name !== 'profiles') return;
      const profile = found.profiles.find(({ id }) => id === lastMemberId.current);
      if (!profile) return;
      origin.current = { memberId: profile.id, steps };
      push({ name: 'pin', profile });
      // The session that expired can be of another profile, which entered in another tab.
      setExpired(found.expired && isSessionConfirmed());
    },
    [reset, push, trail],
  );

  const attempts = useRef(0);
  const last = useRef<Search>({ find: findStart, show: resume });
  const online = useOnline();

  const load = useCallback(async (search: Search) => {
    last.current = search;
    attempts.current += 1;
    const attempt = attempts.current;
    setLoading({ attempt, failed: false });
    // «Reintentar» does not stop a slow request, so a late answer of an older one is ignored.
    const isLate = () => attempt !== attempts.current;
    let found: Step;
    try {
      found = await search.find();
    } catch (error) {
      if (!isLate()) setLoading({ attempt, failed: true, error });
      return;
    }
    if (isLate()) return;
    let news: Step | undefined;
    if (found.name === 'home' && !search.quiet) {
      setLoading({ attempt, failed: false, goesOn: true });
      const { me } = found;
      const answer = await newsOf(me, readWhileAway);
      if (isLate()) return;
      if (answer) keepTold(answer);
      if (answer && hasNews(answer)) news = { name: 'while-away', me, answer };
    }
    setLoading(undefined);
    search.show(found);
    // Over Casa, which has not been seen yet.
    if (news) push(news);
  }, []);

  useEffect(() => {
    load(last.current);
  }, [load]);

  const failed = loading?.failed ?? false;
  // Nothing is written there, and a page that is too old to read the answers has no other way out.
  useLayoutEffect(() => {
    if (!failed) return;
    return letReload(() => ({
      // A session that may be of somebody else has to be closed first.
      free: !unsettled.current,
      retrying: false,
      untold: 0,
      installing: isInstalling(),
    }));
  }, [failed]);

  // Only the return of the connection retries by itself; any other failure waits for the person.
  const wasOnline = useRef(online);
  useEffect(() => {
    const returned = online && !wasOnline.current;
    wasOnline.current = online;
    if (returned && failed) load(last.current);
  }, [online, failed, load]);

  /** The screen of a session can be left open for days: it is checked when somebody comes back. */
  const checkWho = async () => {
    if (held.current) {
      unchecked.current = true;
      return;
    }
    if (loading) return;
    // Left at a PIN because another tab closed the session, which may have opened one since.
    const isLeft = step.name === 'pin' && !!origin.current && !isSessionConfirmed();
    if (!('me' in step) && !isLeft) return;
    const attempt = attempts.current;
    let now: Me;
    try {
      now = await checkSession();
    } catch (error) {
      if (isLeft || attempt !== attempts.current) return;
      if (isApiError(error, 'unauthenticated')) closed(error);
      return;
    }
    // Another tab entered with another profile: what this one sent would change that profile.
    if (now.id !== shownId && attempt === attempts.current) startAgain();
  };
  useReturn(checkWho);

  const latestCheck = useRef(checkWho);
  latestCheck.current = checkWho;
  // Two windows side by side: this one is told, because it is never hidden.
  useEffect(() => onSessionChanged(() => latestCheck.current()), []);

  const startAgain = () => load({ find: findStart, show: reset });

  /** `error` is the answer that says that the session is over. */
  const closed = (error: unknown) =>
    load({ find: () => findProfiles(isSessionExpired(error)), show: resume });

  /** Sends what opens a session, and remembers it while nobody knows whether it did. */
  const open = async (send: () => Promise<Me>): Promise<Me> => {
    // A refusal settles its own login, not an earlier one that nobody answered.
    const before = unsettled.current;
    unsettled.current = true;
    try {
      return await send();
    } catch (error) {
      if (!isUnanswered(error)) unsettled.current = before;
      throw error;
    }
  };

  const enter = (request: LoginRequest, signal: AbortSignal) => open(() => login(request, signal));

  const create = async (draft: ProfileDraft, pin: string, signal: AbortSignal): Promise<Me> => {
    try {
      return await open(() => createProfile({ ...draft, pin }, signal));
    } catch (error) {
      if (isUnanswered(error)) lostName.current = draft.displayName;
      throw error;
    }
  };

  /** A lost request may have taken the name, or the last place, for this same person. */
  const refusalOf = (error: unknown, draft: ProfileDraft): ProfileRefusal => {
    const isFull = isApiError(error, 'family_full');
    if (isFull ? lostName.current !== undefined : lostName.current === draft.displayName) {
      return 'maybe_created';
    }
    return isFull ? 'family_full' : 'name_taken';
  };

  /** To Casa, once it is known whether there is something to tell before. */
  const toFirstHome = (me: Me) => load({ find: async () => ({ name: 'home', me }), show: reset });

  /** To Casa, or to where the session of the same person ended, and then nothing is told. */
  const entered = (me: Me) => {
    unsettled.current = false;
    lostName.current = undefined;
    const from = origin.current;
    origin.current = undefined;
    const next = stepOf(me);
    if (next.name !== 'home') return replace(next);
    if (from?.memberId !== me.id || !from.steps.length) return toFirstHome(me);
    reset(next);
    for (const past of from.steps) push({ ...past, me } as Step);
  };

  /** Nobody can choose another profile until the session that may exist is closed. */
  const abandonLogin = () =>
    load({
      find: async () => {
        await logout();
        unsettled.current = false;
        lostName.current = undefined;
        return findProfiles();
      },
      show: reset,
    });

  const hold = useCallback((busy: boolean) => {
    held.current = busy;
    if (busy || !unchecked.current) return;
    unchecked.current = false;
    // Once the answer has moved this screen where it had to.
    setTimeout(() => latestCheck.current());
  }, []);

  /** Every step of that person shows the new data. By now the session can be of another one. */
  const update = (me: Me) =>
    revise((past) => ('me' in past && past.me.id === me.id ? { ...past, me } : past));

  const toProfiles = () => {
    forgetOthers();
    return unsettled.current ? abandonLogin() : load({ find: findProfiles, show: reset });
  };

  const toHome = (me: Me) => rewind({ name: 'home', me });
  const toMe = (me: Me) => push({ name: 'me', me });

  /**
   * From one of the tabs beside Casa to another it takes its place: back goes to Casa. From a visit
   * it goes through Casa, because in its place it would leave underneath the tab that opened it.
   */
  const toTab = (name: 'backpack' | VisitOpener | 'carodex', me: Me) => {
    if (step.name === name) return;
    if (step.name === 'visit') toHome(me);
    if (step.name === 'home' || step.name === 'visit') push({ name, me });
    else replace({ name, me });
  };

  /** From a visit that it opened, back to it at its top. */
  const toOpener = (name: VisitOpener, me: Me) => {
    if (step.name !== 'visit' || step.from !== name) return toTab(name, me);
    leavingVisit.current = 'top';
    rewind({ name, me });
  };

  /** The tab of what is on the screen. */
  const currentTab = step.name === 'visit' ? step.from : step.name;

  /** The five of the bar. */
  const tabsFor = (me: Me): readonly Tab[] => [
    {
      label: 'Casa',
      icon: 'tab-home',
      current: step.name === 'home',
      onSelect: () => {
        if (step.name !== 'home') toHome(me);
      },
    },
    {
      label: 'Mochila',
      icon: 'tab-backpack',
      news: !isBackpack && winnerId === me.id ? 'hay cosas nuevas' : undefined,
      current: isBackpack,
      onSelect: () => toTab('backpack', me),
    },
    {
      label: 'Clan',
      icon: 'tab-clan',
      current: currentTab === 'clan',
      onSelect: () => toOpener('clan', me),
    },
    {
      label: 'Muro',
      icon: 'tab-wall',
      current: currentTab === 'wall',
      onSelect: () => toOpener('wall', me),
    },
    {
      label: 'Carodex',
      icon: 'tab-carodex',
      current: step.name === 'carodex',
      onSelect: () => toTab('carodex', me),
    },
  ];

  /** The prize of an egg, as a step or over a visit: `onLater` goes back to what is under it. */
  const prizeOf = (me: Me, egg: GrantedEgg, onLater: () => void, holdMs?: number) => (
    <PrizeScreen
      key={egg.grantId}
      memberId={me.id}
      egg={egg}
      known={knownHere}
      holdMs={holdMs}
      onReread={() => readPets(me.id)}
      onClaimed={(answer) => {
        keepPets(keepClaimed(pets.current?.known, egg.grantId, answer));
        choice.choose(answer.carogotchi.id);
        readPets(me.id);
        leavePrize(me);
      }}
      onRefused={(text) => leavePrize(me, { text })}
      onLater={onLater}
      onMyPets={() => leavePrize(me, undefined, true)}
      onHold={hold}
      onSomebodyElse={startAgain}
      onClosed={closed}
    />
  );

  if (loading) {
    return (
      <LoadingScreen
        key={loading.attempt}
        failed={loading.failed}
        error={loading.error}
        onRetry={loading.goesOn ? undefined : () => load(last.current)}
      />
    );
  }
  switch (step.name) {
    case 'code':
      return (
        <CodeScreen
          onRedeemed={() =>
            load({
              find: findProfiles,
              show: (found) => (found.name === 'profiles' ? push(found) : reset(found)),
            })
          }
        />
      );
    case 'profiles':
      return (
        <ProfilesScreen
          profiles={step.profiles}
          onCover={cover}
          onPick={(profile) => push({ name: 'pin', profile })}
          onNew={() => push({ name: 'new-profile' })}
          onReleased={() => reset({ name: 'code' })}
        />
      );
    case 'pin':
      return (
        <PinScreen
          profile={step.profile}
          expired={expired}
          onMovedOn={forgetExpired}
          login={enter}
          onHold={hold}
          onBack={back}
          onEntered={entered}
          onRejected={toProfiles}
        />
      );
    case 'choose-pin': {
      const { me } = step;
      return (
        <ChoosePinScreen
          repeat={step.repeat}
          onHold={hold}
          onFirst={() => push({ ...step, repeat: true })}
          onBack={back}
          save={(newPin, signal) => choosePin({ newPin }, signal)}
          onChosen={() => toFirstHome({ ...me, mustChoosePin: false })}
          onRejected={() => load({ find: findStart, show: resume })}
        />
      );
    }
    case 'home':
      return (
        <HomeScreen
          key={step.me.id}
          me={step.me}
          tabs={tabsFor(step.me)}
          known={knownHere}
          onKnown={keepPets}
          choice={choice}
          items={backpack}
          onItems={keepBackpack}
          arrival={arrivalHere?.queue}
          onArrived={forgetArrival}
          onMe={() => toMe(step.me)}
          onHatch={(egg) => push({ name: 'hatch', me: step.me, egg })}
          onGrown={(answer, untold) => {
            // Casa has not told what it has just learnt. By now it has told whose they are.
            keepPets(keepNewest(pets.current?.known, answer));
            const egg = eggOf(answer.granted);
            // Without a prize, what is left on leaving Casa is not told, as in E04.
            arrive(step.me, undefined, answer.granted, egg && untold, !!egg);
            push({ name: 'grown', me: step.me, pet: answer.carogotchi, egg });
          }}
          onWon={() => haveWon(step.me)}
          onEgg={() => haveAnEgg(step.me)}
          eggs={eggsWon}
          onPrize={(prize) => showPrize(step.me, prize)}
          startWithAll={!!arrivalHere?.allPets}
          startOnPet={!!arrivalHere?.focusPet}
          startHeld={!!arrivalHere?.held}
          gifted={gifts?.memberId === step.me.id ? gifts.ids : []}
          onReturn={(isFree) => askAgain(step.me, isFree)}
          onHold={hold}
          onCard={keepCard}
          onCover={cover}
          onSomebodyElse={startAgain}
          onClosed={closed}
        />
      );
    case 'while-away': {
      const { me, answer } = step;
      return (
        <WhileAwayScreen
          key={answer.serverNow}
          answer={answer}
          onRead={keepTold}
          onBack={back}
          onSeen={() => {
            const given = answer.carogotchis.filter(({ gifted }) => gifted).map(({ id }) => id);
            setGifts((now) => ({ memberId: me.id, ids: [...(now?.ids ?? []), ...given] }));
            toHome(me);
          }}
          onWall={() => {
            wallOf(me.id).segment = 'family';
            wallArrival.current = 'segment';
            toTab('wall', me);
          }}
          onHold={hold}
          onCover={cover}
          onSomebodyElse={startAgain}
          onClosed={closed}
        />
      );
    }
    case 'backpack':
      return (
        <BackpackScreen
          key={step.me.id}
          me={step.me}
          tabs={tabsFor(step.me)}
          known={backpack}
          wins={wins}
          onKnown={keepBackpack}
          pets={knownHere}
          onPets={keepPets}
          choice={choice}
          onWon={() => haveWon(step.me)}
          onEgg={() => haveAnEgg(step.me)}
          onPrize={(prize) => showPrize(step.me, prize)}
          arrival={arrivalHere?.queue}
          onArrived={forgetArrival}
          onHold={hold}
          onMe={() => toMe(step.me)}
          onHome={() => toHome(step.me)}
          onClan={() => toTab('clan', step.me)}
          onCover={cover}
          onSomebodyElse={startAgain}
          onClosed={closed}
        />
      );
    case 'hatch':
      return (
        <HatchScreen
          egg={step.egg}
          onHold={hold}
          onBack={back}
          onHatched={(answer) => {
            keepPets(keepNewest(knownHere, answer));
            const hello = { text: `¡Hola, ${answer.carogotchi.name}!`, done: true };
            const species = answer.newSpecies ? cardOf(answer.carogotchi.speciesId) : undefined;
            arrive(step.me, hello, answer.granted, [], !!species);
            if (!species) return toHome(step.me);
            replace({ name: 'new-species', me: step.me, pet: answer.carogotchi, species });
          }}
          onChanged={(error) => {
            arrive(step.me, { text: changedText(error) });
            toHome(step.me);
          }}
          onSomebodyElse={startAgain}
          onClosed={closed}
        />
      );
    case 'carodex': {
      const { me } = step;
      return (
        <CarodexScreen
          key={me.id}
          me={me}
          tabs={tabsFor(me)}
          mine={myCarodex}
          family={familyCarodex}
          onMine={keepMyCarodex}
          onFamily={keepFamilyCarodex}
          arrival={arrivalHere?.queue}
          card={arrivalHere?.card}
          onArrived={forgetArrival}
          onMe={() => toMe(me)}
          onCover={cover}
          onSomebodyElse={startAgain}
          onClosed={closed}
        />
      );
    }
    case 'clan': {
      const { me } = step;
      return (
        <ClanScreen
          key={me.id}
          me={me}
          tabs={tabsFor(me)}
          known={clan}
          onKnown={keepClan}
          unfolded={unfoldedOf(me.id)}
          arrival={clanArrival.current}
          spot={clanSpot.current}
          onArrived={() => {
            clanArrival.current = 'top';
          }}
          onMe={() => toMe(me)}
          onVisit={(id, card) => {
            clanSpot.current = { memberId: me.id, card, y: window.scrollY };
            push({ name: 'visit', me, id, from: 'clan' });
          }}
          onOwn={(id) => {
            choice.choose(id);
            toHome(me);
          }}
          onSomebodyElse={startAgain}
          onClosed={closed}
        />
      );
    }
    case 'wall': {
      const { me } = step;
      return (
        <WallScreen
          key={me.id}
          me={me}
          tabs={tabsFor(me)}
          memory={wallOf(me.id)}
          arrival={wallArrival.current}
          onArrived={() => {
            wallArrival.current = 'as-it-was';
          }}
          onMe={() => toMe(me)}
          onVisit={(id) => push({ name: 'visit', me, id, from: 'wall' })}
          onClan={() => toTab('clan', me)}
          onSomebodyElse={startAgain}
          onClosed={closed}
        />
      );
    }
    case 'visit': {
      const { me, id, from } = step;
      return (
        <VisitScreen
          key={id}
          memberId={me.id}
          id={id}
          tabs={tabsFor(me)}
          items={backpack}
          onItems={keepBackpack}
          pets={knownHere?.carogotchis}
          onPets={(answer) => keepAnswer(me.id, answer)}
          onEgg={() => haveAnEgg(me)}
          prizeOf={(egg, onLater) => prizeOf(me, egg, onLater, AFTER_SCENE_MS)}
          onBack={back}
          onHold={hold}
          onCover={cover}
          onGone={() => {
            leavingVisit.current = 'gone';
            rewind({ name: from, me });
          }}
          onSomebodyElse={startAgain}
          onClosed={closed}
        />
      );
    }
    case 'new-species': {
      const { me, pet, species } = step;
      return (
        <NewSpeciesScreen
          pet={pet}
          species={species}
          onSee={() => {
            setArrival((now) => now && { ...now, card: species.id });
            replace({ name: 'carodex', me });
          }}
          onClose={back}
        />
      );
    }
    case 'grown': {
      const { me, pet, egg } = step;
      return (
        <GrownScreen
          pet={pet}
          onClose={() => (egg ? replace({ name: 'prize', me, egg }) : toHome(me))}
          backGoesOn={!!egg}
          onCover={cover}
        />
      );
    }
    case 'prize':
      return prizeOf(step.me, step.egg, back);
    case 'new-profile':
      return (
        <NewProfileScreen
          draft={step.draft}
          refusal={step.refusal}
          onBack={back}
          onReady={(draft) => {
            replace({ name: 'new-profile', draft });
            push({ name: 'new-profile-pin', draft, repeat: false });
          }}
          onProfiles={toProfiles}
        />
      );
    case 'new-profile-pin': {
      const { draft } = step;
      return (
        <ChoosePinScreen
          repeat={step.repeat}
          mayLeave
          onHold={hold}
          onFirst={() => push({ ...step, repeat: true })}
          onBack={back}
          save={(pin, signal) => create(draft, pin, signal)}
          onChosen={entered}
          onRejected={(error) => {
            // The pass is gone.
            if (isApiError(error, 'unauthenticated')) return toProfiles();
            rewind({ name: 'new-profile', draft, refusal: refusalOf(error, draft) });
          }}
        />
      );
    }
    case 'me':
      return (
        <MeScreen
          me={step.me}
          pinChanged={pinChanged}
          onMovedOn={forgetPinChanged}
          onBack={back}
          onUpdated={update}
          onChangePin={() => push({ name: 'change-pin', me: step.me })}
          onAdminClan={() => push({ name: 'admin-clan', me: step.me })}
          onAdminFamily={() => push({ name: 'admin-family', me: step.me })}
          onCover={cover}
          onLeft={toProfiles}
          onSomebodyElse={startAgain}
          onClosed={closed}
        />
      );
    case 'change-pin':
      return (
        <ConfirmPinScreen
          me={step.me}
          title="Escribe tu PIN"
          wrong={step.wrong}
          onHold={hold}
          onBack={back}
          onConfirmed={(currentPin) =>
            push({ name: 'change-pin-new', me: step.me, currentPin, repeat: false })
          }
          onClosed={closed}
        />
      );
    case 'change-pin-new': {
      const { me, currentPin } = step;
      return (
        <ChoosePinScreen
          repeat={step.repeat}
          mayLeave
          onHold={hold}
          onFirst={() => push({ ...step, repeat: true })}
          onBack={back}
          save={(newPin, signal) => changePin({ currentPin, newPin }, signal)}
          onChosen={() => {
            setPinChanged(true);
            rewind({ name: 'me', me });
          }}
          onRejected={(error) => {
            if (isApiError(error, 'unauthenticated')) return closed(error);
            // It changed elsewhere, or a lost answer had already changed it.
            rewind({ name: 'change-pin', me, wrong: true });
          }}
        />
      );
    }
    case 'admin-clan':
      return (
        <AdminClanScreen
          me={step.me}
          onHold={hold}
          onCover={cover}
          onBack={back}
          onUpdated={update}
          onProgress={() => push({ name: 'clan-progress', me: step.me })}
          onForbidden={() => replace({ name: 'forbidden', me: step.me })}
          onClosed={closed}
          onLockedOut={toProfiles}
        />
      );
    case 'clan-progress':
      return (
        <ClanProgressScreen
          onBack={back}
          onForbidden={() => replace({ name: 'forbidden', me: step.me })}
          onClosed={closed}
        />
      );
    case 'admin-family':
      return (
        <AdminFamilyScreen
          me={step.me}
          onHold={hold}
          onCover={cover}
          onBack={back}
          onForbidden={() => replace({ name: 'forbidden', me: step.me })}
          onClosed={closed}
          onLockedOut={toProfiles}
        />
      );
    case 'forbidden':
      // Read again: what this person may do has changed.
      return (
        <ForbiddenScreen onHome={() => load({ find: findStart, show: resume, quiet: true })} />
      );
  }
}
