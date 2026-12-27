import { BackRow } from '../../app/button';
import { Notice } from '../../app/notice';
import { Screen } from '../../app/screen';
import { listFamilyMembers } from '../admin-clan/admin-clan-api';
import { FamilyMembers } from './family-members';
import { type AdministrationProps, useAdministration } from './use-administration';

/** «Mi Familia», for a family admin. */
export function AdminFamilyScreen(props: AdministrationProps) {
  const { me, onBack } = props;
  const here = me.family.id;
  const readAgain = () => listFamilyMembers(here);
  const administration = useAdministration({ ...props, readAgain });
  const { held, frame, succeed, keepInView, messageAt, retryAt, mustSee } = administration;
  return frame(
    <Screen title="Mi Familia" before={<BackRow disabled={held} onClick={onBack} />}>
      <Notice reveal={mustSee(here) && 'message'} onRevealed={keepInView}>
        {messageAt(here)}
      </Notice>
      {retryAt(here)}
      <FamilyMembers
        me={me}
        familyId={here}
        administration={administration}
        onRetired={() => succeed('retired')}
      />
    </Screen>,
  );
}
