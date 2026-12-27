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
};

/** The routes that take no data receive an empty object. */
export const exampleBody = (path: string): object => BODIES[path] ?? {};
