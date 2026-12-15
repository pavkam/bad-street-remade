/**
 * What decides the bulldog's choices.
 * Odds are percent: `this.chance(45)` is true in 45 rolls of a hundred (see `Actor.chance`). Each
 * keeps the meaning of the move it governs, so a higher number makes that thing likelier.
 */
export const tuning = {
  nearAttack: {
    /** He skips the barking and the two standing turns after the leap. */
    skipBarkPercent: 75,
  },
} as const;
