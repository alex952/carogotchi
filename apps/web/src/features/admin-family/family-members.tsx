import type { Me } from '@caromagotchi/contracts/auth';
import {
  type AdminMember,
  type AvatarId,
  displayNameSchema,
  type Role,
} from '@caromagotchi/contracts/clan';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useLayoutEffect, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { NameForm } from '../../app/name-form';
import { Notice } from '../../app/notice';
import { ProfileForm } from '../../app/profile-form';
import { listFamilyMembers } from '../admin-clan/admin-clan-api';
import { useListing } from '../admin-clan/use-listing';
import { addMember, renameMember, resetMemberPin, retireMember } from './admin-family-api';
import { TemporaryPinPanel } from './temporary-pin-panel';
import type { Administration } from './use-administration';

/** The names of the product documents («Shared nouns and seams» of the PRD). */
export const ROLE_NAMES: Record<Role, string> = {
  member: 'Miembro',
  family_admin: 'Administrador de Familia',
  clan_admin: 'Administrador del Clan',
};

const NEW_MEMBER = { displayName: '', avatarId: 'avatar-1' } satisfies {
  displayName: string;
  avatarId: AvatarId;
};

export interface FamilyMembersProps {
  readonly me: Me;
  readonly familyId: string;
  /** Of the screen. Messages about a Member that outlive their form go to the place `familyId`. */
  readonly administration: Administration;
  /** A Member has just been retired: what this person does next. */
  readonly onRetired: (signal: AbortSignal) => void | Promise<void>;
  /** Beside the name of each Member who is not oneself. */
  readonly aside?: (member: AdminMember, describedBy: string) => ComponentChildren;
}

/** The active Members of a Family, for whoever administers it. */
export function FamilyMembers({
  me,
  familyId,
  administration,
  onRetired,
  aside,
}: FamilyMembersProps) {
  const { round, refuse, keepInView } = administration;
  const { items, read, status } = useListing(() => listFamilyMembers(familyId), refuse);

  // Not when the functions change, which is on every render.
  useEffect(read, [familyId, round]);
  // A new name can change the place of its Member.
  useLayoutEffect(keepInView, [items]);

  return (
    <>
      <AddMember familyId={familyId} administration={administration} />
      {status}
      <ul class="list">
        {items?.map((member) => (
          <MemberItem
            key={member.id}
            me={me}
            member={member}
            familyId={familyId}
            administration={administration}
            onRetired={onRetired}
            aside={aside}
          />
        ))}
      </ul>
    </>
  );
}

function AddMember({
  familyId,
  administration,
}: Pick<FamilyMembersProps, 'familyId' | 'administration'>) {
  const [open, setOpen] = useState(false);
  const { act, forget, refresh, reveal, busy, messageAt, retryAt, isNameRefused } = administration;
  const here = `add ${familyId}`;
  return (
    <>
      <Button
        focusHome
        expanded={open}
        onClick={() => {
          setOpen(!open);
          forget();
        }}
      >
        Añadir miembro
      </Button>
      {open && (
        <>
          <ProfileForm
            initial={NEW_MEMBER}
            nameLabel="Nombre"
            avatarLabel="Elige su dibujo"
            submitLabel="Añadir"
            disabled={busy}
            notice={messageAt(here)}
            nameRefused={isNameRefused(here)}
            onEdit={forget}
            onSubmit={(draft) =>
              act(
                here,
                async (signal) => {
                  const { member, temporaryPin } = await addMember(familyId, draft);
                  if (signal.aborted) return;
                  setOpen(false);
                  refresh();
                  reveal((close) => (
                    <TemporaryPinPanel
                      memberName={member.displayName}
                      temporaryPin={temporaryPin}
                      onClose={close}
                    />
                  ));
                },
                familyId,
              )
            }
          />
          {retryAt(here)}
        </>
      )}
    </>
  );
}

/** The place of the messages about the role of a Member. */
export const roleOf = (memberId: string) => `role ${memberId}`;

interface MemberItemProps extends FamilyMembersProps {
  readonly member: AdminMember;
}

/** The name opens the card of the Member, except for oneself: that is what «Yo» is for. */
function MemberItem({ me, member, familyId, administration, onRetired, aside }: MemberItemProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const isOwn = member.id === me.id;
  const name = <bdi>{member.displayName}</bdi>;
  const role = roleOf(member.id);
  return (
    <li class="stack">
      <div class="row">
        <Avatar id={member.avatarId} />
        <div id={id} class="member">
          {isOwn ? (
            <p class="title">{name}</p>
          ) : (
            <Button
              variant="fold"
              focusHome
              expanded={open}
              onClick={() => {
                setOpen(!open);
                administration.forget();
              }}
            >
              <span class="title">{name}</span>
              <span aria-hidden="true">{open ? '▲' : '▼'}</span>
            </Button>
          )}
          <p>{ROLE_NAMES[member.role]}</p>
        </div>
        {!isOwn && aside?.(member, id)}
      </div>
      <Notice compact reveal={administration.mustSee(role) && 'message'}>
        {administration.messageAt(role)}
      </Notice>
      {open &&
        (me.role === 'clan_admin' || member.role === 'member' ? (
          <MemberActions
            member={member}
            describedBy={id}
            familyId={familyId}
            administration={administration}
            onRetired={onRetired}
          />
        ) : (
          <p class="card">Lo restablece quien lleva el clan</p>
        ))}
    </li>
  );
}

interface MemberActionsProps
  extends Pick<MemberItemProps, 'member' | 'familyId' | 'administration' | 'onRetired'> {
  /** What tells its buttons from those of another open card. */
  readonly describedBy: string;
}

function MemberActions({
  member,
  describedBy,
  familyId,
  administration,
  onRetired,
}: MemberActionsProps) {
  const [renaming, setRenaming] = useState(false);
  const { act, ask, forget, refresh, reveal, succeed, busy, messageAt, retryAt, isNameRefused } =
    administration;
  const here = `rename ${member.id}`;

  const rename = (displayName: string) =>
    act(
      here,
      async (signal) => {
        await renameMember(member.id, { displayName });
        if (signal.aborted) return;
        setRenaming(false);
        succeed('done', describedBy);
        refresh();
      },
      familyId,
    );

  const resetPin = () =>
    act(familyId, async (signal) => {
      const { temporaryPin } = await resetMemberPin(member.id);
      if (signal.aborted) return;
      reveal((close) => (
        <TemporaryPinPanel
          memberName={member.displayName}
          temporaryPin={temporaryPin}
          onClose={close}
        />
      ));
    });

  const retire = () =>
    act(familyId, async (signal) => {
      try {
        await retireMember(member.id);
      } catch (error) {
        // Already retired, often by this person with a request whose answer was lost.
        if (!isApiError(error, 'state_changed')) throw error;
      }
      if (signal.aborted) return;
      refresh();
      await onRetired(signal);
    });

  return (
    <div class="card stack">
      <Button
        expanded={renaming}
        disabled={busy}
        describedBy={describedBy}
        onClick={() => {
          setRenaming(!renaming);
          forget();
        }}
      >
        Renombrar
      </Button>
      {renaming && (
        <>
          <NameForm
            label="Nombre"
            schema={displayNameSchema}
            initial={member.displayName}
            submitLabel="Guardar"
            disabled={busy}
            notice={messageAt(here)}
            nameRefused={isNameRefused(here)}
            onEdit={forget}
            onSubmit={rename}
          />
          {retryAt(here)}
        </>
      )}
      <Button
        disabled={busy}
        describedBy={describedBy}
        onClick={() =>
          ask(
            {
              text: (
                <>
                  ¿Restablecer el PIN de <bdi>{member.displayName}</bdi>? Tendrá que elegir otro.
                </>
              ),
              yes: 'Restablecer',
              danger: true,
            },
            resetPin,
          )
        }
      >
        Restablecer PIN
      </Button>
      <Button
        disabled={busy}
        describedBy={describedBy}
        onClick={() =>
          ask(
            {
              text: (
                <>
                  ¿Retirar a <bdi>{member.displayName}</bdi>? Ya no podrá entrar.
                </>
              ),
              yes: 'Retirar',
              danger: true,
            },
            retire,
          )
        }
      >
        Retirar
      </Button>
    </div>
  );
}
