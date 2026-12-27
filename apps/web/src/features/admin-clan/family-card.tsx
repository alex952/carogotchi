import type { Me } from '@caromagotchi/contracts/auth';
import type { AdminFamily, AdminMember } from '@caromagotchi/contracts/clan';
import { useId, useRef, useState } from 'preact/hooks';
import { Button } from '../../app/button';
import { Notice, WarningCard } from '../../app/notice';
import { FamilyMembers } from '../admin-family/family-members';
import type { Administration } from '../admin-family/use-administration';

interface FamilyCardProps {
  readonly me: Me;
  readonly family: AdminFamily;
  /** Messages about this Family go to the place with its id. */
  readonly administration: Administration;
  readonly onIssue: () => void;
  readonly onAnnul: () => void;
  readonly onCloseSessions: () => void;
  /** Somebody who was reactivated cannot enter until the Family has a code. */
  readonly needsCode: boolean;
  /** `focusName` leaves the focus on the name of the Family. */
  readonly onRetired: (signal: AbortSignal, focusName: () => void) => Promise<void>;
  readonly onRole: (member: AdminMember) => void;
}

export function FamilyCard({
  me,
  family,
  administration,
  needsCode,
  onIssue,
  onAnnul,
  onCloseSessions,
  onRetired,
  onRole,
}: FamilyCardProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const { busy, covered, keepInView, messageAt, retryAt, mustSee } = administration;
  const name = useRef<HTMLHeadingElement>(null);
  const focusName = () => name.current?.querySelector('button')?.focus({ preventScroll: true });
  const message = messageAt(family.id);
  const toReveal = mustSee(family.id) ? 'message' : needsCode && !covered && 'code';
  return (
    <li class="card stack">
      <h2 ref={name} id={id}>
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
      <Notice reveal={toReveal} onRevealed={keepInView}>
        {message ??
          (needsCode && (
            <WarningCard>No tiene código. Emite uno para que pueda entrar.</WarningCard>
          ))}
      </Notice>
      {retryAt(family.id)}
      {open && (
        <FamilyMembers
          me={me}
          familyId={family.id}
          administration={administration}
          onRetired={(signal) => onRetired(signal, focusName)}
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
