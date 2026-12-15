/**
 * What decides the mafioso's choices: how often each happens, and how many laps he patrols.
 * Odds are percent: `this.chance(45)` is true in 45 rolls of a hundred (see `Actor.chance`). Each
 * keeps the meaning of the move it governs, so a higher number makes that thing likelier.
 */
export const tuning = {
  nearAttack: {
    /** He lets the player pass without attacking. */
    declinePercent: 45,
  },
  patrol: {
    /** At the end of a lap he keeps his heading; otherwise he turns around. */
    keepHeadingPercent: 75,
    /** A lap ends in an attack instead of patrolling on. */
    attackPercent: 55,
    /** He skips the follow-up second strike. */
    skipSecondStrikePercent: 20,
    /** Laps patrolled, in all, before he leaves. */
    patrolLaps: 9,
  },
  slowAttack: {
    /** He skips the repeated fourth strikes. */
    skipRepeatsPercent: 75,
  },
  briefInterruption: {
    /** He skips the flinch. */
    skipFlinchPercent: 25,
  },
} as const;
