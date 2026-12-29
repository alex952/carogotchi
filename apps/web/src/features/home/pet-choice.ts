import type { CarogotchiView } from '@caromagotchi/contracts/carogotchi';

/**
 * Which Carogotchi of a Member is on the screen, for Casa and for Mochila (D-E05-46). In memory
 * only: one of these for each Member.
 */
export function createPetChoice() {
  /** The one that the person has chosen, or that is kept on the screen. */
  let chosen: string | undefined;
  /** The one that was last on the screen. */
  let last: string | undefined;
  /** Sent to rest from this device, and not yet seen resting. */
  const leaving = new Set<string>();

  return {
    /**
     * The chosen one; without a choice, the first one at home. One that another device sends to rest
     * stays; one sent from here leaves its place.
     */
    shown<Pet extends CarogotchiView>(pets: readonly Pet[]): Pet | undefined {
      for (const { id, resting } of pets) {
        if (!resting || !leaving.delete(id)) continue;
        if (chosen === id) chosen = undefined;
        if (last === id) last = undefined;
      }
      const kept =
        pets.find(({ id }) => id === chosen) ??
        pets.find(({ id, resting }) => id === last && resting);
      if (kept) chosen = kept.id;
      const pet = kept ?? pets.find(({ resting }) => !resting) ?? pets[0];
      last = pet?.id;
      return pet;
    },
    choose(id: string): void {
      chosen = id;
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
