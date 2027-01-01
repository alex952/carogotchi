import {
  type RateLimitedDetails,
  rateLimitedDetailsSchema,
  unauthenticatedDetailsSchema,
} from '@caromagotchi/contracts/auth';
import { pinTemporaryDetailsSchema } from '@caromagotchi/contracts/clan';
import { type ErrorCode, errorEnvelopeSchema } from '@caromagotchi/contracts/errors';
import { tolerant } from '@caromagotchi/contracts/tolerant';

export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    readonly code: ErrorCode,
    readonly details?: Record<string, unknown>,
  ) {
    super(code);
  }
}

type ApiPath = `/api/${string}`;

export function apiGet(path: ApiPath): Promise<unknown> {
  return send(path);
}

/** A read that nobody asked for: it does not keep the session alive (AD-14). */
export function apiRefresh(path: ApiPath): Promise<unknown> {
  return send(path, { headers: { 'X-Refresh': 'auto' } });
}

/** The only way the web sends a `POST`. */
export function apiPost(path: ApiPath, body: unknown, signal?: AbortSignal): Promise<unknown> {
  if (isHeld) return Promise.reject(new Error('The page is reloading'));
  const answer = send(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  posts += 1;
  const settle = () => {
    posts -= 1;
  };
  answer.then(settle, settle);
  return answer;
}

let posts = 0;
let isHeld = false;

/** While they are held, each one fails without leaving. */
export const holdPosts = (held: boolean): void => {
  isHeld = held;
};

/** How many `POST` have left and have no answer yet, whichever screen sent them. */
export const pendingPosts = (): number => posts;

async function send(path: ApiPath, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, init);
  if (response.ok) return response.json();

  // A response from the edge may carry no JSON at all.
  const envelope = errorEnvelopeSchema.safeParse(await response.json().catch(() => null));
  if (!envelope.success) {
    // The Worker always sends the envelope, so this refusal is a limit of the edge.
    if (response.status === 403 || response.status === 429) {
      throw new ApiError('rate_limited', { retryAfterSeconds: 60 } satisfies RateLimitedDetails);
    }
    throw new ApiError('internal');
  }
  throw new ApiError(envelope.data.error.code, envelope.data.error.details);
}

export const isApiError = (error: unknown, ...codes: ErrorCode[]): boolean =>
  error instanceof ApiError && codes.includes(error.code);

/** Whether the session is over because of its age or disuse, and not because somebody closed it. */
export const isSessionExpired = (error: unknown): boolean =>
  error instanceof ApiError &&
  error.code === 'unauthenticated' &&
  tolerant(unauthenticatedDetailsSchema).safeParse(error.details).success;

/** Whether nobody can be named family admin yet: they have not chosen their PIN. */
export const isPinTemporary = (error: unknown): boolean =>
  error instanceof ApiError &&
  error.code === 'state_changed' &&
  tolerant(pinTemporaryDetailsSchema).safeParse(error.details).success;

/** The seconds to wait if the answer is a limit of requests. */
export function rateLimitOf(error: unknown): number | undefined {
  if (!(error instanceof ApiError) || error.code !== 'rate_limited') return;
  return tolerant(rateLimitedDetailsSchema).parse(error.details).retryAfterSeconds;
}
