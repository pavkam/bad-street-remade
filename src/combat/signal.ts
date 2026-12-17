/** Signals actors send each other (not hits), matched by identity. */
export const ActorSignal = {
  Jump: 'jump',
  Blast: 'blast',
  ThrowRelease: 'throw-release',
} as const;
/** A signal of the shipped cast, or one a family adds to `FamilySignals` (as `FamilyImpacts`). */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the shipped names, and open so that a family's declaration merges into it
export interface FamilySignals extends Record<
  (typeof ActorSignal)[keyof typeof ActorSignal],
  true
> {}
export type ActorSignal = Extract<keyof FamilySignals, string>;
