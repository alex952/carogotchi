import type { Role } from '@caromagotchi/contracts/clan';
import type { ErrorCode } from '@caromagotchi/contracts/errors';
import type { DevicePass } from '../features/clan/access';
import type { MemberStatus } from '../features/clan/resources';

export type Actor =
  | { readonly kind: 'operator' }
  | {
      readonly kind: 'anonymous';
      readonly pass?: DevicePass;
      /** Presented a session past one of its limits. It decides nothing: it only explains (AD-14). */
      readonly sessionExpired?: true;
    }
  | MemberActor;

interface MemberActor {
  readonly kind: 'member';
  readonly memberId: string;
  readonly familyId: string;
  readonly role: Role;
  readonly pass?: DevicePass;
  /** The PIN is a temporary one. */
  readonly mustChoosePin: boolean;
  /** The PIN was written recently enough to administer. */
  readonly pinFresh: boolean;
}

/**
 * What the `{id}` of a route points to: a Family, a Member, a Carogotchi or the grant of an egg. Empty
 * when there is no such one.
 */
export interface Resource {
  /** The Family, or that of the Member. */
  readonly familyId?: string;
  /** The Member, or the owner of the Carogotchi or of the grant. */
  readonly memberId?: string;
  readonly carogotchiId?: string;
  /** The Carogotchi rests: for anybody but its owner there is no such one (AD-70). */
  readonly resting?: boolean;
  /** That of an egg, brought home or not, of an active Member. */
  readonly grantId?: string;
  /** Of the Member. */
  readonly role?: Role;
  /** Of the Member. */
  readonly status?: MemberStatus;
  /** Of the row, for the `versionIs` of the command: what was judged is what changes. */
  readonly version?: number;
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

/**
 * Whether there is such a Carogotchi for who asks. One that rests exists only for its owner, and an
 * administrator is not told either (D-E05-20): it goes before any look at the role.
 */
const isFound = (actor: MemberActor, { carogotchiId, memberId, resting }: Resource): boolean =>
  carogotchiId !== undefined && (!resting || actor.memberId === memberId);

/** Each one takes care of their own, whatever their role (INV-7). */
const ownerOnly: Rule = {
  caller: 'session',
  denial: (actor, resource) => {
    const denial = withSession.denial(actor, resource);
    if (denial || actor.kind !== 'member') return denial;
    if (!isFound(actor, resource)) return 'not_found';
    return actor.memberId === resource.memberId ? null : 'forbidden';
  },
};

/** Anybody of the Clan looks at any that there is for them, their own included. */
const visible: Rule = {
  caller: 'session',
  denial: (actor, resource) => {
    const denial = withSession.denial(actor, resource);
    if (denial || actor.kind !== 'member') return denial;
    return isFound(actor, resource) ? null : 'not_found';
  },
};

/** What is done with the Carogotchi of another, and never with one's own, whatever the role (AD-98). */
const ofAnother: Rule = {
  caller: 'session',
  denial: (actor, resource) => {
    const denial = visible.denial(actor, resource);
    if (denial || actor.kind !== 'member') return denial;
    return actor.memberId === resource.memberId ? 'forbidden' : null;
  },
};

/** An egg that waits is of nobody else's business: for the others there is no such one (E05-REQ-44). */
const eggOwnerOnly: Rule = {
  caller: 'session',
  denial: (actor, resource) => {
    const denial = withSession.denial(actor, resource);
    if (denial || actor.kind !== 'member') return denial;
    const isOwn = resource.grantId !== undefined && actor.memberId === resource.memberId;
    return isOwn ? null : 'not_found';
  },
};

/** What an administration action asks for besides the role. */
type Check = (actor: MemberActor, resource: Resource) => Denial | null;

const familyExists: Check = (_actor, { familyId }) => (familyId ? null : 'not_found');

const memberExists: Check = (_actor, { memberId }) => (memberId ? null : 'not_found');

const notOneself: Check = (actor, { memberId }) =>
  actor.memberId === memberId ? 'forbidden' : null;

/** The clan admin reaches every Family. */
const withinReach: Check = (actor, { familyId }) =>
  actor.role === 'clan_admin' || actor.familyId === familyId ? null : 'forbidden';

/** A family admin manages the Members of their own Family who administer nothing. */
const manageable: Check = (actor, resource) =>
  notOneself(actor, resource) ??
  withinReach(actor, resource) ??
  (actor.role === 'clan_admin' || resource.role === 'member' ? null : 'forbidden');

/** Only who could manage a retired Member may know that there is one (E01-REQ-110). */
const retirable: Check = (actor, resource) => {
  const denial = manageable(actor, resource);
  return denial && resource.status === 'retired' ? 'not_found' : denial;
};

const recentPin: Check = ({ pinFresh }) => (pinFresh ? null : 'pin_required');

/**
 * To administer. The order is part of the contract: session, role, what does not exist, reach and,
 * only if everything else allows the action, the recent PIN.
 */
const administration = (roles: readonly Role[], ...checks: readonly Check[]): Rule => ({
  caller: 'session',
  denial: (actor, resource) => {
    const denial = withSession.denial(actor, resource);
    if (denial || actor.kind !== 'member') return denial;
    if (!roles.includes(actor.role)) return 'forbidden';
    for (const check of checks) {
      const refusal = check(actor, resource);
      if (refusal) return refusal;
    }
    return null;
  },
});

const CLAN_ADMIN: readonly Role[] = ['clan_admin'];
const ADMINS: readonly Role[] = ['family_admin', 'clan_admin'];

/**
 * The name of a Carogotchi. Its owner changes it at any time; that of another is administration, also
 * when the owner is an administrator, and asks for the recent PIN last.
 */
const ownerOrAdministrator: Rule = {
  caller: 'session',
  denial: (actor, resource) => {
    const denial = withSession.denial(actor, resource);
    if (denial || actor.kind !== 'member') return denial;
    if (!isFound(actor, resource)) return 'not_found';
    if (actor.memberId === resource.memberId) return null;
    if (!ADMINS.includes(actor.role)) return 'forbidden';
    return withinReach(actor, resource) ?? recentPin(actor, resource);
  },
};

/** What anybody of the Clan may see of a Member, while there is such a Member. */
const ofAnyMember: Rule = {
  caller: 'session',
  denial: (actor, resource) =>
    withSession.denial(actor, resource) ?? (resource.memberId ? null : 'not_found'),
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
  'devicePass.release': anyone,
  'profiles.create': withPass,
  'me.updateProfile': withSession,
  'me.verifyPin': withSession,
  'me.changePin': withSession,
  'clan.rename': administration(CLAN_ADMIN, recentPin),
  'families.listForAdmin': administration(CLAN_ADMIN),
  'families.create': administration(CLAN_ADMIN, recentPin),
  'familyCode.issue': administration(CLAN_ADMIN, familyExists, recentPin),
  'familyCode.annul': administration(CLAN_ADMIN, familyExists, recentPin),
  'familySessions.close': administration(CLAN_ADMIN, familyExists, recentPin),
  'familyMembers.list': administration(ADMINS, familyExists, withinReach),
  'member.setRole': administration(CLAN_ADMIN, memberExists, notOneself, recentPin),
  'familyMembers.add': administration(ADMINS, familyExists, withinReach, recentPin),
  'member.rename': administration(ADMINS, memberExists, manageable, recentPin),
  'member.resetPin': administration(ADMINS, memberExists, manageable, recentPin),
  'member.retire': administration(ADMINS, memberExists, retirable, recentPin),
  'retiredMembers.list': administration(CLAN_ADMIN, recentPin),
  // Whether they are retired is for the command to say, once the PIN is recent.
  'member.reactivate': administration(CLAN_ADMIN, memberExists, recentPin),
  'carogotchis.listMine': withSession,
  'carogotchi.adopt': withSession,
  'carogotchi.care': ownerOnly,
  'carogotchi.hatch': ownerOnly,
  'carogotchi.evolve': ownerOnly,
  'carogotchi.rest': ownerOnly,
  'carogotchi.comeHome': ownerOnly,
  'carogotchi.rename': ownerOrAdministrator,
  'egg.claim': eggOwnerOnly,
  'memberCarogotchis.list': ofAnyMember,
  'items.listMine': withSession,
  // Neither takes an id: whose it is comes from the session.
  'carodex.readMine': withSession,
  'carodex.readFamily': withSession,
  'clan.read': withSession,
  'carogotchi.read': visible,
  'carogotchi.visit': ofAnother,
  'carogotchi.help': ofAnother,
  'carogotchi.gift': ofAnother,
  'carogotchi.emote': ofAnother,
  'carogotchi.date': ofAnother,
  // Without a route: that of a date asks it of the one that would go.
  'carogotchi.joinDate': ownerOnly,
  'metrics.read': administration(CLAN_ADMIN),
  // The Family of `scope` `family` comes from the session too.
  'wall.read': withSession,
  // Whose it is comes from the session, also the mark: nobody else has a say in it.
  'whileAway.read': withSession,
  'whileAway.markSeen': withSession,
  'ranking.read': withSession,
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
