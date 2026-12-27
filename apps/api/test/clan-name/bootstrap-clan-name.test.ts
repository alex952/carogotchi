/** Story 1.8: the operator names the Clan, and `Me` answers that name (AD-28). */
import { meSchema } from '@caromagotchi/contracts/auth';
import {
  bootstrapResponseSchema,
  resetClanAdminResponseSchema,
} from '@caromagotchi/contracts/clan';
import { validationFailedDetailsSchema } from '@caromagotchi/contracts/errors';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Browser, newBrowser, setCookies } from '../support/browser';
import { captureConsole } from '../support/console';
import { resetDatabase } from '../support/database';
import { expectEnvelope } from '../support/envelope';
import { everyStoredValue, onlyRow, snapshot, update } from '../support/inspect';
import { INVENTED_CLAN_NAME } from '../support/invented-names';
import { BOOTSTRAP, bootstrap, expectOk, login, OTHER_PIN, resetClanAdmin } from '../support/world';

beforeEach(resetDatabase);
afterEach(() => {
  vi.restoreAllMocks();
});

/** A second invented Clan, for the cases that need two. */
const OTHER_CLAN_NAME = 'Clan del Faro';

const { clanName: _given, ...WITHOUT_CLAN_NAME } = BOOTSTRAP;

/**
 * The answer as it was sent. The schema only checks its shape: what it returns has the names
 * normalised, which would hide one that was not.
 */
const expectSent = <T>(response: Response, schema: { parse(value: unknown): T }, status = 200) =>
  expectOk(
    response,
    {
      parse: (sent) => {
        schema.parse(sent);
        return sent as T;
      },
    },
    status,
  );

const created = async (browser: Browser, body: unknown) =>
  expectSent(await bootstrap(browser, body), bootstrapResponseSchema, 201);

/** Starts the Clan, enters with a phone of its own and returns every answer that names it. */
async function startAndEnter(clanName: string) {
  const operator = newBrowser();
  const started = await created(operator, { ...BOOTSTRAP, clanName });
  const phone = new Browser(operator.app);
  const redeemed = await phone.post('/api/device-pass/redeem', { code: started.familyCode });
  expect(redeemed.status).toBe(200);
  const entered = await expectSent(
    await login(phone, started.memberId, started.temporaryPin),
    meSchema,
  );
  return { operator, phone, started, entered };
}

const me = async (phone: Browser) => expectSent(await phone.get('/api/me'), meSchema);

const escaped = (name: string) =>
  JSON.stringify(name).replace(/[^ -~]/g, (c) => `\\u${c.charCodeAt(0).toString(16)}`);

describe('the name of the Clan that the operator gives', () => {
  it.each([INVENTED_CLAN_NAME, OTHER_CLAN_NAME])(
    'E01-REQ-162, E01-REQ-164, E01-REQ-165: «%s» is stored and answered by bootstrap, login and Me',
    async (clanName) => {
      const { phone, started, entered } = await startAndEnter(clanName);

      expect(started.clanName).toBe(clanName);
      expect((await onlyRow('clans')).name).toBe(clanName);
      expect(entered.clanName).toBe(clanName);
      expect((await me(phone)).clanName).toBe(clanName);
      expect((await phone.post('/api/me/pin/choose', { newPin: OTHER_PIN })).status).toBe(200);
      expect((await me(phone)).clanName).toBe(clanName);
    },
  );

  it('E01-REQ-165: after a database with another name, nothing returns or stores the first one', async () => {
    await startAndEnter(OTHER_CLAN_NAME);
    await resetDatabase();

    const { phone, started, entered } = await startAndEnter(INVENTED_CLAN_NAME);
    const answered = [started, entered, await me(phone)];

    expect(answered.map((body) => body.clanName)).toEqual(
      Array.from({ length: 3 }, () => INVENTED_CLAN_NAME),
    );
    expect(JSON.stringify(answered)).not.toContain(OTHER_CLAN_NAME);
    expect(await everyStoredValue()).not.toContain(OTHER_CLAN_NAME);
  });

  it.each([
    ['spaces around and repeated', '  Los   Olivos ', 'Los Olivos'],
    ['a decomposed accent', 'Los Arrayanes del Ri\u0301o', 'Los Arrayanes del R\u00edo'],
    ['a typographic apostrophe', 'Casa d’Olivo', "Casa d'Olivo"],
    ['a hyphen and digits', 'Olivos-2 de Abajo', 'Olivos-2 de Abajo'],
  ])(
    'E01-REQ-162, E01-REQ-164: a name with %s is stored and answered normalised',
    async (_name, typed, stored) => {
      const { phone, started, entered } = await startAndEnter(typed);

      expect(started.clanName).toBe(stored);
      expect((await onlyRow('clans')).name).toBe(stored);
      expect(entered.clanName).toBe(stored);
      expect((await me(phone)).clanName).toBe(stored);
    },
  );

  it('E01-REQ-164: Me answers the name that is stored now, not one kept from before', async () => {
    const { phone } = await startAndEnter(INVENTED_CLAN_NAME);
    const clan = await onlyRow('clans');

    await update('clans', String(clan.id), { name: OTHER_CLAN_NAME });

    expect((await me(phone)).clanName).toBe(OTHER_CLAN_NAME);
  });

  it('E01-REQ-164: no answer without a session names the Clan, apart from the bootstrap (INV-1)', async () => {
    const operator = newBrowser();
    const started = await created(operator, { ...BOOTSTRAP, clanName: OTHER_CLAN_NAME });
    const phone = new Browser(operator.app);

    const answers = [
      await phone.get('/api/health'),
      await phone.get('/api/me'),
      await phone.post('/api/device-pass/redeem', { code: started.familyCode }),
      await phone.get('/api/profiles'),
      await login(phone, started.memberId, started.temporaryPin === '4071' ? '6284' : '4071'),
      await resetClanAdmin(operator, { issueFamilyCode: true }),
    ];

    for (const answer of answers) expect(await answer.text()).not.toContain(OTHER_CLAN_NAME);
  });
});

describe('the names and the logs', () => {
  const names = [BOOTSTRAP.clanName, BOOTSTRAP.familyName, BOOTSTRAP.adminDisplayName];

  function expectNoName(logged: string) {
    expect(logged, 'control: the request itself was logged').not.toBe('');
    for (const name of names) expect(logged).not.toContain(name);
  }

  it('AD-16: the bootstrap logs none of the names that it is given', async () => {
    const logs = captureConsole();

    await created(newBrowser(), BOOTSTRAP);

    expectNoName(logs.text());
  });

  it('AD-16: a login logs none of the names that it answers', async () => {
    const operator = newBrowser();
    const started = await created(operator, BOOTSTRAP);
    const phone = new Browser(operator.app);
    expect((await phone.post('/api/device-pass/redeem', { code: started.familyCode })).status).toBe(
      200,
    );
    const logs = captureConsole();

    const response = await login(phone, started.memberId, started.temporaryPin);

    expect(response.status).toBe(200);
    expectNoName(logs.text());
  });
});

describe('a bootstrap without a valid name of the Clan', () => {
  const invalid: [string, unknown][] = [
    ['null', null],
    ['a number', 7],
    ['empty', ''],
    ['only spaces', '   '],
    ['25 characters', 'a'.repeat(25)],
    ['a symbol', 'Los Olivos!'],
    ['a dot', 'Los Olivos.'],
    ['a tab inside', 'Los\tOlivos'],
    ['a line break inside', 'Los\nOlivos'],
    // Invisible code points (AD-28): the first four are letters for Unicode.
    ...['\u3164', '\u115F\u1160', '\uFFA0', 'Los\u3164Olivos', 'Los\u200BOlivos'].map(
      (name): [string, unknown] => [`the invisible ${escaped(name)}`, name],
    ),
  ];

  async function expectRefused(body: unknown) {
    const operator = newBrowser();

    const response = await bootstrap(operator, body);

    expect(setCookies(response)).toEqual([]);
    const envelope = await expectEnvelope(response, 422, 'validation_failed');
    expect(validationFailedDetailsSchema.parse(envelope.error.details).fields).toEqual([
      'clanName',
    ]);
    // Every domain table: no Clan, Family, Member, code or security event.
    expect(Object.values(await snapshot()).flat()).toEqual([]);
    return operator;
  }

  it('E01-REQ-163: without clanName answers validation_failed and creates nothing', async () => {
    const operator = await expectRefused(WITHOUT_CLAN_NAME);

    // Nothing was left behind that would stop the operator from trying again.
    await created(operator, BOOTSTRAP);
  });

  it.each(invalid)(
    'E01-REQ-163, E01-REQ-166: a clanName that is %s answers validation_failed and creates nothing',
    async (_name, clanName) => {
      await expectRefused({ ...BOOTSTRAP, clanName });
    },
  );

  it.each([
    ['without clanName', WITHOUT_CLAN_NAME],
    ['with an empty clanName', { ...BOOTSTRAP, clanName: '' }],
  ])(
    'E01-REQ-163: on a Clan already started, %s answers validation_failed and changes nothing',
    async (_name, body) => {
      const operator = newBrowser();
      await created(operator, BOOTSTRAP);
      const before = await snapshot();

      await expectEnvelope(await bootstrap(operator, body), 422, 'validation_failed');

      expect(await snapshot()).toEqual(before);
    },
  );
});

describe('the stored name after the start', () => {
  it.each([
    ['a rescue', {}],
    ['a rescue that also issues a Family code', { issueFamilyCode: true }],
  ])('E01-REQ-162: %s does not change it', async (_name, request) => {
    const operator = newBrowser();
    await created(operator, { ...BOOTSTRAP, clanName: OTHER_CLAN_NAME });
    const before = await onlyRow('clans');

    await expectOk(await resetClanAdmin(operator, request), resetClanAdminResponseSchema);

    expect(await onlyRow('clans')).toEqual(before);
  });

  it('E01-REQ-162: a second bootstrap with another name answers state_changed and does not change it', async () => {
    const operator = newBrowser();
    await created(operator, { ...BOOTSTRAP, clanName: OTHER_CLAN_NAME });
    const before = await snapshot();

    await expectEnvelope(
      await bootstrap(operator, { ...BOOTSTRAP, clanName: INVENTED_CLAN_NAME }),
      409,
      'state_changed',
    );

    expect(await snapshot()).toEqual(before);
  });

  it('E01-REQ-162: of two simultaneous bootstraps the stored name is the one of the winner', async () => {
    const operator = newBrowser();
    const names = [INVENTED_CLAN_NAME, OTHER_CLAN_NAME];

    const responses = await Promise.all(
      names.map((clanName) => bootstrap(operator, { ...BOOTSTRAP, clanName })),
    );

    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    const winner = responses.findIndex((r) => r.status === 201);
    const body = bootstrapResponseSchema.parse(await responses[winner]?.json());
    expect(body.clanName).toBe(names[winner]);
    expect((await onlyRow('clans')).name).toBe(names[winner]);
  });
});
