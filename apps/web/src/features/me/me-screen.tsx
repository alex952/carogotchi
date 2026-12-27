import type { Me } from '@caromagotchi/contracts/auth';
import { useLayoutEffect, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { BackRow, Button } from '../../app/button';
import { Icon } from '../../app/icon';
import { prefersLessMotion, setLessMotion } from '../../app/less-motion';
import { DoneCard, ErrorCard, FailureToast, RetryButton } from '../../app/notice';
import { type ProfileDraft, ProfileForm } from '../../app/profile-form';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { useSettled } from '../../app/use-settled';
import { logout } from '../entry/entry-api';
import { updateProfile } from './me-api';

interface MeScreenProps {
  readonly me: Me;
  /** The person comes from changing the PIN. */
  readonly pinChanged: boolean;
  /** The person did something else, or leaves: the new PIN is no longer news. */
  readonly onMovedOn: () => void;
  readonly onBack: () => void;
  /** The name or the avatar changed: every screen of the session shows the new one. */
  readonly onUpdated: (me: Me) => void;
  readonly onChangePin: () => void;
  /** To Clan (administración). Only the clan admin has the way there. */
  readonly onAdminClan: () => void;
  /** To «Mi Familia». Only a family admin has the way there. */
  readonly onAdminFamily: () => void;
  /** The session is of another profile: another window entered with it. */
  readonly onSomebodyElse: () => void;
  /** «Salir» closed the session. */
  readonly onLeft: () => void;
  /** The session is over. */
  readonly onClosed: (error: unknown) => void;
}

export function MeScreen({
  me,
  pinChanged,
  onMovedOn,
  onBack,
  onUpdated,
  onChangePin,
  onAdminClan,
  onAdminFamily,
  onSomebodyElse,
  onLeft,
  onClosed,
}: MeScreenProps) {
  const [result, setResult] = useState<'saved' | 'name_taken' | 'validation_failed'>();
  const [lessMotion, setMotion] = useState(prefersLessMotion);
  const { busy, slow, failed, error, run, retry, dismiss } = useAction();
  const settled = useSettled();

  useLayoutEffect(() => onMovedOn, [onMovedOn]);

  const forget = () => {
    setResult(undefined);
    onMovedOn();
    dismiss();
  };

  const save = async (draft: ProfileDraft, signal: AbortSignal) => {
    try {
      const saved = await updateProfile(draft);
      if (saved.id === me.id) onUpdated(saved);
      else if (!signal.aborted) return onSomebodyElse();
    } catch (refusal) {
      // Who left does not wait for it, and somebody else may be here.
      if (signal.aborted) return;
      if (isApiError(refusal, 'unauthenticated')) return onClosed(refusal);
      if (isApiError(refusal, 'name_taken')) return setResult('name_taken');
      if (isApiError(refusal, 'validation_failed')) return setResult('validation_failed');
      throw refusal;
    }
    setResult('saved');
  };

  const leave = async () => {
    await logout();
    onLeft();
  };

  const message = () => {
    if (failed) return <FailureToast error={error} />;
    if (busy) return <p>Un momento…</p>;
    switch (result) {
      case 'saved':
        return <DoneCard>Guardado</DoneCard>;
      case 'name_taken':
        return <ErrorCard>Ese nombre ya está</ErrorCard>;
      case 'validation_failed':
        return <ErrorCard>Ese nombre no vale</ErrorCard>;
      default:
        return pinChanged && settled && <DoneCard>PIN cambiado</DoneCard>;
    }
  };

  return (
    <Screen title="Yo" before={<BackRow onClick={onBack} />}>
      <ProfileForm
        initial={me}
        nameLabel="Tu nombre"
        avatarLabel="Tu dibujo"
        submitLabel="Guardar"
        disabled={busy}
        nameRefused={result === 'name_taken' || result === 'validation_failed'}
        notice={message()}
        onEdit={forget}
        onSubmit={(draft) => run((signal) => save(draft, signal))}
      />
      {(failed || slow) && <RetryButton onRetry={retry} />}
      <Button disabled={busy} onClick={onChangePin}>
        Cambiar PIN
      </Button>
      <label class="toggle">
        <input
          class="toggle-box"
          type="checkbox"
          checked={lessMotion}
          onChange={(event) => {
            setLessMotion(event.currentTarget.checked);
            setMotion(event.currentTarget.checked);
          }}
        />
        Menos movimiento
      </label>
      {me.role === 'family_admin' && (
        <Button disabled={busy} onClick={onAdminFamily}>
          Mi Familia
        </Button>
      )}
      {me.role === 'clan_admin' && (
        <Button disabled={busy} onClick={onAdminClan}>
          Administrar el clan
        </Button>
      )}
      <Button
        disabled={busy}
        onClick={() => {
          forget();
          run(leave);
        }}
      >
        <Icon name="leave" />
        Salir
      </Button>
    </Screen>
  );
}
