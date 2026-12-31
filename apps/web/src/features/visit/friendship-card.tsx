import type { FriendshipSummary } from '@caromagotchi/contracts/interactions';
import { fromArtLegend } from '../../app/art-legend';
import { PixelArt } from '../../app/pixel-art';
import { FRIENDSHIP_EGG } from '../../app/visit-icon-maps';
import { FRIENDSHIP, HeartMeter } from './hearts';

const EGG_ART = fromArtLegend(FRIENDSHIP_EGG);

/** The one with the most points and, of two alike, the first of the list. */
const bestOf = (friendships: readonly FriendshipSummary[]): FriendshipSummary | undefined =>
  friendships.reduce<FriendshipSummary | undefined>(
    (best, one) => (best && best.points >= one.points ? best : one),
    undefined,
  );

interface FriendshipCardProps {
  /** Those of whoever visits with the one that is visited. */
  readonly friendships: readonly FriendshipSummary[];
  /** Whether they are of different Families: only those win eggs, also with the five full. */
  readonly crossFamily: boolean;
}

/** «Amistad»: the hearts of the best one, without saying whose it is. The meter says the word. */
export const FriendshipCard = ({ friendships, crossFamily }: FriendshipCardProps) => (
  <div class="card friendship-card">
    <span class="title" aria-hidden="true">
      {FRIENDSHIP}
    </span>
    <div class="friendship-line">
      <HeartMeter level={bestOf(friendships)?.level ?? 0} />
      {crossFamily && (
        <span class="friendship-egg" data-friendship-egg aria-hidden="true">
          <PixelArt rows={EGG_ART} scale={2} inTextColour />
        </span>
      )}
    </div>
    <p class="friendship-why">
      {crossFamily
        ? 'Faltan citas para el huevo'
        : 'Los huevos de amistad nacen entre familias distintas'}
    </p>
  </div>
);
