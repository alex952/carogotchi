import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';

/**
 * Which Carogotchi of a Member is on the screen, for Casa and for Mochila (D-E05-46). In memory
 * only: one of these for each Member.
 */
export function createPetChoice() {
  let shownId: string | undefined;
  /** Sent to rest from this device, and not yet seen resting. */
  const leaving = new Set<string>();

  return {
    /**
     * The one that was on the screen, chosen or not: neither one that comes home nor another device
     * that sends it to rest takes its place. Otherwise the first one at home, also in the place of
     * one sent to rest from here.
     */
    shown<Pet extends CarogotchiView>(pets: readonly Pet[]): Pet | undefined {
      for (const { id, resting } of pets) {
        if (resting && leaving.delete(id) && shownId === id) shownId = undefined;
      }
      const pet =
        pets.find(({ id }) => id === shownId) ?? pets.find(({ resting }) => !resting) ?? pets[0];
      shownId = pet?.id;
      return pet;
    },
    choose(id: string): void {
      shownId = id;
    },
    restSent(id: string): void {
      leaving.add(id);
    },
    restRefused(id: string): void {
      leaving.delete(id);
    },
  };
}

export type PetChoice = ReturnType<typeof createPetChoice>;
