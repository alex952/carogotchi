/** A browser as the API sees it: it keeps the cookies and sends them back. */
import { expect } from 'vitest';
import { type AppOptions, buildApp, ORIGIN } from './app';

export const SESSION = '__Host-session';
export const DEVICE = '__Host-device';
/** `Max-Age` in seconds, from "Cookies and secrets" of CONTRACTS-1.5.md. */
export const SESSION_MAX_AGE = 31_536_000;
export const DEVICE_MAX_AGE = 34_560_000;

export interface SetCookie {
  name: string;
  value: string;
  /** Lower-cased and sorted, because their order and case are not part of the contract. */
  attributes: string[];
}

export function setCookies(response: Response): SetCookie[] {
  return response.headers.getSetCookie().map((header) => {
    const [pair = '', ...attributes] = header.split(';').map((part) => part.trim());
    const equals = pair.indexOf('=');
    return {
      name: pair.slice(0, equals),
      value: pair.slice(equals + 1),
      attributes: attributes.map((attribute) => attribute.toLowerCase()).sort(),
    };
  });
}

/** The single `Set-Cookie` of that name, which must exist. */
export function cookie(response: Response, name: string): SetCookie {
  const found = setCookies(response).filter((c) => c.name === name);
  expect(found, `exactly one Set-Cookie for ${name}`).toHaveLength(1);
  return found[0] as SetCookie;
}

export const cookieAttributes = (maxAge: number) =>
  ['httponly', `max-age=${maxAge}`, 'path=/', 'samesite=strict', 'secure'].sort();

export type App = ReturnType<typeof buildApp>;

export class Browser {
  readonly jar = new Map<string, string>();

  constructor(
    readonly app: App,
    cookies: Record<string, string> = {},
  ) {
    for (const [name, value] of Object.entries(cookies)) this.jar.set(name, value);
  }

  #headers(extra: Record<string, string>) {
    const sent = [...this.jar].map(([name, value]) => `${name}=${value}`).join('; ');
    return { ...(sent ? { cookie: sent } : {}), ...extra };
  }

  async #keep(response: Response) {
    for (const { name, value, attributes } of setCookies(response)) {
      if (attributes.includes('max-age=0') || value === '') this.jar.delete(name);
      else this.jar.set(name, value);
    }
    return response;
  }

  async get(path: string, headers: Record<string, string> = {}) {
    return this.#keep(await this.app.request(path, { headers: this.#headers(headers) }));
  }

  async post(path: string, body: unknown = {}, headers: Record<string, string> = {}) {
    return this.#keep(await this.app.post(path, body, this.#headers(headers)));
  }
}

export const newBrowser = (options: AppOptions = {}) => new Browser(buildApp(options));

export { ORIGIN };
