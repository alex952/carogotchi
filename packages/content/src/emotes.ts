import emotesJson from './emotes.json';
import { type Emote, emotesSchema } from './emotes-schema';

/** Every Emote ever published. Apart from `data.ts`, so that the web takes only them, as `items.ts`. */
export const emotes = emotesSchema.parse(emotesJson);

/** Also a retired one. `undefined` for an id that this content does not have. */
export const findEmote = (id: string): Emote | undefined => emotes.find((emote) => emote.id === id);
