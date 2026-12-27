import { describe, expect, it } from 'vitest';
import { bootstrapRequestSchema, displayNameSchema, groupNameSchema } from './clan';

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
