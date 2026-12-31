import friendshipJson from './friendship.json';
import { friendshipSchema } from './friendship-schema';

/**
 * What a date gives, and the points of a friendship. Apart from `data.ts`, so that the web takes only
 * them, as `items.ts`.
 */
export const friendship = friendshipSchema.parse(friendshipJson);
