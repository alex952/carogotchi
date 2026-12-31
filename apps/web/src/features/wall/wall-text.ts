import { findEmote } from '@caromagotchi/content/emotes';
import type { WallEntry } from '@caromagotchi/contracts/wall';
import type { Stage } from '../../scene/manifest';
import { hasWallIcon, type WallIconName } from './wall-icon';

/** How an entry is told: with the names of now, and without a plural or a gender (R297). */
export interface Told {
  readonly sentence: string;
  /** The name of the Emote, which is only heard. */
  readonly emote?: string;
  readonly icon: WallIconName;
  readonly species: string;
  readonly stage: Stage;
}

/** For one whose Species nobody says, which `Sprite` then draws as any other that it lacks. */
const NO_SPECIES = 'unknown';

/** What a help did, by its `kind`. The last one is for a kind that this web does not know. */
function helpOf(kind: string | undefined): { readonly verb: string; readonly icon: WallIconName } {
  switch (kind) {
    case 'feed':
      return { verb: 'dio de comer a', icon: 'help-feed' };
    case 'clean':
      return { verb: 'limpió a', icon: 'help-clean' };
    case 'cheer':
      return { verb: 'animó a', icon: 'help-cheer' };
    default:
      return { verb: 'ayudó a', icon: 'help-cheer' };
  }
}

/** The name and the icon of an Emote, or neither if this web lacks one of them. */
function emoteOf(id: string | undefined): Pick<Told, 'emote' | 'icon'> {
  const icon = `emote-${id}`;
  const emote = id === undefined ? undefined : findEmote(id);
  return emote && hasWallIcon(icon) ? { emote: emote.name, icon } : { icon: 'emote' };
}

/** Nothing for a `type` that this web does not know (AD-44), or without those that its sentence names. */
export function tell(entry: WallEntry): Told | undefined {
  const { type, carogotchi, owner, detail } = entry;
  if (type === 'egg.granted') {
    if (!owner) return;
    return {
      sentence: `${owner.displayName} tiene un huevo ${detail.origin === 'friendship' ? 'de amistad' : 'nuevo'}`,
      icon: 'wall-egg',
      species: detail.speciesId ?? carogotchi?.speciesId ?? NO_SPECIES,
      stage: 'egg',
    };
  }
  if (!carogotchi) return;
  const pet = carogotchi.name ?? 'un huevo';
  const actor = entry.actor?.displayName;
  const drawing = { species: carogotchi.speciesId, stage: carogotchi.stage };
  switch (type) {
    case 'carogotchi.hatched':
      return {
        ...drawing,
        sentence: `Ha nacido ${pet}`,
        icon: 'wall-hatch',
        stage: 'baby',
      };
    case 'carogotchi.evolved':
      return { ...drawing, sentence: `${pet} ya es adulto`, icon: 'wall-evolve', stage: 'adult' };
    case 'carogotchi.became_sick':
      return { ...drawing, sentence: `${pet} ha enfermado`, icon: 'wall-sick' };
    case 'interaction.date':
      return entry.other
        ? {
            ...drawing,
            sentence: `${entry.other.name ?? 'un huevo'} y ${pet} tuvieron una cita`,
            icon: 'date',
          }
        : undefined;
  }
  if (!actor) return;
  switch (type) {
    case 'visit.made':
      return { ...drawing, sentence: `${actor} visitó a ${pet}`, icon: 'wall-visit' };
    case 'interaction.help': {
      const { verb, icon } = helpOf(detail.kind);
      return { ...drawing, sentence: `${actor} ${verb} ${pet}`, icon };
    }
    case 'interaction.gift':
      return { ...drawing, sentence: `${actor} hizo un regalo a ${pet}`, icon: 'gift' };
    case 'interaction.emote':
      return { ...drawing, ...emoteOf(detail.emoteId), sentence: `${actor} saludó a ${pet}` };
  }
}

/** «Noa animó a Brisa, Ayer», and with an Emote «Noa saludó a Brisa: Risa, Ayer». */
export const heardAs = ({ sentence, emote }: Told, day: string): string =>
  `${sentence}${emote ? `: ${emote}` : ''}, ${day}`;
