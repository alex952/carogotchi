import type { Me } from '@caromagotchi/contracts/auth';
import { type AdminFamily, type AdminMember, groupNameSchema } from '@caromagotchi/contracts/clan';
import { useEffect, useState } from 'preact/hooks';
import { isApiError, isPinTemporary } from '../../app/api-client';
import { BackRow, Button } from '../../app/button';
import { NameForm } from '../../app/name-form';
import { Screen } from '../../app/screen';
import { roleOf } from '../admin-family/family-members';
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
import { RetiredMembers } from './retired-members';
import { useListing } from './use-listing';

interface AdminClanScreenProps extends AdministrationProps {
  /** The Clan has another name: every screen of the session shows the new one. */
  readonly onUpdated: (me: Me) => void;
  /** To «Cómo va el clan». */
  readonly onProgress: () => void;
}

const OWN_CODE_ANNULLED = 'Es tu familia. Saca un código nuevo antes de salir.';
const OWN_CODE_REPLACED =
  'Es tu familia. Apunta el código nuevo: lo necesitarás para volver a entrar.';
const OWN_SESSIONS = 'Es tu familia. Tú también saldrás.';

export function AdminClanScreen(props: AdminClanScreenProps) {
  const { me, onBack, onUpdated, onProgress } = props;
  const [renaming, setRenaming] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showingRetired, setShowingRetired] = useState(false);
  /** The Families of those who came back here. Only one without a code has something to say. */
  const [reactivatedIn, setReactivatedIn] = useState<readonly string[]>([]);
  const administration = useAdministration({ ...props, readAgain: listFamilies });
  const { round, refresh, refuse, busy, held, act, ask, succeed, forget, reveal } = administration;
  const { frame, sendToEnter, messageAt, retryAt, isNameRefused } = administration;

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

  /** For whoever was retired: replacing the code would keep the passes, so it is annulled first. */
  const changeCode = ({ id, name }: AdminFamily) =>
    act(id, async (signal) => {
      try {
        await annulFamilyCode(id);
      } catch (error) {
        // Annulled by an earlier try, whose second half failed.
        if (!isApiError(error, 'state_changed')) throw error;
      }
      // If the other half fails, the Family offers «Emitir código».
      refresh();
      const { familyCode } = await issueFamilyCode(id);
      if (signal.aborted) return;
      refresh();
      showCode(name, familyCode);
    });

  const askAboutCode = async (listed: AdminFamily, signal: AbortSignal, focusName: () => void) => {
    // The code may have been annulled since the list was read. Without an answer, that one stands.
    const families = await listFamilies().catch(() => []);
    if (signal.aborted) return;
    const family = families.find(({ id }) => id === listed.id) ?? listed;
    // Without an active code, whoever was retired has no way in.
    if (family.hasActiveCode) {
      // What comes next is about the Family, and the card of the Member goes away.
      focusName();
      ask(
        {
          text: '¿Cambiar también el código?',
          warning: isOwn(family) ? OWN_CODE_REPLACED : undefined,
          yes: 'Anular y emitir otro',
          no: 'Ahora no',
          danger: true,
        },
        () => changeCode(family),
      );
    }
    succeed();
  };

  const changeRole = (family: AdminFamily, member: AdminMember) => {
    const change = (role: 'member' | 'family_admin') =>
      act(family.id, async () => {
        try {
          await setMemberRole(member.id, { role });
        } catch (error) {
          if (!isPinTemporary(error)) throw error;
          return sendToEnter(roleOf(member.id));
        }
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
        focusHome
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
            notice={messageAt('create', { taken: 'Esa familia ya está' })}
            nameRefused={isNameRefused('create')}
            onEdit={forget}
            onSubmit={create}
          />
          {retryAt('create')}
        </>
      )}
      <Button
        focusHome
        expanded={showingRetired}
        onClick={() => {
          setShowingRetired(!showingRetired);
          forget();
        }}
      >
        Miembros retirados
      </Button>
      {showingRetired && (
        <RetiredMembers
          administration={administration}
          onLeft={() => setShowingRetired(false)}
          onReactivated={(familyId) => setReactivatedIn((before) => [...before, familyId])}
        />
      )}
      <Button disabled={held} onClick={onProgress}>
        Cómo va el clan
      </Button>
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
            needsCode={!family.hasActiveCode && reactivatedIn.includes(family.id)}
            onRetired={(signal, focusName) => askAboutCode(family, signal, focusName)}
            onRole={(member) => changeRole(family, member)}
          />
        ))}
      </ul>
    </Screen>,
  );
}
