import { fromArtLegend } from '../../app/art-legend';
import { PixelArt } from '../../app/pixel-art';
import { HEART_EMPTY, HEART_FULL } from '../../app/visit-icon-maps';

/** The hearts of a friendship, full or not. */
export const HEARTS = 5;

export const FRIENDSHIP = 'Amistad';
export const heartsText = (level: number): string => `${level} de ${HEARTS}`;

const FULL_ART = fromArtLegend(HEART_FULL);
const EMPTY_ART = fromArtLegend(HEART_EMPTY);

interface HeartsProps {
  /** How many are painted full, from the first. */
  readonly full: number;
  readonly scale: 1 | 2;
}

/** The five in a row. Not heard: whoever uses them says the level. */
export const Hearts = ({ full, scale }: HeartsProps) => (
  <span class="hearts" aria-hidden="true">
    {Array.from({ length: HEARTS }, (_, index) => (
      <span key={index} data-heart={index < full ? 'full' : 'empty'}>
        <PixelArt rows={index < full ? FULL_ART : EMPTY_ART} scale={scale} inTextColour />
      </span>
    ))}
  </span>
);

interface HeartMeterProps {
  /** As the server has worked it out. */
  readonly level: number;
  /** Those painted by now, while they fill one by one. It is heard with its level from the start. */
  readonly full?: number;
}

/** Heard as «Amistad, 2 de 5». */
export const HeartMeter = ({ level, full = level }: HeartMeterProps) => (
  // biome-ignore lint/a11y/useSemanticElements: `meter` cannot be drawn in hearts.
  <div
    role="meter"
    aria-label={FRIENDSHIP}
    aria-valuemin={0}
    aria-valuemax={HEARTS}
    aria-valuenow={level}
    aria-valuetext={heartsText(level)}
  >
    <Hearts full={full} scale={2} />
  </div>
);
