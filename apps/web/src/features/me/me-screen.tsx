import type { Me } from '@caromagotchi/contracts/auth';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { BackRow, Button } from '../../app/button';
import { Icon } from '../../app/icon';
import { prefersLessMotion, setLessMotion } from '../../app/less-motion';
import { DoneCard, ErrorCard, FailureToast, Notice, RetryButton, Toast } from '../../app/notice';
import { type ProfileDraft, ProfileForm } from '../../app/profile-form';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { type OnCover, useCover } from '../../app/use-cover';
import { useSettled } from '../../app/use-settled';
import { useToasts } from '../../app/use-toasts';
import { useTouchHold } from '../../app/use-touch-hold';
import { logout } from '../entry/entry-api';
import { InstallRow } from '../install/install-row';
import { InstallSheet } from '../install/install-sheet';
import { onInstalled, useInstall } from '../install/install-store';
import { installedMessage, notOpenedMessage } from '../install/install-text';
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
  /** What back closes before it leaves «Yo», while there is something. */
  readonly onCover: OnCover;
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
  onCover,
  onSomebodyElse,
  onLeft,
  onClosed,
}: MeScreenProps) {
  const [result, setResult] = useState<'saved' | 'name_taken' | 'validation_failed'>();
  const [lessMotion, setMotion] = useState(prefersLessMotion);
  const { busy, slow, failed, error, run, retry, dismiss } = useAction();
  const settled = useSettled();
  const install = useInstall();
  /** The steps of iOS, while they are open: the row, which opened them. */
  const [stepsOpener, setStepsOpener] = useState<HTMLElement>();
  const closeSteps = () => setStepsOpener(undefined);
  useCover(!!stepsOpener, closeSteps, onCover);
  const [isHolding, hold] = useTouchHold();
  /** What is said of installing, after «Salir». */
  const { told, toldKey, tellWins } = useToasts(!!stepsOpener);
  useLayoutEffect(() => onInstalled(() => tellWins([installedMessage()])), []);

  const motionBox = useRef<HTMLInputElement>(null);
  const adminButton = useRef<HTMLButtonElement>(null);
  const hasRow = install.mode === 'available' || install.mode === 'ios';
  const hadRow = useRef(hasRow);
  const rowControl = useRef<HTMLButtonElement>(null);
  // As it is before this render takes the row away: afterwards it cannot be told from nobody having it.
  const isInRow = !!rowControl.current && rowControl.current === document.activeElement;
  useLayoutEffect(() => {
    const isGone = hadRow.current && !hasRow;
    hadRow.current = hasRow;
    if (!isGone) return;
    // «Salir» moves up into its place.
    hold();
    if (!isInRow) {
      // It stays where it was (R471). Nowhere is the same as the screen, where `useKeptFocus` lets it be:
      // it could remember the row as the last that had it, and would give it to the notice.
      if (document.activeElement === document.body) {
        motionBox.current?.closest('main')?.focus({ preventScroll: true });
      }
      return;
    }
    // Not for `useKeptFocus`, which knows nothing of a box without words.
    (adminButton.current ?? motionBox.current)?.focus({ preventScroll: true });
  }, [hasRow]);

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

  const openDialog = async () => {
    if ((await install.install()) === 'failed') tellWins([notOpenedMessage()]);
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
    <>
      <Screen title="Yo" before={<BackRow onClick={onBack} />} holdsWithTabs={isHolding}>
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
            ref={motionBox}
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
          <Button control={adminButton} disabled={busy} onClick={onAdminFamily}>
            Mi Familia
          </Button>
        )}
        {me.role === 'clan_admin' && (
          <Button control={adminButton} disabled={busy} onClick={onAdminClan}>
            Administrar el clan
          </Button>
        )}
        <InstallRow
          install={install}
          disabled={busy}
          control={rowControl}
          onInstall={openDialog}
          onSteps={setStepsOpener}
        />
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
        {/* It may come long after the row went, and scroll «Salir» under the finger. */}
        <Notice reveal={told?.text ?? false} onRevealed={hold}>
          {told && <Toast key={toldKey} message={told} />}
        </Notice>
      </Screen>
      {stepsOpener && (
        <InstallSheet
          opener={stepsOpener}
          onUnderstood={() => {
            hold();
            closeSteps();
          }}
          onClose={closeSteps}
        />
      )}
    </>
  );
}
