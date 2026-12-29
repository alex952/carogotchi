import type { Me } from '@caromagotchi/contracts/auth';
import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';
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
import { FOCUS_HOME } from '../../app/use-kept-focus';
import { lookOf } from '../../scene/look';
import { eggText, petText } from '../../scene/pet-text';
import { Sprite } from '../../scene/sprite';
import { sceneOf } from '../../scene/state';
import { listFamilyMembers } from '../admin-clan/admin-clan-api';
import { useListing } from '../admin-clan/use-listing';
import { listCarogotchisOf } from '../home/home-api';
import { addMember, renameMember, resetMemberPin, retireMember } from './admin-family-api';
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
  const { items, read, status } = useListing(
    async () => (await listFamilyMembers(familyId)).map((member) => ({ member, round })),
    refuse,
  );

  // Not when the functions change, which is on every render.
  useEffect(read, [familyId, round]);
  // A new name can change the place of its Member.
  useLayoutEffect(keepInView, [items]);

  return (
    <>
      <AddMember familyId={familyId} administration={administration} />
      {status}
      <ul class="list">
        {items?.map(({ member, round: listedIn }) => (
          <MemberItem
            key={member.id}
            me={me}
            member={member}
            listedIn={listedIn}
            familyId={familyId}
            administration={administration}
            onRetired={onRetired}
            onGone={read}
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
  const { act, forget, refresh, revealPin, busy, messageAt, retryAt, isNameRefused } =
    administration;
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
                  revealPin(member.displayName, temporaryPin);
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
  /** The round of the list that says that they are an active Member. */
  readonly listedIn: number;
  /** They are no longer an active Member: the list is an old one. */
  readonly onGone: () => void;
}

/** The name opens the card of the Member, except for oneself: that is what «Yo» is for. */
function MemberItem({
  me,
  member,
  listedIn,
  familyId,
  administration,
  onRetired,
  onGone,
  aside,
}: MemberItemProps) {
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
      {open && (
        <>
          {me.role === 'clan_admin' || member.role === 'member' ? (
            <MemberActions
              member={member}
              describedBy={id}
              familyId={familyId}
              administration={administration}
              onRetired={onRetired}
            />
          ) : (
            <p class="card">Lo restablece quien lleva el clan</p>
          )}
          <TheirPets
            member={member}
            listedIn={listedIn}
            familyId={familyId}
            // In Clan (administración) the Family has a heading of its own.
            heading={me.role === 'clan_admin' ? 'h3' : 'h2'}
            administration={administration}
            onGone={onGone}
          />
        </>
      )}
    </li>
  );
}

interface TheirPetsProps
  extends Pick<MemberItemProps, 'member' | 'listedIn' | 'familyId' | 'administration' | 'onGone'> {
  readonly heading: 'h2' | 'h3';
}

/** «Sus Carogotchis»: whoever administers a Member may change their names. */
function TheirPets({
  member,
  listedIn,
  familyId,
  heading: Heading,
  administration,
  onGone,
}: TheirPetsProps) {
  const { refuse, renamePet, busy, messageAt, mustSee, keepInView } = administration;
  const { items, read, status } = useListing(async () => {
    try {
      return (await listCarogotchisOf(member.id)).carogotchis;
    } catch (error) {
      if (isApiError(error, 'not_found')) onGone();
      throw error;
    }
  }, refuse);
  /** Those renamed here, by id: the new name does not wait for another reading. */
  const [renamed, setRenamed] = useState<Readonly<Record<string, CarogotchiView>>>({});
  const id = useId();
  const here = `pets ${member.id}`;

  // After the list of Members and not with it: whoever has just been retired is in it no longer.
  useEffect(read, [member.id, listedIn]);

  const newest = (pet: CarogotchiView): CarogotchiView => {
    const later = renamed[pet.id];
    return later && later.version > pet.version ? later : pet;
  };

  return (
    <div class="card stack pets">
      <Heading class="title" tabIndex={-1} {...FOCUS_HOME}>
        Sus Carogotchis
      </Heading>
      <Notice compact reveal={mustSee(here) && 'message'} onRevealed={keepInView}>
        {messageAt(here)}
      </Notice>
      {status}
      {items?.length === 0 && <p>Aún sin Carogotchi</p>}
      {!!items?.length && (
        <ul class="list">
          {items.map(newest).map((pet) => {
            const nameId = `${id}-${pet.id}`;
            return (
              <li key={pet.id} class="row">
                <span
                  class="pet-thumb"
                  role="img"
                  aria-label={
                    pet.egg ? eggText(pet.egg) : petText(pet.name, pet.stage, sceneOf(pet).phrase)
                  }
                >
                  <Sprite
                    species={pet.speciesId}
                    stage={pet.stage}
                    animation={lookOf(pet).animation}
                    scale={2}
                    still
                  />
                </span>
                <p id={nameId} class="title">
                  {pet.egg ? 'Huevo' : <bdi>{pet.name}</bdi>}
                </p>
                {!pet.egg && (
                  <Button
                    disabled={busy}
                    describedBy={nameId}
                    onClick={(opener) =>
                      renamePet({
                        opener,
                        pet,
                        here,
                        lasting: familyId,
                        keep: nameId,
                        onRenamed: (later) =>
                          setRenamed((before) => ({ ...before, [later.id]: later })),
                      })
                    }
                  >
                    Cambiar nombre
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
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
  const { act, ask, forget, refresh, revealPin, succeed, busy, messageAt, retryAt, isNameRefused } =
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
      revealPin(member.displayName, temporaryPin);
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
