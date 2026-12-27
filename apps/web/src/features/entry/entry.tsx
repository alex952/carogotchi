import type { LoginRequest, Me, Profile } from '@caromagotchi/contracts/auth';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { ApiError, isApiError, isSessionExpired } from '../../app/api-client';
import { useOnline } from '../../app/use-online';
import { useReturn } from '../../app/use-return';
import { useSteps } from '../../app/use-steps';
import { isSessionConfirmed } from './browser-session';
import { ChoosePinScreen } from './choose-pin-screen';
import { CodeScreen } from './code-screen';
import { checkSession, choosePin, listProfiles, login, logout, readMe } from './entry-api';
import { HomeScreen } from './home-screen';
import { LoadingScreen } from './loading-screen';
import type { ProfileDraft } from './new-profile-screen';
import { PinScreen } from './pin-screen';
import { ProfilesScreen } from './profiles-screen';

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
  // The steps of story 1.2. Those of a session hold `me`, like `home`: they are checked on return.
  /** «Soy nuevo», from `profiles`. */
  | { readonly name: 'new-profile'; readonly draft?: ProfileDraft }
  /** Its PIN, twice. */
  | { readonly name: 'new-profile-pin'; readonly draft: ProfileDraft; readonly repeat: boolean }
  /** «Yo», from `home`. */
  | { readonly name: 'me'; readonly me: Me }
  /** «Cambiar PIN», from `me`: the current PIN and then the new one, twice. */
  | { readonly name: 'change-pin'; readonly me: Me }
  | {
      readonly name: 'change-pin-new';
      readonly me: Me;
      readonly currentPin: string;
      readonly repeat: boolean;
    }
  /** Clan (administración), from `me`. */
  | { readonly name: 'admin-clan'; readonly me: Me }
  /** «Aquí no se puede pasar», in the place of the step that the server refused. */
  | { readonly name: 'forbidden'; readonly me: Me };

interface Search {
  readonly find: () => Promise<Step>;
  readonly show: (found: Step) => void;
}

const stepOf = (me: Me): Step =>
  me.mustChoosePin ? { name: 'choose-pin', me, repeat: false } : { name: 'home', me };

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

export function Entry() {
  /** Covers the step while the next one is not known. */
  const [loading, setLoading] = useState<
    { attempt: number; failed: boolean; error?: unknown } | undefined
  >({ attempt: 0, failed: false });
  /** An action is on its way: leaving now would not stop it. */
  const held = useRef(false);
  /** A login left and nobody refused it: this browser may have its session without knowing. */
  const unsettled = useRef(false);

  const mayMove = (from: Step, to: Step): boolean => {
    if (loading || held.current) return false;
    if (from.name === 'pin' && unsettled.current) {
      abandonLogin();
      return false;
    }
    // Choosing a PIN cannot be skipped. Casa needs no rule: it is always the only step.
    return from.name !== 'choose-pin' || to.name === 'choose-pin';
  };
  const { step, push, replace, reset, back } = useSteps<Step>({ name: 'code' }, mayMove);

  /** Who last had a session here. In memory only: after a reload the person chooses again. */
  const lastMemberId = useRef<string | undefined>(undefined);
  if ('me' in step) lastMemberId.current = step.me.id;

  /** For the PIN screen, only when this component and not the person goes to it. */
  const [expired, setExpired] = useState(false);
  const forgetExpired = useCallback(() => setExpired(false), []);

  /** Where a session that ended leaves the person: at the PIN of the same profile, if it is there. */
  const resume = useCallback(
    (found: Step) => {
      reset(found);
      if (found.name !== 'profiles') return;
      const profile = found.profiles.find(({ id }) => id === lastMemberId.current);
      if (!profile) return;
      push({ name: 'pin', profile });
      // The session that expired can be of another profile, which entered in another tab.
      setExpired(found.expired && isSessionConfirmed());
    },
    [reset, push],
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
    setLoading(undefined);
    search.show(found);
  }, []);

  useEffect(() => {
    load(last.current);
  }, [load]);

  const failed = loading?.failed ?? false;
  // Only the return of the connection retries by itself; any other failure waits for the person.
  const wasOnline = useRef(online);
  useEffect(() => {
    const returned = online && !wasOnline.current;
    wasOnline.current = online;
    if (returned && failed) load(last.current);
  }, [online, failed, load]);

  /** The screen of a session can be left open for days: it is checked when somebody comes back. */
  useReturn(async () => {
    if (loading || held.current || !('me' in step)) return;
    const attempt = attempts.current;
    const refusal: unknown = await checkSession().then(
      () => undefined,
      (error) => error,
    );
    if (!isApiError(refusal, 'unauthenticated') || attempt !== attempts.current) return;
    load({ find: () => findProfiles(isSessionExpired(refusal)), show: resume });
  });

  const enter = async (request: LoginRequest, signal: AbortSignal): Promise<Me> => {
    // A refusal settles its own login, not an earlier one that nobody answered.
    const before = unsettled.current;
    unsettled.current = true;
    try {
      return await login(request, signal);
    } catch (error) {
      if (error instanceof ApiError && error.code !== 'internal') unsettled.current = before;
      throw error;
    }
  };

  /** Nobody can choose another profile until the session that may exist is closed. */
  const abandonLogin = () =>
    load({
      find: async () => {
        await logout();
        unsettled.current = false;
        return findProfiles();
      },
      show: reset,
    });

  const hold = useCallback((busy: boolean) => {
    held.current = busy;
  }, []);

  const toProfiles = () => load({ find: findProfiles, show: reset });

  if (loading) {
    return (
      <LoadingScreen
        key={loading.attempt}
        failed={loading.failed}
        error={loading.error}
        onRetry={() => load(last.current)}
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
          onPick={(profile) => push({ name: 'pin', profile })}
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
          onEntered={(me) => {
            unsettled.current = false;
            const next = stepOf(me);
            if (next.name === 'home') reset(next);
            else replace(next);
          }}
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
          onChosen={() => reset({ name: 'home', me: { ...me, mustChoosePin: false } })}
          onRejected={() => load({ find: findStart, show: resume })}
        />
      );
    }
    case 'home':
      return <HomeScreen me={step.me} onLeft={toProfiles} />;
    // Contract step of story 1.2: nothing leads to these until its screens have their logic.
    case 'new-profile':
    case 'new-profile-pin':
    case 'me':
    case 'change-pin':
    case 'change-pin-new':
    case 'admin-clan':
    case 'forbidden':
      return null;
  }
}
