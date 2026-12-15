/**
 * What decides the karate fighter's choices.
 * Odds are percent: `this.chance(45)` is true in 45 rolls of a hundred (see `Actor.chance`). Each
 * keeps the meaning of the move it governs, so a higher number makes that thing likelier.
 */
export const tuning = {
  nearAttack: {
    /** He keeps rolling at the player instead of firing hand-blasts. */
    rollInsteadPercent: 5,
  },
} as const;
