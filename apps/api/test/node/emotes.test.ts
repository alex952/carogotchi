/**
 * The six Emotes are written in three places, and agree: the closed list of the contract, their names in
 * the content and their icons in the web (E06-REQ-74, E06-REQ-86, D-E06-23).
 */
import { emotes } from '@caromagotchi/content/emotes';
import { emoteIdSchema } from '@caromagotchi/contracts/interactions';
import { expect, it } from 'vitest';
import { EMOTE_ICONS } from '../../../web/src/app/visit-icon-maps.ts';

it('E06-REQ-74 (D-E06-23): the content has a name for each id of the contract, in its order', () => {
  expect(emotes.map(({ id }) => id)).toEqual(emoteIdSchema.options);
});

it('E06-REQ-86: each one has its icon', () => {
  expect(Object.keys(EMOTE_ICONS)).toEqual(emotes.map(({ id }) => id));
});
