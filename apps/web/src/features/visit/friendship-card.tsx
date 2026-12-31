import { friendship as rules } from '@caromagotchi/content/friendship';
import type { FriendshipSummary } from '@caromagotchi/contracts/interactions';
import { fromArtLegend } from '../../app/art-legend';
import { PixelArt } from '../../app/pixel-art';
import { FRIENDSHIP_EGG } from '../../app/visit-icon-maps';
import { datesToEgg, datesToEggText } from './dates-to-egg';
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
export function FriendshipCard({ friendships, crossFamily }: FriendshipCardProps) {
  const best = bestOf(friendships);
  return (
    <div class="card friendship-card">
      <span class="title" aria-hidden="true">
        {FRIENDSHIP}
      </span>
      <div class="friendship-line">
        <HeartMeter level={best?.level ?? 0} />
        {crossFamily && (
          <span class="friendship-egg" data-friendship-egg aria-hidden="true">
            <PixelArt rows={EGG_ART} scale={2} inTextColour />
          </span>
        )}
      </div>
      <p class="friendship-why">
        {crossFamily
          ? datesToEggText(datesToEgg(best, rules))
          : 'Los huevos de amistad nacen entre familias distintas'}
      </p>
    </div>
  );
}
