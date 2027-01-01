import { INVENTED_CLAN_NAME, INVENTED_FAMILY_NAMES } from './invented-names';

/**
 * A valid body for each `POST` that needs a session or a pass, by its registered path: the examples
 * of contract.yaml. The schema is checked before the session, so a test about sessions needs one.
 */
const BODIES: Record<string, object> = {
  '/api/profiles': { displayName: 'Nuevo', avatarId: 'avatar-2', pin: '4071' },
  '/api/me/pin/choose': { newPin: '6284' },
  '/api/me/profile': { avatarId: 'avatar-3' },
  '/api/me/pin/verify': { pin: '4071' },
  '/api/me/pin/change': { currentPin: '4071', newPin: '6284' },
  '/api/clan/rename': { clanName: INVENTED_CLAN_NAME },
  // Not one of the Families of `seedWorld`.
  '/api/families': { name: `${INVENTED_FAMILY_NAMES[1]} Bis` },
  '/api/members/:id/role': { role: 'family_admin' },
  '/api/families/:id/members': { displayName: 'Peque', avatarId: 'avatar-4' },
  '/api/members/:id/rename': { displayName: 'Otro' },
  '/api/carogotchis/adopt': {
    commandId: '0d9e7c1a-5b34-4a8e-9f62-1c7a3e5b8d20',
    memberId: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11',
  },
  '/api/carogotchis/:id/care': {
    commandId: 'a4c2f8e6-1d3b-4f70-b95a-6e0c2a8d4f13',
    action: 'feed',
  },
  '/api/carogotchis/:id/hatch': {
    commandId: 'c7e1a3b5-8d2f-4c96-a041-5f7b9d1e3a68',
    name: 'Musgo',
  },
  '/api/carogotchis/:id/evolve': { commandId: 'e3b7d9f1-2a4c-4e85-8b16-9c0d2f4a6e57' },
  '/api/carogotchis/:id/rest': { commandId: '5b1f7c93-4e2a-4d68-9a07-3c8e6f1d2b45' },
  '/api/carogotchis/:id/come-home': { commandId: '8d4a2e60-7b9c-4f13-b582-1e6f3a5c9d70' },
  '/api/carogotchis/:id/help': {
    commandId: '5e2a9c41-7b06-4d83-a1f5-9c3e6b0d2a47',
    memberId: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11',
    kind: 'feed',
  },
  '/api/carogotchis/:id/gift': {
    commandId: 'b17d4e92-0c5a-4f68-9b23-e8a1c6d40f35',
    memberId: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11',
    itemId: 'tirita',
  },
  '/api/carogotchis/:id/emote': {
    commandId: '2c8f6a13-94d7-4b0e-8d52-a7b3e1f09c64',
    memberId: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11',
    emoteId: 'animo',
  },
  '/api/carogotchis/:id/date': {
    commandId: 'b2f6d8a0-4c19-4e73-95bd-1a7e3c5f8d46',
    memberId: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11',
    withCarogotchiId: '3f9e1c22-8a4b-4d67-9c15-6b0e2f7a5d31',
  },
  // 0 is never over the last one, whatever has happened.
  '/api/while-away/seen': { memberId: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11', upToSeq: 0 },
  '/api/eggs/:id/claim': { commandId: '3b6d0f4c-8e12-4a39-85d7-9f1a2e4c7b60' },
  '/api/carogotchis/:id/rename': {
    memberId: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11',
    name: 'Brote',
  },
};

/** What a `GET` cannot go without in its query, which is checked before the session as a body is. */
const QUERIES: Record<string, string> = { '/api/wall': '?scope=clan' };

/** By its registered path. Empty for those that need nothing. */
export const exampleQuery = (path: string): string => QUERIES[path] ?? '';

/** The routes that take no data receive an empty object. */
export const exampleBody = (path: string): object => BODIES[path] ?? {};
