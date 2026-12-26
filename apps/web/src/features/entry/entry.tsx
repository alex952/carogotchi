import type { Me, Profile } from '@caromagotchi/contracts/auth';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { useOnline } from '../../app/use-online';
import { ChoosePinScreen } from './choose-pin-screen';
import { CodeScreen } from './code-screen';
import { listProfiles, readMe } from './entry-api';
import { HomeScreen } from './home-screen';
import { LoadingScreen } from './loading-screen';
import { PinScreen } from './pin-screen';
import { ProfilesScreen } from './profiles-screen';

type View =
  | { readonly name: 'loading'; readonly attempt: number; readonly failed: boolean }
  | { readonly name: 'code' }
  | { readonly name: 'profiles'; readonly profiles: Profile[] }
  | { readonly name: 'pin'; readonly profile: Profile; readonly profiles: Profile[] }
  | { readonly name: 'choose-pin'; readonly me: Me }
  | { readonly name: 'home'; readonly me: Me };

const viewOf = (me: Me): View =>
  me.mustChoosePin ? { name: 'choose-pin', me } : { name: 'home', me };

/** Only the server knows whether the session cookie is worth anything, and then the pass. */
async function findStart(): Promise<View> {
  try {
    return viewOf(await readMe());
  } catch (error) {
    if (!isApiError(error, 'unauthenticated')) throw error;
    return findProfiles();
  }
}

async function findProfiles(): Promise<View> {
  try {
    return { name: 'profiles', profiles: await listProfiles() };
  } catch (error) {
    if (!isApiError(error, 'unauthenticated')) throw error;
    return { name: 'code' };
  }
}

export function Entry() {
  const [view, setView] = useState<View>({ name: 'loading', attempt: 0, failed: false });
  const attempts = useRef(0);
  const lastFind = useRef(findStart);
  const online = useOnline();

  const load = useCallback(async (find: () => Promise<View>) => {
    lastFind.current = find;
    attempts.current += 1;
    const attempt = attempts.current;
    // «Reintentar» does not stop a slow request, so a late answer of an older one is ignored.
    const show = (next: View) => {
      if (attempt === attempts.current) setView(next);
    };
    show({ name: 'loading', attempt, failed: false });
    show(await find().catch((): View => ({ name: 'loading', attempt, failed: true })));
  }, []);

  useEffect(() => {
    load(findStart);
  }, [load]);

  const failed = view.name === 'loading' && view.failed;
  // Only the return of the connection retries by itself; any other failure waits for the person.
  const wasOnline = useRef(online);
  useEffect(() => {
    const returned = online && !wasOnline.current;
    wasOnline.current = online;
    if (returned && failed) load(lastFind.current);
  }, [online, failed, load]);

  switch (view.name) {
    case 'loading':
      return (
        <LoadingScreen
          key={view.attempt}
          failed={view.failed}
          onRetry={() => load(lastFind.current)}
        />
      );
    case 'code':
      return <CodeScreen onRedeemed={() => load(findProfiles)} />;
    case 'profiles': {
      const { profiles } = view;
      return (
        <ProfilesScreen
          profiles={profiles}
          onPick={(profile) => setView({ name: 'pin', profile, profiles })}
        />
      );
    }
    case 'pin': {
      const { profiles } = view;
      return (
        <PinScreen
          profile={view.profile}
          onBack={() => setView({ name: 'profiles', profiles })}
          onEntered={(me) => setView(viewOf(me))}
          onRejected={() => load(findProfiles)}
        />
      );
    }
    case 'choose-pin': {
      const { me } = view;
      return (
        <ChoosePinScreen
          onChosen={() => setView({ name: 'home', me: { ...me, mustChoosePin: false } })}
          onRejected={() => load(findStart)}
        />
      );
    }
    case 'home':
      return <HomeScreen me={view.me} onLeft={() => load(findProfiles)} />;
  }
}
