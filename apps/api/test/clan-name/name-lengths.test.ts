/**
 * Story 1.8: Clan and Family names of 1 to 24 characters, Member names of 1 to 12 (E01-REQ-166).
 * The bootstrap is the only route of today that takes a name.
 */
import { meSchema } from '@caromagotchi/contracts/auth';
import {
  bootstrapResponseSchema,
  displayNameSchema,
  groupNameSchema,
} from '@caromagotchi/contracts/clan';
import { validationFailedDetailsSchema } from '@caromagotchi/contracts/errors';
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser } from '../support/browser';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { onlyRow, snapshot } from '../support/inspect';
import { BOOTSTRAP, bootstrap, expectOk, login } from '../support/world';

beforeEach(resetDatabase);

/** Invented names of an exact length in code points. */
const GROUP_24 = 'Los Olivos del Valle Sur';
const MEMBER_12 = 'Maximilianas';

/** Where each name of the request ends up. */
const STORED = {
  clanName: ['clans', 'name'],
  familyName: ['families', 'name'],
  adminDisplayName: ['members', 'display_name'],
} as const;

type Field = keyof typeof STORED;

const length = (name: string) => [...name].length;

describe('the lengths of the names', () => {
  it('E01-REQ-166: the sample names have the lengths that the cases rely on', () => {
    expect([length(GROUP_24), length(MEMBER_12)]).toEqual([24, 12]);
  });

  const accepted: [string, Field, string, string][] = (['clanName', 'familyName'] as const).flatMap(
    (field): [string, Field, string, string][] => [
      ['1 character', field, 'O', 'O'],
      ['13 characters', field, 'a'.repeat(13), 'a'.repeat(13)],
      ['24 characters', field, GROUP_24, GROUP_24],
      ['24 characters once normalised', field, `  ${GROUP_24.replaceAll(' ', '   ')}  `, GROUP_24],
      // Two UTF-16 units and one code point each.
      ['24 characters outside the BMP', field, '𝐀'.repeat(24), '𝐀'.repeat(24)],
      ['24 decomposed letters', field, 'e\u0301'.repeat(24), '\u00e9'.repeat(24)],
    ],
  );
  accepted.push(
    ['1 character', 'adminDisplayName', 'A', 'A'],
    ['12 characters', 'adminDisplayName', MEMBER_12, MEMBER_12],
  );

  it.each(accepted)(
    'E01-REQ-166: accepts %s in %s and stores it',
    async (_name, field, typed, stored) => {
      await expectOk(
        await bootstrap(newBrowser(), { ...BOOTSTRAP, [field]: typed }),
        bootstrapResponseSchema,
        201,
      );

      const [table, column] = STORED[field];
      expect((await onlyRow(table))[column]).toBe(stored);
    },
  );

  it.each([
    ['clanName', 'a'.repeat(25)],
    ['clanName', '𝐀'.repeat(25)],
    ['familyName', 'a'.repeat(25)],
    ['familyName', '𝐀'.repeat(25)],
    ['familyName', ''],
    ['familyName', '   '],
    ['familyName', 'Olivo Uno!'],
    ['familyName', 'Olivo\tUno'],
    ['familyName', 'Olivo\u3164Uno'],
    ['familyName', '\u115F\u1160'],
    ['adminDisplayName', 'a'.repeat(13)],
    ['adminDisplayName', 'a'.repeat(24)],
  ] as const)(
    'E01-REQ-166: %s of «%s» answers validation_failed and writes nothing',
    async (field, name) => {
      const response = await bootstrap(newBrowser(), { ...BOOTSTRAP, [field]: name });

      const envelope = await expectEnvelope(response, 422, 'validation_failed');
      expect(validationFailedDetailsSchema.parse(envelope.error.details).fields).toEqual([field]);
      expect(Object.values(await snapshot()).flat()).toEqual([]);
    },
  );

  it('E01-REQ-164, E01-REQ-166: the longest names of Clan, Family and Member reach Me whole', async () => {
    const phone = newBrowser();
    const familyName = 'Olivo Uno de la Ladera N';
    expect(length(familyName)).toBe(24);
    const started = await expectOk(
      await bootstrap(phone, {
        ...BOOTSTRAP,
        clanName: GROUP_24,
        familyName,
        adminDisplayName: MEMBER_12,
      }),
      bootstrapResponseSchema,
      201,
    );
    expect((await phone.post('/api/device-pass/redeem', { code: started.familyCode })).status).toBe(
      200,
    );

    const entered = await expectOk(
      await login(phone, started.memberId, started.temporaryPin),
      meSchema,
    );
    const me = await expectOk(await phone.get('/api/me'), meSchema);

    for (const answer of [entered, me]) {
      expect(answer).toMatchObject({
        clanName: GROUP_24,
        family: { name: familyName },
        displayName: MEMBER_12,
      });
    }
  });

  // No route takes the name of a Carogotchi yet: its rule is the shared schema.
  it('E01-REQ-166: the shared schemas keep 12 for Members and Carogotchis and 24 for the others', () => {
    expect(displayNameSchema.safeParse('a'.repeat(12)).success).toBe(true);
    expect(displayNameSchema.safeParse('a'.repeat(13)).success).toBe(false);
    expect(groupNameSchema.safeParse('a'.repeat(24)).success).toBe(true);
    expect(groupNameSchema.safeParse('a'.repeat(25)).success).toBe(false);
  });
});
