import type { Role } from '@caromagotchi/contracts/clan';
import { describe, expect, it } from 'vitest';
import {
  type Action,
  type Actor,
  authorise,
  callerOf,
  type Denial,
  denialReason,
  type Resource,
} from './policy';

const pass = { id: 'p', familyId: 'own' };

const session = (role: Role, over: Partial<Extract<Actor, { kind: 'member' }>> = {}): Actor => ({
  kind: 'member',
  memberId: 'me',
  familyId: 'own',
  role,
  mustChoosePin: false,
  pinFresh: true,
  ...over,
});

const NOTHING: Resource = {};
const OWN_FAMILY: Resource = { familyId: 'own', version: 1 };
const OTHER_FAMILY: Resource = { familyId: 'other', version: 1 };
const ONESELF: Resource = { memberId: 'me', familyId: 'own', role: 'clan_admin', version: 1 };
const member = (familyId: string, role: Role): Resource => ({
  memberId: 'somebody',
  familyId,
  role,
  status: 'active',
  version: 1,
});
const retired = (familyId: string, role: Role): Resource => ({
  ...member(familyId, role),
  status: 'retired',
});

/** It has the Family of its owner: being of the same one gives no right to it. */
const carogotchiOf = (memberId: string, familyId = 'own'): Resource => ({
  carogotchiId: 'pet',
  memberId,
  familyId,
  version: 1,
});

/** The same one, resting: only its owner may know that it exists. */
const restingOf = (memberId: string, familyId = 'own'): Resource => ({
  ...carogotchiOf(memberId, familyId),
  resting: true,
});

/** An egg that somebody has won. Its Family is not looked at. */
const eggOf = (memberId: string): Resource => ({ grantId: 'egg', memberId, version: 1 });

type Answer = Denial | 'yes';
/** The columns of the permission matrix: member, family admin and clan admin. */
type Row = readonly [Answer, Answer, Answer];

const FORBIDDEN: Row = ['forbidden', 'forbidden', 'forbidden'];
const ONLY_CLAN_ADMIN: Row = ['forbidden', 'forbidden', 'yes'];
const ANY_ROLE: Row = ['yes', 'yes', 'yes'];
const NOBODY_FINDS: Row = ['not_found', 'not_found', 'not_found'];
const MISSING: Row = ['forbidden', 'forbidden', 'not_found'];
const ADMINS: Row = ['forbidden', 'yes', 'yes'];
const MISSING_FOR_ADMINS: Row = ['forbidden', 'not_found', 'not_found'];

/** What an administrator does with an active Member. */
const managing = (action: Action): readonly (readonly [Action, string, Resource, Row])[] => [
  [action, 'a member of their Family', member('own', 'member'), ADMINS],
  [action, 'a member of another', member('other', 'member'), ONLY_CLAN_ADMIN],
  [action, 'a family admin of their Family', member('own', 'family_admin'), ONLY_CLAN_ADMIN],
  [action, 'a family admin of another', member('other', 'family_admin'), ONLY_CLAN_ADMIN],
  [action, 'oneself', ONESELF, FORBIDDEN],
  [action, 'nobody', NOTHING, MISSING_FOR_ADMINS],
];

/**
 * «Matriz de permisos» of the E01 design and then of the E02 one, row by row. Every session has a
 * recent PIN here.
 */
const MATRIX: readonly (readonly [Action, string, Resource, Row])[] = [
  ['me.updateProfile', 'oneself', NOTHING, ['yes', 'yes', 'yes']],
  ['me.verifyPin', 'oneself', NOTHING, ['yes', 'yes', 'yes']],
  ['me.changePin', 'oneself', NOTHING, ['yes', 'yes', 'yes']],
  ['clan.rename', 'the Clan', NOTHING, ONLY_CLAN_ADMIN],
  ['families.listForAdmin', 'the Clan', NOTHING, ONLY_CLAN_ADMIN],
  ['metrics.read', 'the Clan', NOTHING, ONLY_CLAN_ADMIN],
  ['families.create', 'the Clan', NOTHING, ONLY_CLAN_ADMIN],
  ['familyCode.issue', 'their Family', OWN_FAMILY, ONLY_CLAN_ADMIN],
  ['familyCode.issue', 'another Family', OTHER_FAMILY, ONLY_CLAN_ADMIN],
  ['familyCode.issue', 'no Family', NOTHING, MISSING],
  ['familyCode.annul', 'their Family', OWN_FAMILY, ONLY_CLAN_ADMIN],
  ['familyCode.annul', 'another Family', OTHER_FAMILY, ONLY_CLAN_ADMIN],
  ['familyCode.annul', 'no Family', NOTHING, MISSING],
  ['familySessions.close', 'their Family', OWN_FAMILY, ONLY_CLAN_ADMIN],
  ['familySessions.close', 'another Family', OTHER_FAMILY, ONLY_CLAN_ADMIN],
  ['familySessions.close', 'no Family', NOTHING, MISSING],
  ['familyMembers.list', 'their Family', OWN_FAMILY, ADMINS],
  ['familyMembers.list', 'another Family', OTHER_FAMILY, ONLY_CLAN_ADMIN],
  ['familyMembers.list', 'no Family', NOTHING, MISSING_FOR_ADMINS],
  ['member.setRole', 'a member of their Family', member('own', 'member'), ONLY_CLAN_ADMIN],
  ['member.setRole', 'a member of another', member('other', 'member'), ONLY_CLAN_ADMIN],
  ['member.setRole', 'a family admin', member('other', 'family_admin'), ONLY_CLAN_ADMIN],
  ['member.setRole', 'oneself', ONESELF, FORBIDDEN],
  ['member.setRole', 'nobody', NOTHING, MISSING],
  ['familyMembers.add', 'their Family', OWN_FAMILY, ADMINS],
  ['familyMembers.add', 'another Family', OTHER_FAMILY, ONLY_CLAN_ADMIN],
  ['familyMembers.add', 'no Family', NOTHING, MISSING_FOR_ADMINS],
  ...managing('member.rename'),
  ...managing('member.resetPin'),
  ...managing('member.retire'),
  // Who could manage them goes on, for the command to answer `state_changed`.
  ['member.retire', 'a retired member of their Family', retired('own', 'member'), ADMINS],
  [
    'member.retire',
    'a retired member of another',
    retired('other', 'member'),
    ['forbidden', 'not_found', 'yes'],
  ],
  [
    'member.retire',
    'a retired family admin of their Family',
    retired('own', 'family_admin'),
    ['forbidden', 'not_found', 'yes'],
  ],
  ['retiredMembers.list', 'the Clan', NOTHING, ONLY_CLAN_ADMIN],
  ['member.reactivate', 'a retired member', retired('own', 'member'), ONLY_CLAN_ADMIN],
  [
    'member.reactivate',
    'a retired family admin',
    retired('other', 'family_admin'),
    ONLY_CLAN_ADMIN,
  ],
  // `state_changed` is the answer of the command.
  ['member.reactivate', 'an active member', member('own', 'member'), ONLY_CLAN_ADMIN],
  ['member.reactivate', 'nobody', NOTHING, MISSING],
  // E02.
  ['carogotchis.listMine', 'their own', NOTHING, ANY_ROLE],
  ['carogotchi.adopt', 'oneself', NOTHING, ANY_ROLE],
  ['carogotchi.care', 'their own', carogotchiOf('me'), ANY_ROLE],
  ['carogotchi.care', 'that of another', carogotchiOf('somebody'), FORBIDDEN],
  ['carogotchi.care', 'nothing', NOTHING, NOBODY_FINDS],
  ['carogotchi.hatch', 'their own', carogotchiOf('me'), ANY_ROLE],
  ['carogotchi.hatch', 'that of another', carogotchiOf('somebody'), FORBIDDEN],
  ['carogotchi.hatch', 'nothing', NOTHING, NOBODY_FINDS],
  ['carogotchi.evolve', 'their own', carogotchiOf('me'), ANY_ROLE],
  ['carogotchi.evolve', 'that of another', carogotchiOf('somebody'), FORBIDDEN],
  ['carogotchi.evolve', 'nothing', NOTHING, NOBODY_FINDS],
  ['carogotchi.rename', 'their own', carogotchiOf('me'), ANY_ROLE],
  ['carogotchi.rename', 'that of another of their Family', carogotchiOf('somebody'), ADMINS],
  [
    'carogotchi.rename',
    'that of another Family',
    carogotchiOf('somebody', 'other'),
    ONLY_CLAN_ADMIN,
  ],
  ['carogotchi.rename', 'nothing', NOTHING, NOBODY_FINDS],
  ['memberCarogotchis.list', 'oneself', ONESELF, ANY_ROLE],
  ['memberCarogotchis.list', 'a member of another Family', member('other', 'member'), ANY_ROLE],
  ['memberCarogotchis.list', 'nobody', NOTHING, NOBODY_FINDS],
];

/** E05: what one that rests is for each role, in every route with a Carogotchi. */
const OF_THE_OWNER: readonly Action[] = [
  'carogotchi.care',
  'carogotchi.hatch',
  'carogotchi.evolve',
  'carogotchi.rest',
  'carogotchi.comeHome',
];
const RESTING_MATRIX: typeof MATRIX = [
  ...(['carogotchi.rest', 'carogotchi.comeHome'] as const).flatMap(
    (action): (typeof MATRIX)[number][] => [
      [action, 'their own', carogotchiOf('me'), ANY_ROLE],
      [action, 'that of another', carogotchiOf('somebody'), FORBIDDEN],
      [action, 'nothing', NOTHING, NOBODY_FINDS],
    ],
  ),
  ...[...OF_THE_OWNER, 'carogotchi.rename' as const].flatMap(
    (action): (typeof MATRIX)[number][] => [
      [action, 'their own, resting', restingOf('me'), ANY_ROLE],
      [action, 'that of another, resting', restingOf('somebody'), NOBODY_FINDS],
      [action, 'that of another Family, resting', restingOf('somebody', 'other'), NOBODY_FINDS],
    ],
  ),
];

/** E05: an egg is of its Member and, for anybody else, of nobody. Any session reads a Carodex. */
const EGG_MATRIX: typeof MATRIX = [
  ['egg.claim', 'their own', eggOf('me'), ANY_ROLE],
  ['egg.claim', 'that of another', eggOf('somebody'), NOBODY_FINDS],
  ['egg.claim', 'their own Carogotchi', carogotchiOf('me'), NOBODY_FINDS],
  ['egg.claim', 'nothing', NOTHING, NOBODY_FINDS],
  // The Carodex: no resource, because whose it is comes from the session.
  ['carodex.readMine', 'their own', NOTHING, ANY_ROLE],
  ['carodex.readFamily', 'that of their Family', NOTHING, ANY_ROLE],
];

/**
 * E06 and E07: anybody looks at what there is for them, and nobody visits, helps, gives to or dates their
 * own, whatever the role. The one that goes to a date is the other way round.
 */
const SOCIAL_MATRIX: typeof MATRIX = [
  ['clan.read', 'the Clan', NOTHING, ANY_ROLE],
  // E08.
  ['wall.read', 'their Family or the Clan', NOTHING, ANY_ROLE],
  ['whileAway.read', 'their own', NOTHING, ANY_ROLE],
  ['whileAway.markSeen', 'their own', NOTHING, ANY_ROLE],
  ['ranking.read', 'every Family', NOTHING, ANY_ROLE],
  ['carogotchi.read', 'their own', carogotchiOf('me'), ANY_ROLE],
  ['carogotchi.read', 'their own, resting', restingOf('me'), ANY_ROLE],
  ['carogotchi.visit', 'their own', carogotchiOf('me'), FORBIDDEN],
  ['carogotchi.visit', 'their own, resting', restingOf('me'), FORBIDDEN],
  ['carogotchi.help', 'their own', carogotchiOf('me'), FORBIDDEN],
  ['carogotchi.help', 'their own, resting', restingOf('me'), FORBIDDEN],
  ['carogotchi.gift', 'their own', carogotchiOf('me'), FORBIDDEN],
  ['carogotchi.gift', 'their own, resting', restingOf('me'), FORBIDDEN],
  ['carogotchi.emote', 'their own', carogotchiOf('me'), FORBIDDEN],
  ['carogotchi.emote', 'their own, resting', restingOf('me'), FORBIDDEN],
  ['carogotchi.date', 'their own', carogotchiOf('me'), FORBIDDEN],
  ['carogotchi.date', 'their own, resting', restingOf('me'), FORBIDDEN],
  ['carogotchi.joinDate', 'their own', carogotchiOf('me'), ANY_ROLE],
  // It is the rules that say that it cannot go.
  ['carogotchi.joinDate', 'their own, resting', restingOf('me'), ANY_ROLE],
  ['carogotchi.joinDate', 'that of another of their Family', carogotchiOf('somebody'), FORBIDDEN],
  ['carogotchi.joinDate', 'that of another, resting', restingOf('somebody'), NOBODY_FINDS],
  ['carogotchi.joinDate', 'nothing', NOTHING, NOBODY_FINDS],
  ...(
    [
      'carogotchi.read',
      'carogotchi.visit',
      'carogotchi.help',
      'carogotchi.gift',
      'carogotchi.emote',
      'carogotchi.date',
    ] as const
  ).flatMap((action): (typeof MATRIX)[number][] => [
    [action, 'that of another of their Family', carogotchiOf('somebody'), ANY_ROLE],
    [action, 'that of another Family', carogotchiOf('somebody', 'other'), ANY_ROLE],
    [action, 'that of another, resting', restingOf('somebody'), NOBODY_FINDS],
    [action, 'that of another Family, resting', restingOf('somebody', 'other'), NOBODY_FINDS],
    [action, 'nothing', NOTHING, NOBODY_FINDS],
  ]),
];

const ROLES: readonly Role[] = ['member', 'family_admin', 'clan_admin'];

const ALL_ROWS = [...MATRIX, ...RESTING_MATRIX, ...EGG_MATRIX, ...SOCIAL_MATRIX];

const CELLS = ALL_ROWS.flatMap(([action, scope, resource, row]) =>
  ROLES.map((role, column) => ({ action, scope, resource, role, answer: row[column] as Answer })),
);

/** The column «PIN reciente» of the matrix. */
const NEEDS_RECENT_PIN: readonly Action[] = [
  'clan.rename',
  'families.create',
  'familyCode.issue',
  'familyCode.annul',
  'familySessions.close',
  'member.setRole',
  'familyMembers.add',
  'member.rename',
  'member.resetPin',
  'member.retire',
  'retiredMembers.list',
  'member.reactivate',
  'carogotchi.rename',
];

function expectAnswer(actor: Actor, action: Action, resource: Resource, answer: Answer) {
  expect(denialReason(actor, action, resource)).toBe(answer === 'yes' ? null : answer);
  expect(authorise(actor, action, resource)).toBe(answer === 'yes');
}

describe('an action that needs a session', () => {
  it.each(CELLS)('$action on $scope by a $role with a recent PIN: $answer', (cell) => {
    expectAnswer(session(cell.role), cell.action, cell.resource, cell.answer);
  });

  it.each(CELLS)('$action on $scope by a $role with an old PIN', (cell) => {
    const { action, resource, role, answer } = cell;
    // The PIN is asked for only when everything else allows the action, and never for what is theirs.
    const isOwn = resource.memberId === 'me';
    const asked = answer === 'yes' && !isOwn && NEEDS_RECENT_PIN.includes(action);
    const actor = session(role, { pinFresh: false });
    expectAnswer(actor, action, resource, asked ? 'pin_required' : answer);
  });

  it.each(CELLS)('$action on $scope by a $role with a temporary PIN: forbidden', (cell) => {
    for (const pinFresh of [true, false]) {
      const actor = session(cell.role, { mustChoosePin: true, pinFresh });
      expectAnswer(actor, cell.action, cell.resource, 'forbidden');
    }
  });

  it.each(ALL_ROWS)('%s on %s without a session: unauthenticated', (action, _scope, resource) => {
    expect(callerOf(action)).toBe('session');
    const nobody: Actor[] = [
      { kind: 'anonymous' },
      { kind: 'anonymous', pass },
      { kind: 'anonymous', sessionExpired: true },
      { kind: 'operator' },
    ];
    for (const actor of nobody) expectAnswer(actor, action, resource, 'unauthenticated');
  });
});

/** Whatever the session is like, and without one. */
const ANY_SESSION: readonly Actor[] = [
  { kind: 'anonymous' },
  ...ROLES.flatMap((role) => [
    session(role),
    session(role, { pinFresh: false }),
    session(role, { mustChoosePin: true }),
  ]),
];

it('a family admin does not manage the clan admin, of their own Family or not', () => {
  for (const action of ['member.rename', 'member.resetPin', 'member.retire'] as const) {
    for (const familyId of ['own', 'other']) {
      const clanAdmin = member(familyId, 'clan_admin');
      expectAnswer(session('family_admin'), action, clanAdmin, 'forbidden');
    }
  }
});

describe('an action that needs no session', () => {
  it('profiles.create asks for a valid pass and nothing else', () => {
    expect(callerOf('profiles.create')).toBe('pass');
    for (const actor of ANY_SESSION) {
      expectAnswer(actor, 'profiles.create', NOTHING, 'unauthenticated');
      expectAnswer({ ...actor, pass } as Actor, 'profiles.create', NOTHING, 'yes');
    }
  });

  it('devicePass.release is for anyone', () => {
    expect(callerOf('devicePass.release')).toBe('anyone');
    for (const actor of ANY_SESSION) expectAnswer(actor, 'devicePass.release', NOTHING, 'yes');
  });
});
