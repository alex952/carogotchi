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
