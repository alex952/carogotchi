import { describe, expect, it } from 'vitest';
import {
  changePinRequestSchema,
  createProfileRequestSchema,
  pinIncorrectDetailsSchema,
  unauthenticatedDetailsSchema,
  updateProfileRequestSchema,
  verifyPinRequestSchema,
} from './auth';

describe('the details of pin_incorrect', () => {
  it.each([1, 2])('say that %i attempts are left', (attemptsLeft) => {
    expect(pinIncorrectDetailsSchema.parse({ attemptsLeft })).toEqual({ attemptsLeft });
  });

  it.each([
    {},
    { attemptsLeft: 0 },
    { attemptsLeft: 3 },
    { attemptsLeft: 1.5 },
    { attemptsLeft: '2' },
    { attemptsLeft: 2, memberId: 'x' },
  ])('are never %j', (details) => {
    expect(pinIncorrectDetailsSchema.safeParse(details).success).toBe(false);
  });
});

describe('the details of unauthenticated', () => {
  it('say that the session expired', () => {
    expect(unauthenticatedDetailsSchema.parse({ reason: 'expired' })).toEqual({
      reason: 'expired',
    });
  });

  it.each([{}, { reason: 'closed' }, { reason: 'expired', since: 1 }])(
    'are never %j',
    (details) => {
      expect(unauthenticatedDetailsSchema.safeParse(details).success).toBe(false);
    },
  );
});

describe('the requests of a person about their own profile', () => {
  const profile = { displayName: 'Nuevo', avatarId: 'avatar-2', pin: '4071' };

  it('a new profile needs a name, an avatar and a PIN', () => {
    expect(createProfileRequestSchema.parse({ ...profile, displayName: '  Nuevo ' })).toEqual(
      profile,
    );
    for (const field of ['displayName', 'avatarId', 'pin'] as const) {
      const { [field]: _, ...without } = profile;
      expect(createProfileRequestSchema.safeParse(without).success, field).toBe(false);
    }
    for (const wrong of [
      { displayName: 'a'.repeat(13) },
      { avatarId: 'avatar-9' },
      { pin: 4071 },
    ]) {
      expect(createProfileRequestSchema.safeParse({ ...profile, ...wrong }).success).toBe(false);
    }
    expect(createProfileRequestSchema.safeParse({ ...profile, role: 'member' }).success).toBe(
      false,
    );
  });

  it.each([{ displayName: 'Otro' }, { avatarId: 'avatar-3' }])('changes only %j', (change) => {
    expect(updateProfileRequestSchema.parse(change)).toEqual(change);
  });

  it('changes something, and nothing else', () => {
    for (const wrong of [{}, { role: 'clan_admin' }, { avatarId: 'avatar-3', pin: '4071' }]) {
      expect(updateProfileRequestSchema.safeParse(wrong).success).toBe(false);
    }
  });

  it.each(['123', '12345', '12a4', '１２３４'])('a PIN is never %j', (pin) => {
    expect(verifyPinRequestSchema.safeParse({ pin }).success).toBe(false);
    expect(changePinRequestSchema.safeParse({ currentPin: pin, newPin: '6284' }).success).toBe(
      false,
    );
    expect(changePinRequestSchema.safeParse({ currentPin: '4071', newPin: pin }).success).toBe(
      false,
    );
  });
});
