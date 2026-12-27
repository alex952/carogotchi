import type { Me } from '@caromagotchi/contracts/auth';
import { type AdminFamily, type AdminMember, groupNameSchema } from '@caromagotchi/contracts/clan';
import { useEffect, useState } from 'preact/hooks';
import { BackRow, Button } from '../../app/button';
import { NameForm } from '../../app/name-form';
import { Screen } from '../../app/screen';
import { type AdministrationProps, useAdministration } from '../admin-family/use-administration';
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
import { useListing } from './use-listing';

interface AdminClanScreenProps extends AdministrationProps {
  /** The Clan has another name: every screen of the session shows the new one. */
  readonly onUpdated: (me: Me) => void;
}

const OWN_CODE_ANNULLED = 'Es tu familia. Saca un código nuevo antes de salir.';
const OWN_CODE_REPLACED =
  'Es tu familia. Apunta el código nuevo: lo necesitarás para volver a entrar.';
const OWN_SESSIONS = 'Es tu familia. Tú también saldrás.';

export function AdminClanScreen(props: AdminClanScreenProps) {
  const { me, onBack, onUpdated } = props;
  const [renaming, setRenaming] = useState(false);
  const [creating, setCreating] = useState(false);
  const administration = useAdministration(props);
  const { round, refresh, refuse, busy, held, act, ask, succeed, forget, reveal } = administration;
  const { frame, messageAt, retryAt, isNameRefused } = administration;

  const listing = useListing(listFamilies, refuse);
  // Not when the functions change, which is on every render.
  useEffect(listing.read, [round]);

  const finish = () => {
    succeed();
    refresh();
  };

  const showCode = (familyName: string, familyCode: string) =>
    reveal((close) => (
      <CodePanel familyName={familyName} familyCode={familyCode} onClose={close} />
    ));

  const rename = (clanName: string) =>
    act('rename', async () => {
      onUpdated({ ...me, ...(await renameClan({ clanName })) });
      succeed();
    });

  const create = (name: string) =>
    act('create', async (signal) => {
      const { family, familyCode } = await createFamily({ name });
      if (signal.aborted) return;
      setCreating(false);
      refresh();
      showCode(family.name, familyCode);
    });

  const issue = ({ id, name }: AdminFamily) =>
    act(id, async (signal) => {
      const { familyCode } = await issueFamilyCode(id);
      if (signal.aborted) return;
      refresh();
      showCode(name, familyCode);
    });

  const askToReplace = (family: AdminFamily) =>
    ask(
      {
        text: '¿Emitir otro código? El anterior deja de valer.',
        warning: isOwn(family) ? OWN_CODE_REPLACED : undefined,
        yes: 'Emitir otro',
      },
      () => issue(family),
    );

  const askToAnnul = (family: AdminFamily) =>
    ask(
      {
        text: '¿Anular el código? Ya no servirá para entrar. Quien está dentro sigue hasta salir. Para echar a todos, usa «Cerrar sesiones».',
        warning: isOwn(family) ? OWN_CODE_ANNULLED : undefined,
        yes: 'Anular',
        danger: true,
      },
      () =>
        act(family.id, async () => {
          await annulFamilyCode(family.id);
          finish();
        }),
    );

  const askToCloseSessions = (family: AdminFamily) =>
    ask(
      {
        text: '¿Cerrar las sesiones de esta familia?',
        warning: isOwn(family) ? OWN_SESSIONS : undefined,
        yes: 'Cerrar',
      },
      () =>
        act(family.id, async () => {
          await closeFamilySessions(family.id);
          finish();
        }),
    );

  const changeRole = (family: AdminFamily, member: AdminMember) => {
    const change = (role: 'member' | 'family_admin') =>
      act(family.id, async () => {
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
  };

  const isOwn = (family: AdminFamily) => family.id === me.family.id;

  return frame(
    <Screen title={me.clanName} before={<BackRow disabled={held} onClick={onBack} />}>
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
            disabled={busy}
            notice={messageAt('rename')}
            nameRefused={isNameRefused('rename')}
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
            disabled={busy}
            notice={messageAt('create', 'Esa familia ya está')}
            nameRefused={isNameRefused('create')}
            onEdit={forget}
            onSubmit={create}
          />
          {retryAt('create')}
        </>
      )}
      {listing.status}
      <ul class="list">
        {!listing.items && !listing.failed && <li class="skeleton" aria-hidden="true" />}
        {listing.items?.map((family) => (
          <FamilyCard
            key={family.id}
            me={me}
            family={family}
            administration={administration}
            onIssue={() => (family.hasActiveCode ? askToReplace(family) : issue(family))}
            onAnnul={() => askToAnnul(family)}
            onCloseSessions={() => askToCloseSessions(family)}
            onRole={(member) => changeRole(family, member)}
          />
        ))}
      </ul>
    </Screen>,
  );
}
