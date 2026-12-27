import type { Me } from '@caromagotchi/contracts/auth';
import { type AdminFamily, groupNameSchema } from '@caromagotchi/contracts/clan';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { isApiError, isSessionExpired } from '../../app/api-client';
import { BackButton, Button } from '../../app/button';
import { ConfirmDialog } from '../../app/confirm-dialog';
import { NameForm } from '../../app/name-form';
import { DoneCard, ErrorCard, FailureToast, Notice, RetryButton } from '../../app/notice';
import { Screen } from '../../app/screen';
import { useAction } from '../../app/use-action';
import { ConfirmPinScreen } from '../me/confirm-pin-screen';
import {
  annulFamilyCode,
  closeFamilySessions,
  createFamily,
  issueFamilyCode,
  listFamilies,
  renameClan,
  setMemberRole,
} from './admin-clan-api';
import { CodePanel } from './code-panel';
import { FamilyCard } from './family-card';

interface AdminClanScreenProps {
  readonly me: Me;
  /** Whether leaving has to wait for an answer. */
  readonly onHold: (held: boolean) => void;
  /** What back closes before it leaves the screen, while there is something. */
  readonly onCover: (close: (() => void) | undefined) => void;
  readonly onBack: () => void;
  /** The Clan has another name: every screen of the session shows the new one. */
  readonly onUpdated: (me: Me) => void;
  /** The server answered `forbidden`: this person does not administer the Clan. */
  readonly onForbidden: () => void;
  /** The session is over, also because this person closed those of their own Family. */
  readonly onClosed: (error: unknown) => void;
  /** The fifth wrong PIN in a row closed the session. */
  readonly onLockedOut: () => void;
}

type Command = (signal: AbortSignal) => Promise<unknown>;

/** Where the message of an action goes: a form, or the card of the Family with that id. */
type Place = 'rename' | 'create' | { readonly familyId: string };

const OWN_CODE = 'Es tu familia. Saca un código nuevo antes de salir.';
const OWN_SESSIONS = 'Es tu familia. Tú también saldrás.';

type Result = 'done' | 'taken' | 'invalid';

/** What takes the place of the screen, which stays behind as it was. */
type Cover =
  | { readonly name: 'pin'; readonly command: Command }
  | { readonly name: 'code'; readonly familyName: string; readonly familyCode: string };

interface Question {
  readonly text: ComponentChildren;
  readonly warning?: string;
  readonly yes: string;
  readonly danger?: boolean;
  readonly onYes: () => void;
}

export function AdminClanScreen({
  me,
  onHold,
  onCover,
  onBack,
  onUpdated,
  onForbidden,
  onClosed,
  onLockedOut,
}: AdminClanScreenProps) {
  const [families, setFamilies] = useState<readonly AdminFamily[]>();
  /** Each time that the lists are read. */
  const [round, setRound] = useState(0);
  const listing = useAction();
  const action = useAction();
  const [place, setPlace] = useState<Place>();
  const [result, setResult] = useState<Result>();
  const [renaming, setRenaming] = useState(false);
  const [creating, setCreating] = useState(false);
  const [question, setQuestion] = useState<Question>();
  const [cover, setCover] = useState<Cover>();

  // An answer can bring a code that is seen only once.
  const held = action.busy && !action.slow;
  useLayoutEffect(() => {
    onHold(held);
    return () => onHold(false);
  }, [held, onHold]);

  const covered = !!question || !!cover;
  useLayoutEffect(() => {
    if (!covered) return;
    onCover(() => {
      setQuestion(undefined);
      setCover(undefined);
    });
    return () => onCover(undefined);
  }, [covered, onCover]);

  /** The focus goes back to what opened the cover, and a cover opens at its top. */
  const behind = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  const hidden = !!cover;
  useLayoutEffect(() => {
    if (hidden) return window.scrollTo(0, 0);
    const target = opener.current;
    opener.current = null;
    if (!(target instanceof HTMLElement)) return;
    if (target.isConnected) target.focus();
    else behind.current?.querySelector('main')?.focus();
  }, [hidden]);
  const show = (next: Cover) => {
    opener.current = document.activeElement;
    setCover(next);
  };

  /** What no action or list can go on after. */
  const refuse = (error: unknown) =>
    isApiError(error, 'forbidden') ? onForbidden() : onClosed(error);

  const refresh = () => {
    setRound((count) => count + 1);
    listing.cancel();
    listing.run(async (signal) => {
      try {
        const found = await listFamilies();
        if (!signal.aborted) setFamilies(found);
      } catch (error) {
        if (signal.aborted) return;
        if (!isApiError(error, 'unauthenticated', 'forbidden')) throw error;
        refuse(error);
      }
    });
  };
  // Once, when the screen opens.
  useEffect(refresh, []);

  const attempt = async (command: Command, signal: AbortSignal) => {
    try {
      await command(signal);
    } catch (error) {
      if (signal.aborted) return;
      if (isApiError(error, 'unauthenticated', 'forbidden')) return refuse(error);
      if (isApiError(error, 'pin_required')) return show({ name: 'pin', command });
      if (isApiError(error, 'validation_failed')) return setResult('invalid');
      // Somebody was faster, perhaps this person with a request whose answer was lost.
      if (isApiError(error, 'state_changed', 'name_taken', 'not_found')) refresh();
      if (isApiError(error, 'name_taken')) return setResult('taken');
      // It already is as it was asked to be.
      if (isApiError(error, 'state_changed')) return setResult('done');
      throw error;
    }
  };

  const send = (command: Command) => action.run((signal) => attempt(command, signal));

  const act = (at: Place, command: Command) => {
    setPlace(at);
    setResult(undefined);
    send(command);
  };

  const forget = () => {
    setResult(undefined);
    action.dismiss();
  };

  const finish = () => {
    setResult('done');
    refresh();
  };

  const rename = (clanName: string) =>
    act('rename', async () => {
      onUpdated({ ...me, ...(await renameClan({ clanName })) });
      setResult('done');
    });

  const create = (name: string) =>
    act('create', async (signal) => {
      const { family, familyCode } = await createFamily({ name });
      if (signal.aborted) return;
      setCreating(false);
      refresh();
      show({ name: 'code', familyName: family.name, familyCode });
    });

  const issue = ({ id, name }: AdminFamily) =>
    act({ familyId: id }, async (signal) => {
      const { familyCode } = await issueFamilyCode(id);
      if (signal.aborted) return;
      refresh();
      show({ name: 'code', familyName: name, familyCode });
    });

  /** Acts only after a «yes». */
  const ask = (asked: Omit<Question, 'onYes'>, onYes: () => void) => {
    forget();
    setQuestion({
      ...asked,
      onYes: () => {
        setQuestion(undefined);
        onYes();
      },
    });
  };

  const messageAt = (here: Place) => {
    const isHere =
      typeof here === 'object' && typeof place === 'object'
        ? here.familyId === place.familyId
        : here === place;
    if (!isHere) return;
    if (action.failed) return <FailureToast error={action.error} />;
    if (action.busy) return <p>Un momento…</p>;
    switch (result) {
      case 'done':
        return <DoneCard>Hecho</DoneCard>;
      case 'taken':
        return <ErrorCard>Esa familia ya está</ErrorCard>;
      case 'invalid':
        return <ErrorCard>Ese nombre no vale</ErrorCard>;
    }
  };

  const retryAt = (here: Place) =>
    (action.failed || action.slow) &&
    messageAt(here) && <RetryButton onRetry={() => action.retry()} />;

  return (
    <>
      <div ref={behind} class="behind" hidden={hidden}>
        <Screen
          title={me.clanName}
          before={
            <div class="row">
              <BackButton disabled={held} onClick={onBack} />
            </div>
          }
        >
          <Button
            expanded={renaming}
            onClick={() => {
              setRenaming(!renaming);
              forget();
            }}
          >
            Cambiar nombre
          </Button>
          {renaming && (
            <>
              <NameForm
                label="Nombre del clan"
                schema={groupNameSchema}
                initial={me.clanName}
                submitLabel="Guardar"
                disabled={action.busy}
                notice={messageAt('rename')}
                nameRefused={place === 'rename' && result === 'invalid'}
                onEdit={forget}
                onSubmit={rename}
              />
              {retryAt('rename')}
            </>
          )}
          <Button
            expanded={creating}
            onClick={() => {
              setCreating(!creating);
              forget();
            }}
          >
            Crear familia
          </Button>
          {creating && (
            <>
              <NameForm
                label="Nombre de la familia"
                schema={groupNameSchema}
                submitLabel="Crear"
                disabled={action.busy}
                notice={messageAt('create')}
                nameRefused={place === 'create' && (result === 'taken' || result === 'invalid')}
                onEdit={forget}
                onSubmit={create}
              />
              {retryAt('create')}
            </>
          )}
          <Notice reveal={listing.failed && 'failed'}>
            {listing.failed && <FailureToast error={listing.error} />}
            {listing.busy && !families && <p>Un momento…</p>}
          </Notice>
          {(listing.failed || listing.slow) && <RetryButton onRetry={() => listing.retry()} />}
          <ul class="list">
            {!families && !listing.failed && <li class="skeleton" aria-hidden="true" />}
            {families?.map((family) => {
              const here = { familyId: family.id };
              const message = messageAt(here);
              const isOwn = family.id === me.family.id;
              return (
                <FamilyCard
                  key={family.id}
                  family={family}
                  round={round}
                  busy={action.busy}
                  message={
                    <>
                      <Notice reveal={(!!result || action.failed) && !!message && 'message'}>
                        {message}
                      </Notice>
                      {retryAt(here)}
                    </>
                  }
                  onIssue={() =>
                    family.hasActiveCode
                      ? ask(
                          {
                            text: '¿Emitir otro código? El anterior deja de valer.',
                            warning: isOwn ? OWN_CODE : undefined,
                            yes: 'Emitir otro',
                          },
                          () => issue(family),
                        )
                      : issue(family)
                  }
                  onAnnul={() =>
                    ask(
                      {
                        text: '¿Anular el código? Ya no servirá para entrar. Quien está dentro sigue hasta salir. Para echar a todos, usa «Cerrar sesiones».',
                        warning: isOwn ? OWN_CODE : undefined,
                        yes: 'Anular',
                        danger: true,
                      },
                      () =>
                        act(here, async () => {
                          await annulFamilyCode(family.id);
                          finish();
                        }),
                    )
                  }
                  onCloseSessions={() =>
                    ask(
                      {
                        text: '¿Cerrar las sesiones de esta familia?',
                        warning: isOwn ? OWN_SESSIONS : undefined,
                        yes: 'Cerrar',
                      },
                      () =>
                        act(here, async () => {
                          await closeFamilySessions(family.id);
                          finish();
                        }),
                    )
                  }
                  onRole={(member) => {
                    const change = (role: 'member' | 'family_admin') =>
                      act(here, async () => {
                        await setMemberRole(member.id, { role });
                        finish();
                      });
                    if (member.role === 'member') return change('family_admin');
                    ask(
                      {
                        text: (
                          <>
                            ¿Quitar a <bdi>{member.displayName}</bdi> como administrador?
                          </>
                        ),
                        yes: 'Quitar',
                      },
                      () => change('member'),
                    );
                  }}
                  onRefused={refuse}
                />
              );
            })}
          </ul>
        </Screen>
      </div>
      {question && (
        <ConfirmDialog
          question={question.text}
          warning={question.warning}
          yes={question.yes}
          danger={question.danger}
          onYes={question.onYes}
          onNo={() => setQuestion(undefined)}
        />
      )}
      {cover?.name === 'pin' && (
        <ConfirmPinScreen
          me={me}
          title="Escribe tu PIN para seguir"
          onHold={onHold}
          onBack={() => setCover(undefined)}
          onConfirmed={() => {
            setCover(undefined);
            send(cover.command);
          }}
          // An expired session goes to the PIN of the same profile, like anywhere else.
          onClosed={(error) => (isSessionExpired(error) ? onClosed(error) : onLockedOut())}
        />
      )}
      {cover?.name === 'code' && <CodePanel {...cover} onClose={() => setCover(undefined)} />}
    </>
  );
}
