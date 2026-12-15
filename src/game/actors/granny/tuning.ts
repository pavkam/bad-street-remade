/**
 * What decides the granny's choices (the purse throw odds, a table by bonus, are in moves.ts).
 * Odds are percent: `this.chance(45)` is true in 45 rolls of a hundred (see `Actor.chance`). Each
 * keeps the meaning of the move it governs, so a higher number makes that thing likelier.
 */
export const tuning = {
  patrol: {
    /** Laps patrolled, in all. */
    patrolLaps: 6,
  },
  rewardCheck: {
    /**
     * Two successive rolls: the first this likely to land, the second not to, and she shows off the
     * purse; any other pair declines the show.
     */
    showOffPercent: 1,
  },
} as const;
