/**
 * What decides the gorilla's choices.
 * Odds are percent: `this.chance(45)` is true in 45 rolls of a hundred (see `Actor.chance`). Each
 * keeps the meaning of the move it governs, so a higher number makes that thing likelier.
 */
export const tuning = {
  boundaryApproach: {
    /** He jump-attacks again instead of advancing on the player. */
    jumpAgainPercent: 50,
  },
} as const;
