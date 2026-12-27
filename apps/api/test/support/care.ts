/** Steps that the tests of story 2.3 share. Seeds and calls are in `carogotchis.ts`. */
import type { CareAction, Transition } from '@caromagotchi/contracts/carogotchi';
import { expect } from 'vitest';
import { cared, factTypes, gameRows, kidAtHome, success } from './adoption';
import { facts, newCommandId, seedBaby, takeCare } from './carogotchis';
import { rowById } from './inspect';
import { transitionId } from './seams';

export const MINUTE = 60_000;

/** The six actions of story 2.3, each with a state of a baby in which it is accepted. */
export const ACTIONS = [
  ['feed', { food: 2000 }],
  ['clean', { hygiene: 2000 }],
  ['play', { happiness: 2000 }],
  ['sleep', { energy: 3000 }],
  ['wake', { asleep: 1 as const }],
  ['heal', { food: 0, wellbeing: 'sick' as const }],
] as const;

/**
 * Example B of the design: a baby with 7200 in all four becomes sad after 1920 minutes and sick
 * after 3360. These are what a command saves of them.
 */
export const NEGLECT = {
  sad: (from: number): Transition => ({
    type: 'carogotchi.became_sad',
    occurredAt: from + 1920 * MINUTE,
    stats: ['food', 'happiness'],
  }),
  sick: (from: number): Transition => ({
    type: 'carogotchi.became_sick',
    occurredAt: from + 3360 * MINUTE,
  }),
};

export const idsOf = (carogotchiId: string, transitions: readonly Transition[]) =>
  transitions.map((transition) => transitionId(carogotchiId, transition));

/** A world, the phone of the kid and one baby of theirs. */
export async function kidWithBaby(seed: Parameters<typeof seedBaby>[1] = {}) {
  const context = await kidAtHome();
  const pet = await seedBaby(context.kid.id, seed);
  const send = (action: CareAction, commandId = newCommandId()) =>
    takeCare(context.phone, pet.id, action, commandId);
  const stored = async () => {
    const row = await rowById('carogotchis', pet.id);
    if (!row) throw new Error('the Carogotchi is gone');
    return row;
  };
  return {
    ...context,
    pet,
    send,
    stored,
    /** The action must be accepted. */
    accept: async (action: CareAction) => cared(await send(action)),
  };
}

/** The answer is a refusal with that reason, and the game is as it was. */
export async function expectRefused(send: () => Promise<Response>, reason: string) {
  const before = await gameRows();
  const found = await success(await send(), 409);
  expect(found.body.error).toMatchObject({ code: 'state_changed', details: { reason } });
  expect(await gameRows()).toEqual(before);
}

/** Type, id, instants and author of each stored fact, in order of `seq`. */
export const factLines = async () =>
  (await facts()).map((fact) => {
    const row = fact as unknown as Record<string, unknown>;
    return {
      type: row.type,
      actor: row.actor_member_id,
      at: row.occurred_at,
      recorded: row.recorded_at,
      payload: row.payload,
    };
  });

export { factTypes };
