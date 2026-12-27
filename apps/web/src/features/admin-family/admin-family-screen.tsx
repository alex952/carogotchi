import { BackRow } from '../../app/button';
import { Notice } from '../../app/notice';
import { Screen } from '../../app/screen';
import { FamilyMembers } from './family-members';
import { type AdministrationProps, useAdministration } from './use-administration';

/** «Mi Familia», for a family admin. */
export function AdminFamilyScreen(props: AdministrationProps) {
  const { me, onBack } = props;
  const administration = useAdministration(props);
  const { held, frame, succeed, messageAt, retryAt, mustSee } = administration;
  const here = me.family.id;
  return frame(
    <Screen title="Mi Familia" before={<BackRow disabled={held} onClick={onBack} />}>
      <Notice reveal={mustSee(here) && 'message'}>{messageAt(here)}</Notice>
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
