import type { Context } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import type { AccessTokens } from '../features/clan/access';
import type { HttpEnv } from './context';

const SESSION = '__Host-session';
const DEVICE = '__Host-device';

const ATTRIBUTES = { path: '/', secure: true, httpOnly: true, sameSite: 'Strict' } as const;

// The server decides the real expiry: these only have to last longer.
const SESSION_MAX_AGE = 31_536_000;
const DEVICE_MAX_AGE = 34_560_000;

/** What a command does to the access cookies. An absent key leaves that cookie as it is. */
export interface CookieChanges {
  /** A new token, or `null` to remove the cookie. */
  readonly session?: string | null;
  /** Never removed: the next pass inherits the history of an annulled or released one. */
  readonly device?: string;
}

export function readTokens(context: Context<HttpEnv>): AccessTokens {
  return { session: getCookie(context, SESSION), device: getCookie(context, DEVICE) };
}

export function writeCookies(context: Context<HttpEnv>, { session, device }: CookieChanges): void {
  if (session === null) setCookie(context, SESSION, '', { ...ATTRIBUTES, maxAge: 0 });
  else if (session)
    setCookie(context, SESSION, session, { ...ATTRIBUTES, maxAge: SESSION_MAX_AGE });
  if (device) setCookie(context, DEVICE, device, { ...ATTRIBUTES, maxAge: DEVICE_MAX_AGE });
}
