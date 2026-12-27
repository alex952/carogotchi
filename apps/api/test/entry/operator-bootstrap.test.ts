import { meSchema } from '@caromagotchi/contracts/auth';
import { bootstrapResponseSchema } from '@caromagotchi/contracts/clan';
import { validationFailedDetailsSchema } from '@caromagotchi/contracts/errors';
import { beforeEach, describe, expect, it } from 'vitest';
import { newBrowser, setCookies } from '../support/browser';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { expectedCodeHmac, expectedPinHmac, onlyRow, snapshot } from '../support/inspect';
import { INVENTED_CLAN_NAME, INVENTED_FAMILY_NAMES } from '../support/invented-names';
import { BOOTSTRAP, bootstrap, expectOk, login } from '../support/world';

beforeEach(resetDatabase);

const created = (response: Response) => expectOk(response, bootstrapResponseSchema, 201);

describe('POST /api/operator/bootstrap', () => {
  it('E01-REQ-07: creates the Clan, the first Family, its code and the clan admin', async () => {
    const operator = newBrowser();

    const response = await bootstrap(operator);
    expect(setCookies(response), 'the operator gets no cookie').toEqual([]);
    const body = await created(response);

    expect(await onlyRow('clans')).toMatchObject({
      name: INVENTED_CLAN_NAME,
      singleton: 1,
    });
    expect(await onlyRow('families')).toMatchObject({
      id: body.familyId,
      name: INVENTED_FAMILY_NAMES[0],
    });
    expect(await onlyRow('family_codes')).toMatchObject({
      family_id: body.familyId,
      status: 'active',
      ended_at: null,
    });
    expect(await onlyRow('members')).toMatchObject({
      id: body.memberId,
      family_id: body.familyId,
      display_name: 'Alba',
      avatar_id: 'avatar-1',
      role: 'clan_admin',
      status: 'active',
      pin_temporary: 1,
      pin_failed_count: 0,
      pin_locked_until: null,
    });
  });

  it('E01-REQ-22: the issued code is stored only as its HMAC', async () => {
    const body = await created(await bootstrap(newBrowser()));

    const row = await onlyRow('family_codes');
    expect(row.code_hmac).toBe(await expectedCodeHmac(body.familyCode));
  });

  it('E01-REQ-27: the temporary PIN is stored only as a peppered HMAC with its own salt', async () => {
    const body = await created(await bootstrap(newBrowser()));

    const row = await onlyRow('members');
    expect(row.pin_salt).toMatch(/^[0-9a-f]{32}$/);
    expect(row.pin_hmac).toBe(
      await expectedPinHmac(body.memberId, String(row.pin_salt), body.temporaryPin),
    );
  });

  it('E01-REQ-07, E01-REQ-19, E01-REQ-24: the issued credentials let the clan admin in, forced to choose a PIN', async () => {
    const body = await created(await bootstrap(newBrowser()));
    const phone = newBrowser();

    expect((await phone.post('/api/device-pass/redeem', { code: body.familyCode })).status).toBe(
      200,
    );
    const me = await expectOk(await login(phone, body.memberId, body.temporaryPin), meSchema);

    expect(me).toEqual({
      id: body.memberId,
      displayName: 'Alba',
      avatarId: 'avatar-1',
      role: 'clan_admin',
      family: { id: body.familyId, name: INVENTED_FAMILY_NAMES[0] },
      clanName: body.clanName,
      mustChoosePin: true,
    });
  });

  it('E01-REQ-07: stores the normalised names (AD-28)', async () => {
    await created(
      await bootstrap(newBrowser(), {
        ...BOOTSTRAP,
        familyName: '  Olivo   Uno ',
        adminDisplayName: ' D’Alba ',
      }),
    );

    expect((await onlyRow('families')).name).toBe(INVENTED_FAMILY_NAMES[0]);
    expect((await onlyRow('members')).display_name).toBe("D'Alba");
  });

  it('E01-REQ-08: a second bootstrap answers state_changed and changes nothing', async () => {
    const operator = newBrowser();
    await created(await bootstrap(operator));
    const before = await snapshot();

    const response = await bootstrap(operator, {
      clanName: 'Otro Clan',
      familyName: 'Otra',
      adminDisplayName: 'Otro',
      adminAvatarId: 'avatar-2',
    });

    await expectEnvelope(response, 409, 'state_changed');
    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-08: of two simultaneous bootstraps one creates the Clan and the other gets state_changed', async () => {
    const operator = newBrowser();

    const responses = await Promise.all([bootstrap(operator), bootstrap(operator)]);

    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    const loser = responses.find((r) => r.status === 409) as Response;
    await expectEnvelope(loser, 409, 'state_changed');
    for (const table of ['clans', 'families', 'family_codes', 'members']) await onlyRow(table);
  });

  it.each([
    ['an empty object', {}, ['adminAvatarId', 'adminDisplayName', 'clanName', 'familyName']],
    [
      'a Family name of 25 characters',
      { ...BOOTSTRAP, familyName: 'a'.repeat(25) },
      ['familyName'],
    ],
    ['a name with a symbol', { ...BOOTSTRAP, adminDisplayName: 'Alba!' }, ['adminDisplayName']],
    [
      'a name with a tab inside',
      { ...BOOTSTRAP, adminDisplayName: 'Al\tba' },
      ['adminDisplayName'],
    ],
    // Letters for Unicode, and nothing on the screen (AD-28).
    ...['\u3164', '\u115F\u1160', '\uFFA0', 'Al\u3164ba'].map(
      (name): [string, object, string[]] => [
        `the invisible letters of ${JSON.stringify(name).replace(/[^ -~]/g, (c) => `U+${c.charCodeAt(0).toString(16)}`)}`,
        { ...BOOTSTRAP, adminDisplayName: name },
        ['adminDisplayName'],
      ],
    ),
    ['an unknown avatar', { ...BOOTSTRAP, adminAvatarId: 'avatar-9' }, ['adminAvatarId']],
    ['an unknown field', { ...BOOTSTRAP, role: 'clan_admin' }, ['role']],
    ['a body that is not an object', [], []],
  ])(
    'E01-REQ-07: rejects %s with validation_failed and writes nothing',
    async (_name, body, fields) => {
      const response = await bootstrap(newBrowser(), body);

      const envelope = await expectEnvelope(response, 422, 'validation_failed');
      const details = validationFailedDetailsSchema.parse(envelope.error.details);
      expect([...details.fields].sort()).toEqual(fields);
      expect(Object.values(await snapshot()).flat()).toEqual([]);
    },
  );
});
