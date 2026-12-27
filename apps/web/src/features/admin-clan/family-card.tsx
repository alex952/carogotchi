import type { Me } from '@caromagotchi/contracts/auth';
import type { AdminFamily, AdminMember } from '@caromagotchi/contracts/clan';
import { useId, useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { Notice } from '../../app/notice';
import { FamilyMembers, type FamilyMembersProps } from '../admin-family/family-members';
import type { Administration } from '../admin-family/use-administration';

interface FamilyCardProps {
  readonly me: Me;
  readonly family: AdminFamily;
  /** Messages about this Family go to the place with its id. */
  readonly administration: Administration;
  readonly onIssue: () => void;
  readonly onAnnul: () => void;
  readonly onCloseSessions: () => void;
  readonly onRetired: FamilyMembersProps['onRetired'];
  readonly onRole: (member: AdminMember) => void;
}

export function FamilyCard({
  me,
  family,
  administration,
  onIssue,
  onAnnul,
  onCloseSessions,
  onRetired,
  onRole,
}: FamilyCardProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const { busy, messageAt, retryAt, mustSee } = administration;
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
      <Notice reveal={mustSee(family.id) && 'message'}>{messageAt(family.id)}</Notice>
      {retryAt(family.id)}
      {open && (
        <FamilyMembers
          me={me}
          familyId={family.id}
          administration={administration}
          onRetired={onRetired}
          aside={(member, describedBy) => (
            <Button disabled={busy} describedBy={describedBy} onClick={() => onRole(member)}>
              {member.role === 'member' ? 'Hacer administrador' : 'Quitar administrador'}
            </Button>
          )}
        />
      )}
    </li>
  );
}
