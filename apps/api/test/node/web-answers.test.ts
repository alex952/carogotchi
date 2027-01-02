/**
 * What an open page takes of a newer API (AD-44; CONTRACTS-9.2.md, R533 and R537): it leaves out each key
 * that it does not know, in every answer, and the schemas of the contract stay as strict as they were.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError, isSessionExpired, rateLimitOf } from '../../../web/src/app/api-client.ts';
import * as adminClan from '../../../web/src/features/admin-clan/admin-clan-api.ts';
import * as adminFamily from '../../../web/src/features/admin-family/admin-family-api.ts';
import * as entry from '../../../web/src/features/entry/entry-api.ts';

const WEB = path.resolve(import.meta.dirname, '../../../web/src');
const CONTRACTS = path.resolve(import.meta.dirname, '../../../../packages/contracts/src');

afterEach(() => vi.unstubAllGlobals());

const ID = '00000000-0000-4000-8000-000000000001';
const MEMBER = { id: ID, displayName: 'Noa', avatarId: 'avatar-1' };
const FAMILY = { id: ID, name: 'Olivo Uno' };
const ME = {
  ...MEMBER,
  role: 'member',
  family: FAMILY,
  clanName: 'Los Olivos',
  mustChoosePin: false,
};
const ADMIN_MEMBER = { ...MEMBER, role: 'member' };
const RETIRED = { ...ADMIN_MEMBER, family: FAMILY, retiredAt: 1, codeAnnulledSince: false };
const ADMIN_FAMILY = { ...FAMILY, hasActiveCode: true, activeMemberCount: 2 };
const CODE = 'AAAAA-BBBBB';

/** The same with a key more in each object, however deep. */
const newer = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(newer);
  if (typeof value !== 'object' || value === null) return value;
  const known = Object.entries(value).map(([key, inner]) => [key, newer(inner)]);
  return { ...Object.fromEntries(known), later: { of: 'another version' } };
};
const signal = new AbortController().signal;

describe('an answer of E01 with keys that the page does not know (R537)', () => {
  it.each([
    ['who is there', ME, entry.readMe, ME],
    ['the check of the session', ME, entry.checkSession, ME],
    ['a login', ME, () => entry.login({ memberId: ID, pin: '4071' }, signal), ME],
    ['the profiles', { profiles: [MEMBER] }, entry.listProfiles, [MEMBER]],
    ['the Families', { families: [ADMIN_FAMILY] }, adminClan.listFamilies, [ADMIN_FAMILY]],
    ['the retired', { members: [RETIRED] }, adminFamily.listRetiredMembers, [RETIRED]],
    [
      'a new Family',
      { family: FAMILY, familyCode: CODE },
      () => adminClan.createFamily({ name: FAMILY.name }),
      { family: FAMILY, familyCode: CODE },
    ],
    [
      'a new Member',
      { member: ADMIN_MEMBER, temporaryPin: '4071' },
      () => adminFamily.addMember(ID, { displayName: 'Noa', avatarId: 'avatar-1' }),
      { member: ADMIN_MEMBER, temporaryPin: '4071' },
    ],
  ] as [string, object, () => Promise<unknown>, unknown][])(
    'E09-REQ-29 (AD-44): %s is read, and without them',
    async (_, answer, ask, read) => {
      vi.stubGlobal('fetch', async () => Response.json(newer(answer)));

      expect(await ask()).toEqual(read);
    },
  );

  it('E09-REQ-29 (AD-44): and what a refusal says too', () => {
    const limited = new ApiError('rate_limited', { retryAfterSeconds: 60, later: 1 });
    expect(rateLimitOf(limited)).toBe(60);
    const expired = new ApiError('unauthenticated', { reason: 'expired', later: 1 });
    expect(isSessionExpired(expired)).toBe(true);
  });

  it('E09-REQ-29 (AD-44): one that lacks what the page needs is still refused', async () => {
    const { family, ...without } = ME;
    vi.stubGlobal('fetch', async () => Response.json(without));

    await expect(entry.readMe()).rejects.toThrow();
  });
});

/** Each schema inside another one, itself included. */
function* within(schema: z.ZodType): Generator<z.ZodType> {
  yield schema;
  const look = function* (value: unknown): Generator<z.ZodType> {
    if (value instanceof z.ZodType) yield* within(value);
    else if (Array.isArray(value)) for (const one of value) yield* look(one);
    else if (value && typeof value === 'object') {
      for (const one of Object.values(value)) yield* look(one);
    }
  };
  yield* look(schema.def);
}
const isStrict = (schema: z.ZodType) =>
  schema instanceof z.ZodObject && schema.def.catchall instanceof z.ZodNever;

describe('every answer that the web reads (R537)', () => {
  it('E09-REQ-29 (AD-44): a schema that is strict anywhere is never used as it is', async () => {
    const schemas = new Map<string, z.ZodType>();
    for (const file of readdirSync(CONTRACTS).filter((name) => !name.includes('.unit.'))) {
      const module = (await import(path.join(CONTRACTS, file))) as Record<string, unknown>;
      for (const [name, value] of Object.entries(module)) {
        if (value instanceof z.ZodType) schemas.set(name, value);
      }
    }
    const read = readdirSync(WEB, { recursive: true, encoding: 'utf8' })
      .filter((name) => /\.tsx?$/.test(name))
      .flatMap((file) =>
        Array.from(
          readFileSync(path.join(WEB, file), 'utf8').matchAll(
            /(tolerant\()?\b(\w+Schema)\)?\s*\.(?:parse|safeParse)\(/g,
          ),
          ([, wrapped, name = '']) => ({ file, name, wrapped: !!wrapped }),
        ),
      );
    expect(read.length, 'control').toBeGreaterThan(40);

    const strict = read.filter(({ name, wrapped }) => {
      const schema = schemas.get(name);
      if (!schema) throw new Error(`${name} is not of the contract`);
      return !wrapped && [...within(schema)].some(isStrict);
    });
    expect(strict).toEqual([]);

    // `tolerant` keeps no rule of a whole object or list: one that had any would lose it.
    for (const { name } of read.filter(({ wrapped }) => wrapped)) {
      const ruled = [...within(schemas.get(name) as z.ZodType)].filter(
        (one) =>
          (one instanceof z.ZodObject || one instanceof z.ZodArray) && !!one.def.checks?.length,
      );
      expect(ruled, name).toEqual([]);
    }
  });
});
