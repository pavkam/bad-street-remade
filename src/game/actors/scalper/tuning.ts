/**
 * What decides the scalper's choices.
 * Odds are percent: `this.chance(45)` is true in 45 rolls of a hundred (see `Actor.chance`). Each
 * keeps the meaning of the move it governs, so a higher number makes that thing likelier.
 */
export const tuning = {
  playerEncounter: {
    /** He skips the bomb attempt; the bomb and the heart are never both offered. */
    skipBombPercent: 25,
  },
} as const;
