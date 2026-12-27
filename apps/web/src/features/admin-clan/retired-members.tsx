import { displayNameSchema, type RetiredMember } from '@caromagotchi/contracts/clan';
import { useEffect, useId, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { NameForm } from '../../app/name-form';
import { Notice } from '../../app/notice';
import { listRetiredMembers, reactivateMember } from '../admin-family/admin-family-api';
import { ROLE_NAMES } from '../admin-family/family-members';
import { TemporaryPinPanel } from '../admin-family/temporary-pin-panel';
import type { Administration } from '../admin-family/use-administration';
import { useListing } from './use-listing';

/** Where the message goes when its Member is no longer in the list. */
const HERE = 'retired';

const REFUSALS = {
  taken: 'Ese nombre ya está. Pon otro.',
  full: 'No caben más en la familia',
};

/** «3 dic» */
const DAY = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });

interface RetiredMembersProps {
  readonly administration: Administration;
  /** The person did not write the PIN that the list needs. */
  readonly onLeft: () => void;
  readonly onReactivated: (familyId: string) => void;
}

export function RetiredMembers({ administration, onLeft, onReactivated }: RetiredMembersProps) {
  const { round, refuse, askForPin, messageAt, retryAt, mustSee } = administration;
  const { items, read, status } = useListing(listRetiredMembers, refuse, (again) =>
    askForPin(again, onLeft),
  );

  // Not when the functions change, which is on every render.
  useEffect(read, [round]);

  return (
    <>
      <Notice reveal={mustSee(HERE) && 'message'}>{messageAt(HERE)}</Notice>
      {retryAt(HERE)}
      {status}
      <ul class="list">
        {items?.map((member) => (
          <RetiredItem
            key={member.id}
            member={member}
            administration={administration}
            onReactivated={onReactivated}
          />
        ))}
      </ul>
    </>
  );
}

interface RetiredItemProps extends Pick<RetiredMembersProps, 'administration' | 'onReactivated'> {
  readonly member: RetiredMember;
}

function RetiredItem({ member, administration, onReactivated }: RetiredItemProps) {
  /** Their name is taken: they come back with another. */
  const [renaming, setRenaming] = useState(false);
  const { act, ask, forget, refresh, reveal, busy, messageAt, retryAt, mustSee, isNameRefused } =
    administration;
  const id = useId();
  const here = `reactivate ${member.id}`;
  const message = messageAt(here, REFUSALS);

  const reactivate = (displayName?: string) =>
    act(
      here,
      async (signal) => {
        try {
          const { temporaryPin } = await reactivateMember(member.id, { displayName });
          if (signal.aborted) return;
          refresh();
          onReactivated(member.family.id);
          reveal((close) => (
            <TemporaryPinPanel
              memberName={displayName ?? member.displayName}
              temporaryPin={temporaryPin}
              onClose={close}
            />
          ));
        } catch (error) {
          if (!signal.aborted && isApiError(error, 'name_taken')) setRenaming(true);
          throw error;
        }
      },
      HERE,
    );

  const askToReactivate = (displayName?: string) =>
    ask(
      {
        text: (
          <>
            ¿Reactivar a <bdi>{displayName ?? member.displayName}</bdi>? Volverá a su familia.
          </>
        ),
        warning:
          member.role === 'family_admin' ? 'Volverá como administrador de su familia.' : undefined,
        yes: 'Reactivar',
      },
      () => reactivate(displayName),
    );

  return (
    <li class="card stack">
      <div class="row">
        <Avatar id={member.avatarId} />
        <div id={id} class="member">
          <p class="title">
            <bdi>{member.displayName}</bdi>
          </p>
          <p>{ROLE_NAMES[member.role]}</p>
          <p>
            <bdi>{member.family.name}</bdi>
          </p>
          <p>
            <time dateTime={new Date(member.retiredAt).toISOString()}>
              {DAY.format(member.retiredAt)}
            </time>
          </p>
        </div>
      </div>
      {!member.codeAnnulledSince && (
        <p>
          <span aria-hidden="true">!</span> Código sin cambiar
        </p>
      )}
      {renaming ? (
        <NameForm
          label="Nombre"
          schema={displayNameSchema}
          initial={member.displayName}
          submitLabel="Reactivar"
          disabled={busy}
          notice={message}
          nameRefused={isNameRefused(here)}
          onEdit={forget}
          onSubmit={askToReactivate}
        />
      ) : (
        <>
          <Notice reveal={mustSee(here) && 'message'}>{message}</Notice>
          <Button focusHome disabled={busy} describedBy={id} onClick={() => askToReactivate()}>
            Reactivar
          </Button>
        </>
      )}
      {retryAt(here)}
    </li>
  );
}
