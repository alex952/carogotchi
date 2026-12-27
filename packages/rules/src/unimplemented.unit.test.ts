import { care, species } from '@caromagotchi/content/data';
import { expect, it } from 'vitest';
import * as rules from './care';

// Contract commit of story 2.1: delete this file when the rules have their logic.
it('exports the eight functions of care, still without logic', () => {
  const [firstSpecies] = species;
  if (!firstSpecies) throw new Error('no Species in the content');
  const newborn: rules.CareState = {
    ...firstSpecies.hatch,
    stage: 'baby',
    warmth: 5,
    lastWarmedAt: 0,
    asleep: false,
    wellbeing: 'well',
    sadSince: null,
    growthMinutes: 0,
    lastUpdatedAt: 0,
  };
  const transition: rules.Transition = { type: 'carogotchi.became_sick', occurredAt: 0 };
  const calls: Record<keyof typeof rules, () => unknown> = {
    advance: () => rules.advance(newborn, 0, firstSpecies, care),
    applyCare: () => rules.applyCare(newborn, 'feed', { by: 'owner', now: 0 }, firstSpecies, care),
    availableActions: () => rules.availableActions(newborn, 0, firstSpecies, care),
    hatch: () => rules.hatch(newborn, 0, firstSpecies, care),
    evolve: () => rules.evolve(newborn, 0, firstSpecies, care),
    rebase: () => rules.rebase(newborn, 0),
    metersOf: () => rules.metersOf(newborn, care),
    transitionId: () => rules.transitionId('id', transition),
  };

  for (const call of Object.values(calls)) expect(call).toThrow('not implemented');
});
