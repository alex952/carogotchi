import type { Role } from '@caromagotchi/contracts/clan';
import type { ErrorCode } from '@caromagotchi/contracts/errors';
import type { DevicePass } from '../features/clan/access';

export type Actor =
  | { readonly kind: 'operator' }
  | {
      readonly kind: 'anonymous';
      readonly pass?: DevicePass;
      /** Presented a session past one of its limits. It decides nothing: it only explains (AD-14). */
      readonly sessionExpired?: true;
    }
  | {
      readonly kind: 'member';
      readonly memberId: string;
      readonly familyId: string;
      readonly role: Role;
      readonly pass?: DevicePass;
      /** The PIN is a temporary one. */
      readonly mustChoosePin: boolean;
      /** The PIN was written recently enough to administer. */
      readonly pinFresh: boolean;
    };

export interface Resource {
  readonly familyId?: string;
  readonly memberId?: string;
}

/** Why an action is refused: the code that the caller receives. */
export type Denial = Extract<
  ErrorCode,
  'unauthenticated' | 'forbidden' | 'not_found' | 'pin_required' | 'state_changed'
>;

/** Who a route is for. */
export type Caller = 'anyone' | 'operator' | 'pass' | 'session';

interface Rule {
  readonly caller: Caller;
  /** `null` grants the action. */
  readonly denial: (actor: Actor, resource: Resource) => Denial | null;
}

const anyone: Rule = { caller: 'anyone', denial: () => null };

const operator: Rule = {
  caller: 'operator',
  denial: (actor) => (actor.kind === 'operator' ? null : 'not_found'),
};

const withPass: Rule = {
  caller: 'pass',
  denial: (actor) => (actor.kind !== 'operator' && actor.pass ? null : 'unauthenticated'),
};

/** The rule for a session. A temporary PIN allows nothing until another is chosen (AD-29). */
const withSession: Rule = {
  caller: 'session',
  denial: (actor) => {
    if (actor.kind !== 'member') return 'unauthenticated';
    return actor.mustChoosePin ? 'forbidden' : null;
  },
};

/** To administer the Clan. The recent PIN is asked for only if everything else allows the action. */
const clanAdminWithRecentPin: Rule = {
  caller: 'session',
  denial: (actor, resource) => {
    const denial = withSession.denial(actor, resource);
    if (denial || actor.kind !== 'member') return denial;
    if (actor.role !== 'clan_admin') return 'forbidden';
    return actor.pinFresh ? null : 'pin_required';
  },
};

/** The exception to `withSession`: what the web needs in order to ask for the new PIN. */
const withSessionOfAnyPin: Rule = {
  caller: 'session',
  denial: (actor) => (actor.kind === 'member' ? null : 'unauthenticated'),
};

const withTemporaryPin: Rule = {
  caller: 'session',
  denial: (actor) => {
    if (actor.kind !== 'member') return 'unauthenticated';
    return actor.mustChoosePin ? null : 'state_changed';
  },
};

const rules = {
  'health.read': anyone,
  'operator.bootstrap': operator,
  'operator.resetClanAdmin': operator,
  'devicePass.redeem': anyone,
  'profiles.list': withPass,
  'session.login': withPass,
  'session.logout': anyone,
  'me.read': withSessionOfAnyPin,
  'me.choosePin': withTemporaryPin,
  // Its route comes with story 1.2.
  'me.updateProfile': withSession,
  // Its route comes with story 1.2.
  'families.create': clanAdminWithRecentPin,
} satisfies Record<string, Rule>;

export type Action = keyof typeof rules;

function ruleOf(action: Action): Rule | undefined {
  return Object.hasOwn(rules, action) ? rules[action] : undefined;
}

export function authorise(actor: Actor, action: Action, resource: Resource): boolean {
  return denialReason(actor, action, resource) === null;
}

/** Explains `authorise` from the same table; `null` when the action is granted. */
export function denialReason(actor: Actor, action: Action, resource: Resource): Denial | null {
  const rule = ruleOf(action);
  if (!rule) return actor.kind === 'anonymous' ? 'unauthenticated' : 'forbidden';
  return rule.denial(actor, resource);
}

export function callerOf(action: Action): Caller | undefined {
  return ruleOf(action)?.caller;
}
