import type { RateLimitedDetails, UnauthenticatedDetails } from '@caromagotchi/contracts/auth';
import { commandIdSchema } from '@caromagotchi/contracts/carogotchi';
import type { ErrorCode, ValidationFailedDetails } from '@caromagotchi/contracts/errors';
import type { Context } from 'hono';
import { type ZodError, type ZodType, z } from 'zod';
import {
  type Access,
  type AccessTokens,
  renewAccess,
  resolveAccess,
} from '../features/clan/access';
import type { PepperedCrypto } from '../features/clan/crypto';
import { runWithRetry } from '../store/commit-batch';
import { hashRequest, type ReceiptKey, readReceipt } from '../store/receipts';
import type { Store } from '../store/store';
import type { HttpEnv } from './context';
import { type CookieChanges, readTokens, writeCookies } from './cookies';
import { ApiError } from './errors';
import type { AppConfig, ClientKey, Clock, RateLimiter, Seed } from './platform-ports';
import {
  type Action,
  type Actor,
  authorise,
  callerOf,
  denialReason,
  type Resource,
} from './policy';

export interface PipelinePorts {
  readonly config: AppConfig;
  readonly store: Store;
  readonly clock: Clock;
  readonly seed: Seed;
  readonly limiter: RateLimiter;
  readonly clientKey: ClientKey;
  readonly peppered: PepperedCrypto;
}

/** Everything a handler knows about the request. The HTTP context is left out on purpose. */
export interface Call<Input> {
  readonly input: Input;
  readonly actor: Actor;
  /** What `authorise` judged. A version guard must use the version read here. */
  readonly resource: Resource;
  /** The cookies as they came, for the commands that close what they point to. */
  readonly tokens: AccessTokens;
  readonly now: number;
  /** For what the rules draw. The same in every attempt. */
  readonly seed: number;
  readonly store: Store;
  readonly peppered: PepperedCrypto;
  /**
   * If this one collides, the answer is `conflict`. Only for a command that nobody may stop by
   * changing something else meanwhile, such as retiring a Member.
   */
  readonly lastAttempt: boolean;
  /** Puts in the log of the request what went wrong in a command that goes on without it. */
  readonly logFailure: (code: ErrorCode) => void;
  /** Only in an `idempotent` route: what `receiptStatement` needs. */
  readonly receipt?: ReceiptKey;
}

/** A handler describes its response. Cookies are written only once the command has committed. */
export interface RouteResult {
  readonly status?: 200 | 201;
  readonly body: object;
  readonly cookies?: CookieChanges;
}

export interface Route<Input = unknown, Reserved = unknown> {
  readonly method: 'GET' | 'POST';
  readonly path: `/api/${string}`;
  readonly action: Action;
  /**
   * Shape of the JSON body or, in a `GET`, of the query, whose values arrive as text. Without it the
   * handler receives no input.
   */
  readonly schema?: ZodType<Input>;
  /** Counts against the limit per IP address. */
  readonly rateLimited?: boolean;
  /**
   * The schema asks for a `commandId`, and the handler puts its `receiptStatement` in its batch. The
   * same request then gets the same answer without running again (AD-41).
   */
  readonly idempotent?: boolean;
  /** Reads what `{id}` points to, on every attempt and before `authorise`. */
  loadResource?(store: Store, id: string): Promise<Resource>;
  /**
   * The write that must not repeat with the attempt (AD-23). It runs after the first `authorise`
   * and its result reaches every attempt. Only a `RetryableStoreError` makes it run again.
   */
  reserve?(call: Call<Input>): Promise<Reserved>;
  /** On a `POST` it runs again from the start when its batch collides. */
  handler(call: Call<Input> & { readonly reserved: Reserved }): RouteResult | Promise<RouteResult>;
}

/** «Orden de una petición» of the E01 epic design: the order of the stages is part of the contract. */
export async function runRoute(
  context: Context<HttpEnv>,
  route: Route,
  ports: PipelinePorts,
): Promise<Response> {
  const { method, action, schema } = route;
  const { store, peppered } = ports;
  const request = context.req.raw;
  const isOperatorRoute = callerOf(action) === 'operator';

  if (isOperatorRoute) await requireOperator(request, ports);
  if (method === 'POST') requireOwnOrigin(request, ports);
  if (route.rateLimited) await requireQuota(request, ports);
  const input =
    schema && validInput(method === 'GET' ? readQuery(request) : await readJson(request), schema);
  // The caller decides how long the body takes, so a clock read before it would be theirs to delay.
  const now = ports.clock.now();
  const seed = ports.seed.next();

  const requestHash = route.idempotent
    ? await hashRequest(action, context.req.param('id') ?? '', input)
    : '';

  const tokens = readTokens(context);
  const renewOnce = once((access: Access) => renewAccess(store, access, now));
  const reserveOnce = once(async (call: Call<unknown>) => route.reserve?.(call));

  const logFailure = (code: ErrorCode) => context.set('errorCode', code);

  /** Resolves, authorises and runs as one unit, so no attempt commits on a stale permission. */
  const attempt = async (lastAttempt: boolean) => {
    // An operator is only an operator: the cookies of that browser do not count.
    const access = isOperatorRoute ? {} : await resolveAccess(store, tokens, now);
    const actor: Actor = isOperatorRoute ? { kind: 'operator' } : toActor(access, now);
    const resource = (await route.loadResource?.(store, context.req.param('id') ?? '')) ?? {};
    if (!authorise(actor, action, resource)) {
      const code = denialReason(actor, action, resource) ?? 'forbidden';
      throw new ApiError(code, code === 'unauthenticated' ? expiryOf(actor, action) : undefined);
    }
    // Only what a person does keeps a session alive (AD-14).
    if (request.headers.get('X-Refresh') !== 'auto') await renewOnce(access);
    const call = {
      input,
      actor,
      resource,
      tokens,
      now,
      seed,
      store,
      peppered,
      lastAttempt,
      logFailure,
    };
    if (!route.idempotent) return route.handler({ ...call, reserved: await reserveOnce(call) });

    const receipt = receiptOf(actor, input, requestHash);
    const answered = await replay(store, receipt);
    if (answered) return answered;
    try {
      return await route.handler({ ...call, receipt, reserved: await reserveOnce(call) });
    } catch (error) {
      // The same request, delivered twice, may have been saved since the receipt was looked for. The
      // refusal is then about what this very command did.
      const saved = error instanceof ApiError && (await replay(store, receipt));
      if (saved) return saved;
      throw error;
    }
  };

  const {
    status = 200,
    body,
    cookies = {},
  } = await (method === 'GET' ? attempt(true) : runWithRetry(attempt));
  writeCookies(context, cookies);
  return context.json(body, status);
}

const commandSchema = z.object({ commandId: commandIdSchema });

function receiptOf(actor: Actor, input: unknown, requestHash: string): ReceiptKey {
  // The policy has already refused whoever has no session; the check gives the compiler its proof.
  if (actor.kind !== 'member') throw new ApiError('unauthenticated');
  const { commandId } = commandSchema.parse(input);
  return { memberId: actor.memberId, commandId, requestHash };
}

/** What the command answered the first time, if there was one. */
async function replay(store: Store, key: ReceiptKey): Promise<RouteResult | undefined> {
  const found = await readReceipt(store, key);
  if (!found) return;
  if (found.requestHash !== key.requestHash) {
    throw new ApiError('validation_failed', {
      fields: ['commandId'],
    } satisfies ValidationFailedDetails);
  }
  return { status: found.status, body: found.body };
}

/** A missing configuration, a missing secret and a wrong one look like a route that is not there. */
async function requireOperator(
  request: Request,
  { config, peppered }: PipelinePorts,
): Promise<void> {
  const received = /^Bearer (\S+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
  const expected = config.operatorToken;
  if (!expected || !received || !(await peppered.isOperatorToken(received, expected))) {
    throw new ApiError('not_found');
  }
}

function requireOwnOrigin(request: Request, { config }: PipelinePorts): void {
  if (request.headers.get('Origin') !== config.publicOrigin) throw new ApiError('forbidden');
}

async function requireQuota(
  request: Request,
  { limiter, clientKey }: PipelinePorts,
): Promise<void> {
  const { success } = await limiter.limit(clientKey(request));
  if (success) return;
  throw new ApiError('rate_limited', { retryAfterSeconds: 60 } satisfies RateLimitedDetails);
}

/** Many times the largest request of the contract. */
const MAX_BODY_BYTES = 4096;

/** More than any request of the contract has. The rest are unknown keys that the caller made up. */
const MAX_INVALID_FIELDS = 10;

function validInput(received: unknown, schema: ZodType): unknown {
  const parsed = schema.safeParse(received);
  if (parsed.success) return parsed.data;
  throw new ApiError('validation_failed', {
    fields: invalidFields(parsed.error),
  } satisfies ValidationFailedDetails);
}

/** A parameter that is repeated arrives as a list, so that a schema of one value refuses it. */
function readQuery(request: Request): Record<string, string | string[]> {
  const query = new Map<string, string | string[]>();
  for (const [name, value] of new URL(request.url).searchParams) {
    const before = query.get(name);
    if (Array.isArray(before)) before.push(value);
    else query.set(name, before === undefined ? value : [before, value]);
  }
  return Object.fromEntries(query);
}

/** `undefined`, which no schema accepts, when the body is too long or is not JSON. */
async function readJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get('Content-Length')) > MAX_BODY_BYTES || !request.body) return;
  // The header may be missing or false, so what arrives is counted too.
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    size += read.value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return;
    }
    text += decoder.decode(read.value, { stream: true });
  }
  try {
    return JSON.parse(text + decoder.decode());
  } catch {
    return;
  }
}

/** Top-level names only. Empty when the body as a whole is not a JSON object. */
function invalidFields({ issues }: ZodError): string[] {
  const names = issues.flatMap((issue) =>
    issue.code === 'unrecognized_keys' ? issue.keys : issue.path.slice(0, 1).map(String),
  );
  return [...new Set(names)].slice(0, MAX_INVALID_FIELDS);
}

const PIN_FRESH_MS = 10 * 60 * 1000;

function toActor({ session, sessionExpired, pass }: Access, now: number): Actor {
  if (!session) return { kind: 'anonymous', pass, sessionExpired };
  const { memberId, familyId, role, mustChoosePin, pinVerifiedAt } = session;
  const pinFresh = now - pinVerifiedAt <= PIN_FRESH_MS;
  return { kind: 'member', memberId, familyId, role, pass, mustChoosePin, pinFresh };
}

/**
 * The `details` of `unauthenticated` (AD-14). Where a pass is what is missing, an expired session
 * that the browser also presents explains nothing.
 */
function expiryOf(actor: Actor, action: Action): UnauthenticatedDetails | undefined {
  if (callerOf(action) !== 'session' || actor.kind !== 'anonymous') return;
  return actor.sessionExpired && { reason: 'expired' };
}

/** Repeats a run that threw, and never one that finished. */
function once<Argument, Result>(run: (argument: Argument) => Promise<Result>) {
  let finished: { readonly result: Result } | undefined;
  return async (argument: Argument): Promise<Result> => {
    finished ??= { result: await run(argument) };
    return finished.result;
  };
}
