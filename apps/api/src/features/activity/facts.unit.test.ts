import { expect, it } from 'vitest';
import { newFact } from './facts';

const common = {
  owner: { memberId: 'owner', familyId: 'family' },
  carogotchiId: 'pet',
  // 23:30 and 00:30 of the next Clan day, in winter.
  occurredAt: Date.UTC(2026, 0, 15, 22, 30),
  recordedAt: Date.UTC(2026, 0, 15, 23, 30),
};

it('dates a fact by when it happened and leaves out who did not act', () => {
  const fact = newFact({
    ...common,
    type: 'carogotchi.became_sick',
    id: 'carogotchi.became_sick:pet:1',
    payload: {},
  });
  expect(fact).toEqual({
    id: 'carogotchi.became_sick:pet:1',
    type: 'carogotchi.became_sick',
    actorMemberId: null,
    actorFamilyId: null,
    carogotchiId: 'pet',
    otherCarogotchiId: null,
    ownerMemberId: 'owner',
    ownerFamilyId: 'family',
    origin: null,
    clanDay: '2026-01-15',
    occurredAt: common.occurredAt,
    recordedAt: common.recordedAt,
    payload: {},
  });
});

it('is of no Carogotchi when it is about an egg that waits', () => {
  const payload = { speciesId: 'invented', reason: 'streak' } as const;
  const fact = newFact({ ...common, type: 'egg.granted', carogotchiId: null, payload });
  expect(fact).toMatchObject({ carogotchiId: null, ownerMemberId: 'owner', payload });
});

it('names both of a date, and only of a date', () => {
  const payload = { points: 2, level: 0 };
  const fact = newFact({ ...common, type: 'interaction.date', otherCarogotchiId: 'mine', payload });
  expect(fact).toMatchObject({ carogotchiId: 'pet', otherCarogotchiId: 'mine', payload });
});

it('refuses a payload that is not of its type, such as one with a name', () => {
  const payload = { speciesId: 'invented', name: 'Brote' };
  expect(() => newFact({ ...common, type: 'carogotchi.hatched', payload })).toThrow('name');
});
