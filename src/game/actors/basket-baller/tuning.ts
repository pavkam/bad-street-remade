/**
 * What decides the basket baller's choices.
 * Odds are percent: `this.chance(45)` is true in 45 rolls of a hundred (see `Actor.chance`). Each
 * keeps the meaning of the move it governs, so a higher number makes that thing likelier.
 */
export const tuning = {
  patrol: {
    /** He throws at once; otherwise he dribbles two more strides before the throw. */
    throwAtOncePercent: 90,
  },
} as const;
