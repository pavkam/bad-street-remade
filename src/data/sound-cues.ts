/**
 * Selector of each sound cue, equal to the number in its `assets/music/NN-name.score` file name.
 * Actors request a cue by selector; the score player plays `SOUND_CUES[selector - 1]`.
 */
export const SoundCueId = {
  /** Selector 0 has priority 0, so a request for it never replaces the cue that is playing. */
  Silence: 0,
  StreetTheme: 1,
  HeldStrikeFinale: 2,
  BulldogAttack: 3,
  ExtraLife: 4,
  UnusedRisingSlide: 5,
  GrannyTurn: 6,
  ForwardStrike: 7,
  LowHit: 8,
  SpinningHit: 9,
  MafiosoMiddleStrike: 10,
  Jump: 11,
  Landing: 12,
  UnusedOctaveSweep: 13,
  LiftStrike: 14,
  Punch: 15,
  MafiosoOuterStrike: 16,
  Knockback: 17,
  GrannyProjectile: 18,
  UnusedSustainedFifth: 19,
  HeldStrike: 20,
  FuseImpact: 21,
  Recovery: 22,
  Knockdown: 23,
} as const;
export type SoundCueId = (typeof SoundCueId)[keyof typeof SoundCueId];
