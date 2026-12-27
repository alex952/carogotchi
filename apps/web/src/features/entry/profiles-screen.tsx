import type { Profile } from '@caromagotchi/contracts/auth';
import { useLayoutEffect, useState } from 'preact/hooks';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { ConfirmDialog } from '../../app/confirm-dialog';
import { FailureToast, Notice, RetryButton } from '../../app/notice';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { releaseDevicePass } from './entry-api';

interface ProfilesScreenProps {
  readonly profiles: readonly Profile[];
  /** What back closes before it leaves the screen, while there is something. */
  readonly onCover: (close: (() => void) | undefined) => void;
  readonly onPick: (profile: Profile) => void;
  readonly onNew: () => void;
  /** This browser no longer has access to the Family. */
  readonly onReleased: () => void;
}

export function ProfilesScreen({
  profiles,
  onCover,
  onPick,
  onNew,
  onReleased,
}: ProfilesScreenProps) {
  const [confirming, setConfirming] = useState(false);
  useLayoutEffect(() => {
    if (!confirming) return;
    onCover(() => setConfirming(false));
    return () => onCover(undefined);
  }, [confirming, onCover]);
  const { busy, slow, failed, error, run, retry } = useAction();
  const release = async () => {
    await releaseDevicePass();
    onReleased();
  };
  return (
    <Screen title="Elegir perfil">
      <ul class="profiles">
        {profiles.map((profile) => (
          <li key={profile.id}>
            <Button variant="profile" disabled={busy} onClick={() => onPick(profile)}>
              <Avatar id={profile.avatarId} />
              <span class="title">{profile.displayName}</span>
            </Button>
          </li>
        ))}
      </ul>
      <Button variant="primary" disabled={busy} onClick={onNew}>
        Soy nuevo
      </Button>
      <Button disabled={busy} onClick={() => setConfirming(true)}>
        Otra familia
      </Button>
      <Notice reveal={failed && 'failed'}>
        {failed && <FailureToast error={error} />}
        {busy && <p>Un momento…</p>}
      </Notice>
      {(failed || slow) && <RetryButton onRetry={retry} />}
      {confirming && (
        <ConfirmDialog
          question="¿Entrar con otra familia?"
          yes="Sí"
          onYes={() => {
            setConfirming(false);
            run(release);
          }}
          onNo={() => setConfirming(false)}
        />
      )}
    </Screen>
  );
}
