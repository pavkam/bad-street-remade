/** Signals units send each other (not hits), matched by identity. */
export const UnitSignal = {
  Jump: 'jump',
  Blast: 'blast',
  ThrowRelease: 'throw-release',
  /** A move that needed the listener's head fell short of it. */
  HeadMissed: 'head-missed',
} as const;
/** A signal of the shipped cast, or one a family adds to `FamilySignals` (as `FamilyImpacts`). */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the shipped names, and open so that a family's declaration merges into it
export interface FamilySignals extends Record<(typeof UnitSignal)[keyof typeof UnitSignal], true> {}
export type UnitSignal = Extract<keyof FamilySignals, string>;
