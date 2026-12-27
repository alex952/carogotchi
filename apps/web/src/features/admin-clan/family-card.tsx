import type { AdminFamily, AdminMember, Role } from '@caromagotchi/contracts/clan';
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useState } from 'preact/hooks';
import { isApiError } from '../../app/api-client';
import { Avatar } from '../../app/avatar';
import { Button } from '../../app/button';
import { FailureToast, Notice, RetryButton } from '../../app/notice';
import { useAction } from '../../app/use-action';
import { listFamilyMembers } from './admin-clan-api';

/** The names of the product documents («Shared nouns and seams» of the PRD). */
const ROLE_NAMES: Record<Role, string> = {
  member: 'Miembro',
  family_admin: 'Administrador de Familia',
  clan_admin: 'Administrador del Clan',
};

interface FamilyCardProps {
  readonly family: AdminFamily;
  /** Another value reads the Members again. */
  readonly round: number;
  readonly busy: boolean;
  /** About the last action on this Family. */
  readonly message: ComponentChildren;
  readonly onIssue: () => void;
  readonly onAnnul: () => void;
  readonly onCloseSessions: () => void;
  readonly onRole: (member: AdminMember) => void;
  /** The Members cannot be read, for a reason that is not of this card. */
  readonly onRefused: (error: unknown) => void;
}

export function FamilyCard({
  family,
  round,
  busy,
  message,
  onIssue,
  onAnnul,
  onCloseSessions,
  onRole,
  onRefused,
}: FamilyCardProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li class="card stack">
      <h2 id={id}>
        <Button variant="fold" focusHome expanded={open} onClick={() => setOpen(!open)}>
          <span class="title">{family.name}</span>
          <span aria-hidden="true">{open ? '▲' : '▼'}</span>
        </Button>
      </h2>
      {family.hasActiveCode && (
        <p>
          <span aria-hidden="true">✓</span> Código activo
        </p>
      )}
      <div class="row">
        <Button disabled={busy} describedBy={id} onClick={onIssue}>
          {family.hasActiveCode ? 'Emitir otro' : 'Emitir código'}
        </Button>
        {family.hasActiveCode && (
          <Button disabled={busy} describedBy={id} onClick={onAnnul}>
            Anular
          </Button>
        )}
        <Button disabled={busy} describedBy={id} onClick={onCloseSessions}>
          Cerrar sesiones
        </Button>
      </div>
      {message}
      {open && (
        <MemberList
          familyId={family.id}
          round={round}
          busy={busy}
          onRole={onRole}
          onRefused={onRefused}
        />
      )}
    </li>
  );
}

interface MemberListProps extends Pick<FamilyCardProps, 'round' | 'busy' | 'onRole' | 'onRefused'> {
  readonly familyId: string;
}

function MemberList({ familyId, round, busy, onRole, onRefused }: MemberListProps) {
  const [members, setMembers] = useState<readonly AdminMember[]>();
  const { busy: reading, slow, failed, error, run, retry, cancel } = useAction();
  const id = useId();

  // Not when the functions change, which is on every render.
  useEffect(() => {
    cancel();
    run(async (signal) => {
      try {
        const found = await listFamilyMembers(familyId);
        if (!signal.aborted) setMembers(found);
      } catch (refusal) {
        if (signal.aborted) return;
        if (!isApiError(refusal, 'unauthenticated', 'forbidden')) throw refusal;
        onRefused(refusal);
      }
    });
  }, [familyId, round]);

  return (
    <>
      <Notice reveal={failed && 'failed'}>
        {failed && <FailureToast error={error} />}
        {reading && !members && <p>Un momento…</p>}
      </Notice>
      {(failed || slow) && <RetryButton onRetry={retry} />}
      <ul class="list">
        {members?.map((member) => (
          <li key={member.id} class="row">
            <Avatar id={member.avatarId} />
            <div id={`${id}-${member.id}`} class="member">
              <p class="title">
                <bdi>{member.displayName}</bdi>
              </p>
              <p>{ROLE_NAMES[member.role]}</p>
            </div>
            {member.role !== 'clan_admin' && (
              <Button
                disabled={busy}
                describedBy={`${id}-${member.id}`}
                onClick={() => onRole(member)}
              >
                {member.role === 'member' ? 'Hacer administrador' : 'Quitar administrador'}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
