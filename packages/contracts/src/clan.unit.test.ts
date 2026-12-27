import { describe, expect, it } from 'vitest';
import {
  adminFamilySchema,
  adminMemberSchema,
  bootstrapRequestSchema,
  createFamilyRequestSchema,
  displayNameSchema,
  groupNameSchema,
  pinTemporaryDetailsSchema,
  reactivateMemberRequestSchema,
  renameClanRequestSchema,
  retiredMemberSchema,
  setRoleRequestSchema,
} from './clan';

describe.each([
  ['a Member or Carogotchi', displayNameSchema, 12],
  ['the Clan or a Family', groupNameSchema, 24],
])('the name of %s', (_of, schema, maxLength) => {
  it(`has 1 to ${maxLength} code points`, () => {
    // U+20000 is one letter and two UTF-16 units.
    for (const name of ['a', 'a'.repeat(maxLength), '\u{20000}'.repeat(maxLength)]) {
      expect(schema.parse(name)).toBe(name);
    }
    for (const name of ['', '   ', 'a'.repeat(maxLength + 1)]) {
      expect(schema.safeParse(name).success).toBe(false);
    }
  });

  it('is normalised before its length is counted', () => {
    expect(schema.parse(`  ${'a'.repeat(maxLength - 2)}   b `)).toBe(
      `${'a'.repeat(maxLength - 2)} b`,
    );
    expect(schema.parse(' D’Alba ')).toBe("D'Alba");
    expect(schema.parse('Jose\u0301')).toBe('Jos\u00e9');
  });

  it.each(['Alba!', 'Al\tba', 'Al\u3164ba', '\u115F\u1160'])('is never %j', (name) => {
    expect(schema.safeParse(name).success).toBe(false);
  });
});

describe('the request that starts the Clan', () => {
  const request = {
    clanName: 'Los Olivos',
    familyName: 'Olivo Uno',
    adminDisplayName: 'Inventado',
    adminAvatarId: 'avatar-1',
  };

  it('needs the name of the Clan', () => {
    const { clanName: _, ...without } = request;

    expect(bootstrapRequestSchema.safeParse(request).success).toBe(true);
    expect(bootstrapRequestSchema.safeParse(without).success).toBe(false);
  });
});

// Pins what `trim` of the platform does: AD-28 only says «sin espacios en los extremos».
describe.each(['clanName', 'familyName', 'adminDisplayName'] as const)(
  'white space other than U+0020 in %s',
  (field) => {
    const schema = bootstrapRequestSchema.shape[field];
    // Tab, line breaks, vertical tab, form feed, non-breaking and other wide spaces, and U+FEFF.
    const spaces = [
      ...'\t\n\v\f\r\u00a0\u1680\u2000\u2007\u200a\u2028\u2029\u202f\u205f\u3000\ufeff',
    ];
    const cases = spaces.map((space) => ({
      code: `U+${space.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`,
      space,
    }));

    it.each(cases)('is trimmed at both ends: $code', ({ space }) => {
      expect(schema.parse(`${space}Alba${space}`)).toBe('Alba');
      expect(schema.parse(` ${space} Alba ${space} `)).toBe('Alba');
    });

    it.each(cases)('is refused inside the name: $code', ({ space }) => {
      expect(schema.safeParse(`Al${space}ba`).success).toBe(false);
    });
  },
);

describe('the administration of the Clan', () => {
  it('takes names of 24 characters for a Family and for the Clan', () => {
    const [longest, tooLong] = ['a'.repeat(24), 'a'.repeat(25)];
    expect(createFamilyRequestSchema.parse({ name: longest })).toEqual({ name: longest });
    expect(createFamilyRequestSchema.safeParse({ name: tooLong }).success).toBe(false);
    expect(renameClanRequestSchema.parse({ clanName: longest })).toEqual({ clanName: longest });
    expect(renameClanRequestSchema.safeParse({ clanName: tooLong }).success).toBe(false);
  });

  it('makes nobody clan admin', () => {
    expect(setRoleRequestSchema.shape.role.options).toEqual(['member', 'family_admin']);
  });

  it('never shows the code of a Family, nor the PIN of a Member', () => {
    const id = '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11';
    const family = { id, name: 'Olivo Uno', hasActiveCode: true, activeMemberCount: 12 };
    expect(adminFamilySchema.parse(family)).toEqual(family);
    expect(adminFamilySchema.safeParse({ ...family, familyCode: '7K3MQ-9XW2T' }).success).toBe(
      false,
    );
    expect(adminFamilySchema.safeParse({ ...family, activeMemberCount: 13 }).success).toBe(false);

    const member = { id, displayName: 'Bruno', avatarId: 'avatar-1', role: 'member' };
    expect(adminMemberSchema.parse(member)).toEqual(member);
    expect(adminMemberSchema.safeParse({ ...member, mustChoosePin: true }).success).toBe(false);
  });
});

describe('a retired Member', () => {
  const retired = {
    id: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c11',
    displayName: 'Bruno',
    avatarId: 'avatar-1',
    role: 'family_admin',
    family: { id: '3f0c2c52-6f0e-4b53-9d0b-0a8f5a3f1c12', name: 'Olivo Uno' },
    retiredAt: 1_798_329_600_000,
    codeAnnulledSince: false,
  };

  it('is listed with the role that they get back, which is never clan admin', () => {
    const { role: _, ...without } = retired;
    expect(retiredMemberSchema.parse(retired)).toEqual(retired);
    expect(retiredMemberSchema.safeParse(without).success).toBe(false);
    expect(retiredMemberSchema.safeParse({ ...retired, role: 'clan_admin' }).success).toBe(false);
  });

  it('comes back with their name, or with another valid one', () => {
    expect(reactivateMemberRequestSchema.parse({})).toEqual({});
    expect(reactivateMemberRequestSchema.parse({ displayName: ' Leo ' })).toEqual({
      displayName: 'Leo',
    });
    expect(reactivateMemberRequestSchema.safeParse({ displayName: '' }).success).toBe(false);
  });
});

it('says why somebody cannot be named family admin, and nothing else', () => {
  expect(pinTemporaryDetailsSchema.safeParse({ reason: 'pin_temporary' }).success).toBe(true);
  for (const details of [undefined, {}, { reason: 'other' }, { reason: 'pin_temporary', id: 1 }]) {
    expect(pinTemporaryDetailsSchema.safeParse(details).success).toBe(false);
  }
});
