/** The six care actions of story 2.3: `POST /api/carogotchis/{id}/care`. */
import { beforeEach, describe, expect, it } from 'vitest';
import { answer } from '../support/adoption';
import { expectRefused, factTypes, kidWithBaby } from '../support/care';
import { facts, newCommandId, seedCarogotchi, takeCare } from '../support/carogotchis';
import { TEST_NOW } from '../support/clock';
import { resetDatabase } from '../support/database';
import { expectInvalid } from '../support/entry-and-me';
import { expectEnvelope } from '../support/envelope';
import { snapshotExceptRenewal } from '../support/inspect';

beforeEach(resetDatabase);

/** Every stat above the threshold of 1440, so that the baby stays `well`. */
const HUNGRY = { food: 2000, hygiene: 2000, happiness: 2000, energy: 3000 };

describe('the effect of each action', () => {
  it.each([
    ['E02-REQ-61', 'feed', { food: 4880 }],
    ['E02-REQ-62', 'clean', { hygiene: 6320 }],
    ['E02-REQ-63', 'play', { happiness: 4880, energy: 2280 }],
  ] as const)('%s: «%s» changes only what it says', async (_req, action, changed) => {
    const { accept, stored } = await kidWithBaby(HUNGRY);

    const body = await accept(action);

    const stats = { ...HUNGRY, ...changed };
    expect(body.carogotchi).toMatchObject({ stats, wellbeing: 'well', asleep: false, version: 2 });
    expect(body.transitions).toEqual([]);
    expect(await stored()).toMatchObject({ ...stats, wellbeing: 'well', asleep: 0, version: 2 });
  });

  it('E02-REQ-64: «sleep» puts it to sleep and «wake» wakes it, without touching the stats', async () => {
    const { accept, stored } = await kidWithBaby(HUNGRY);

    const asleep = await accept('sleep');
    expect(asleep.carogotchi).toMatchObject({ asleep: true, stats: HUNGRY });
    expect(asleep.carogotchi.actions).toMatchObject({ wake: 'ok', feed: 'asleep' });
    expect(await stored()).toMatchObject({ ...HUNGRY, asleep: 1, version: 2 });

    const awake = await accept('wake');
    expect(awake.carogotchi).toMatchObject({ asleep: false, stats: HUNGRY });
    expect(awake.carogotchi.actions).toMatchObject({ sleep: 'ok', wake: 'awake' });
    expect(await stored()).toMatchObject({ ...HUNGRY, asleep: 0, version: 3 });
  });

  it('E02-REQ-61: the answer says what can be done next (`actions` of the owner)', async () => {
    const { accept } = await kidWithBaby({ food: 3000 });

    const body = await accept('feed');

    expect(body.carogotchi.actions).toEqual({
      warm: 'not_egg',
      feed: 'not_needed',
      clean: 'not_needed',
      play: 'not_needed',
      sleep: 'not_needed',
      wake: 'awake',
      heal: 'not_sick',
    });
  });

  it('E02-REQ-72: care costs nothing and needs no item: one after another, without a grant', async () => {
    const { accept, stored } = await kidWithBaby({ food: 0, wellbeing: 'sick', hygiene: 1000 });

    await accept('feed');
    await accept('feed');
    await accept('clean');

    expect(await stored()).toMatchObject({ food: 5760, hygiene: 5320, version: 4 });
  });

  it('E02-REQ-61, E02-REQ-70: an adult is cared for in the same way', async () => {
    const { accept } = await kidWithBaby({ stage: 'adult', evolved_at: TEST_NOW, food: 2000 });

    expect((await accept('feed')).carogotchi).toMatchObject({
      stage: 'adult',
      stats: { food: 4880 },
    });
  });
});

describe('the limits', () => {
  it.each([
    ['E02-REQ-61, E02-REQ-67', 'feed', 'food', 5760, 7200],
    ['E02-REQ-62, E02-REQ-67', 'clean', 'hygiene', 5760, 7200],
    ['E02-REQ-63, E02-REQ-67', 'play', 'happiness', 5760, 7200],
  ] as const)(
    '%s: «%s» is accepted with 4 segments and stops at the top',
    async (...[, action, stat, value, after]) => {
      const { accept, stored } = await kidWithBaby({ [stat]: value });

      await accept(action);

      expect((await stored())[stat]).toBe(after);
    },
  );

  it.each([
    ['feed', 'food'],
    ['clean', 'hygiene'],
    ['play', 'happiness'],
    ['sleep', 'energy'],
  ] as const)('E02-REQ-67: «%s» with 5 segments of %s reads not_needed', async (action, stat) => {
    const { send } = await kidWithBaby({ [stat]: 5761 });

    await expectRefused(() => send(action), 'not_needed');
  });

  it('E02-REQ-64: «sleep» is accepted with 4 segments of energy', async () => {
    const { accept } = await kidWithBaby({ energy: 5760 });

    expect((await accept('sleep')).carogotchi.asleep).toBe(true);
  });

  it('E02-REQ-63: «play» is accepted with 2161 of energy and takes 720', async () => {
    const { accept } = await kidWithBaby({ happiness: 2000, energy: 2161 });

    expect((await accept('play')).carogotchi).toMatchObject({
      stats: { happiness: 4880, energy: 1441 },
      wellbeing: 'well',
    });
  });

  it('E02-REQ-68: «play» with 2160 of energy reads too_tired', async () => {
    const { send } = await kidWithBaby({ happiness: 2000, energy: 2160 });

    await expectRefused(() => send('play'), 'too_tired');
  });
});

describe('«heal»', () => {
  const NOTHING = { food: 0, hygiene: 0, happiness: 0, energy: 0 };
  const TWO = { food: 2880, hygiene: 2880, happiness: 2880, energy: 2880 };

  it.each([
    ['awake', 0],
    ['asleep', 1],
  ] as const)(
    'E02-REQ-65, E02-REQ-71: from 0/0/0/0 %s, it is well at once and sleeps as before',
    async (...[, asleep]) => {
      const { accept, stored, kid } = await kidWithBaby({ ...NOTHING, asleep, wellbeing: 'sick' });

      const body = await accept('heal');

      expect(body.carogotchi).toMatchObject({
        stats: TWO,
        meters: { food: 2, hygiene: 2, happiness: 2, energy: 2 },
        wellbeing: 'well',
        asleep: asleep === 1,
      });
      expect(body.transitions).toEqual([
        { type: 'carogotchi.recovered', occurredAt: TEST_NOW, by: 'owner' },
      ]);
      expect(await stored()).toMatchObject({ ...TWO, wellbeing: 'well', sad_since: null, asleep });
      expect(await facts()).toMatchObject([
        { type: 'care.performed', actor_member_id: kid.id, payload: { action: 'heal' } },
        { type: 'carogotchi.recovered', actor_member_id: kid.id, payload: { by: 'owner' } },
      ]);
    },
  );

  it('E02-REQ-65: a stat that is already higher is not lowered', async () => {
    const { accept } = await kidWithBaby({
      food: 0,
      hygiene: 5000,
      happiness: 2879,
      energy: 7200,
      wellbeing: 'sick',
    });

    expect((await accept('heal')).carogotchi.stats).toEqual({
      food: 2880,
      hygiene: 5000,
      happiness: 2880,
      energy: 7200,
    });
  });
});

describe('care of a sick one', () => {
  const POORLY = { food: 0, hygiene: 0, happiness: 0, energy: 3000, wellbeing: 'sick' } as const;

  it('E02-REQ-12, E02-REQ-70: it stays sick until «heal», even with no stat low', async () => {
    const { accept, send, stored } = await kidWithBaby({ ...POORLY, happiness: 2000 });

    for (const action of ['feed', 'clean', 'sleep', 'wake'] as const) {
      expect((await accept(action)).carogotchi.wellbeing).toBe('sick');
    }
    expect(await stored()).toMatchObject({ food: 2880, hygiene: 4320, wellbeing: 'sick' });
    await expectRefused(() => send('play'), 'sick');

    expect((await accept('heal')).carogotchi.wellbeing).toBe('well');
  });
});

describe('the wellbeing after an action', () => {
  it('E02-REQ-70, E02-REQ-71: sad that is well again is not a fact nor a transition', async () => {
    const { accept, stored } = await kidWithBaby({
      food: 1000,
      wellbeing: 'sad',
      sad_since: TEST_NOW,
    });

    const body = await accept('feed');

    expect(body.carogotchi.wellbeing).toBe('well');
    expect(body.transitions).toEqual([]);
    expect(await stored()).toMatchObject({ wellbeing: 'well', sad_since: null });
    expect(await factTypes()).toEqual(['care.performed']);
  });

  it('E02-REQ-70: with another stat still low it stays sad since the same instant', async () => {
    const since = TEST_NOW - 3_600_000;
    const { accept, stored } = await kidWithBaby({
      food: 1000,
      hygiene: 1000,
      wellbeing: 'sad',
      sad_since: since,
    });

    expect((await accept('feed')).carogotchi.wellbeing).toBe('sad');
    expect(await stored()).toMatchObject({ wellbeing: 'sad', sad_since: since });
  });
});

describe('the reason of a refusal', () => {
  const SIX = ['feed', 'clean', 'play', 'sleep', 'wake', 'heal'] as const;

  it.each(SIX)('E02-REQ-66, E02-REQ-69: «%s» on an egg reads egg', async (action) => {
    const { phone, kid } = await kidWithBaby();
    const egg = await seedCarogotchi(kid.id);

    await expectRefused(() => takeCare(phone, egg.id, action), 'egg');
  });

  /** Asleep, sick, every meter full and no reason left out: the first of the order wins. */
  it.each(['feed', 'clean', 'play', 'sleep'] as const)(
    'E02-REQ-66, E02-REQ-69: «%s» while asleep reads asleep, before sick and not_needed',
    async (action) => {
      const { send } = await kidWithBaby({ asleep: 1, wellbeing: 'sick' });

      await expectRefused(() => send(action), 'asleep');
    },
  );

  it('E02-REQ-66: «wake» while awake reads awake', async () => {
    const { send } = await kidWithBaby();

    await expectRefused(() => send('wake'), 'awake');
  });

  it.each([
    ['well', {}],
    ['sad', { food: 0, sad_since: TEST_NOW }],
    ['well and asleep', { asleep: 1 as const }],
  ] as const)('E02-REQ-66: «heal» of one that is %s reads not_sick', async (name, seed) => {
    const wellbeing = name === 'sad' ? 'sad' : 'well';
    const { send } = await kidWithBaby({ ...seed, wellbeing });

    await expectRefused(() => send('heal'), 'not_sick');
  });

  it('E02-REQ-69: «play» reads sick before not_needed and too_tired', async () => {
    const { send } = await kidWithBaby({ energy: 0, wellbeing: 'sick' });

    await expectRefused(() => send('play'), 'sick');
  });

  it('E02-REQ-69: «play» reads not_needed before too_tired', async () => {
    const { send } = await kidWithBaby({ energy: 0, wellbeing: 'sad', sad_since: TEST_NOW });

    await expectRefused(() => send('play'), 'not_needed');
  });
});

describe('only the intention travels', () => {
  it.each([
    ['food', 7200],
    ['stats', { food: 7200 }],
    ['amount', 2880],
    ['asleep', false],
    ['wellbeing', 'well'],
  ])('E02-REQ-77: a request with «%s» is not valid and changes nothing', async (key, value) => {
    const { phone, pet } = await kidWithBaby({ food: 2000 });
    const before = await snapshotExceptRenewal();

    const response = await phone.post(`/api/carogotchis/${pet.id}/care`, {
      commandId: newCommandId(),
      action: 'feed',
      [key]: value,
    });

    await expectEnvelope(response, 422, 'validation_failed');
    expect(await snapshotExceptRenewal()).toEqual(before);
  });

  it('E02-REQ-77: an action that does not exist is not valid', async () => {
    const { phone, pet } = await kidWithBaby();

    await expectInvalid(await takeCare(phone, pet.id, 'cure'), ['action']);
  });
});

describe('a command delivered twice', () => {
  it('E02-REQ-72: the same commandId again answers the same and has one effect', async () => {
    const { send, stored } = await kidWithBaby({ food: 2000 });
    const commandId = newCommandId();

    const first = await answer(await send('feed', commandId));
    const again = await answer(await send('feed', commandId));

    expect(first.status).toBe(200);
    expect(again).toEqual(first);
    expect((await stored()).food).toBe(4880);
    expect(await factTypes()).toEqual(['care.performed']);
  });
});
