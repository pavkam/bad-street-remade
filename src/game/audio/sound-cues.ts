/**
 * The rungs of the priority ladder, lowest first. A cue an actor requests replaces the playing one only when
 * its rung is higher, so the street theme always yields and a rung wins over every rung below it. Only the
 * order matters.
 */
const CuePriority = {
  /** The street theme and the unused or never-contested effects. */
  Background: 0,
  /** Footfalls: a turn or a landing is heard only over the theme. */
  Footfall: 1,
  LiftStrike: 2,
  /** The mafioso's strikes. */
  ArmedStrike: 3,
  Leap: 4,
  /** Combat: the extra-life fanfare and projectile, then the bulldog, then heavy hits. */
  Fanfare: 7,
  BulldogAttack: 8,
  HeavyHit: 9,
  HeldStrike: 10,
  /** Fuse impacts and recoveries cut across the held strike. */
  Impact: 11,
  /** The finale and the knockdown override everything. */
  Override: 12,
} as const;

/**
 * Every sound cue by name: the name of its score file (`assets/music/extra-life.score`) and its
 * priority rung. Actors request a cue by name; the priority decides whether a request replaces the
 * cue that is playing (see `CuePriority`). Silence has no score and the lowest rung, so a request
 * for it never replaces the cue that is playing.
 *
 * The original's cue table holds three more that nothing requests; they are test evidence only
 * (`tests/audio-cues/unreachable-cues/`).
 */
export const SoundCueId = {
  Silence: 'silence',
  StreetTheme: 'street-theme',
  HeldStrikeFinale: 'held-strike-finale',
  BulldogAttack: 'bulldog-attack',
  ExtraLife: 'extra-life',
  GrannyTurn: 'granny-turn',
  ForwardStrike: 'forward-strike',
  LowHit: 'low-hit',
  SpinningHit: 'spinning-hit',
  MafiosoMiddleStrike: 'mafioso-middle-strike',
  Jump: 'jump',
  Landing: 'landing',
  LiftStrike: 'lift-strike',
  Punch: 'punch',
  MafiosoOuterStrike: 'mafioso-outer-strike',
  Knockback: 'knockback',
  GrannyProjectile: 'granny-projectile',
  HeldStrike: 'held-strike',
  FuseImpact: 'fuse-impact',
  Recovery: 'recovery',
  Knockdown: 'knockdown',
} as const;
export type SoundCueId = (typeof SoundCueId)[keyof typeof SoundCueId];

/** The priority rung of each cue, for actors comparing a request with the playing cue. */
export const CUE_PRIORITIES: Readonly<Record<SoundCueId, number>> = {
  [SoundCueId.Silence]: CuePriority.Background,
  [SoundCueId.StreetTheme]: CuePriority.Background,
  [SoundCueId.HeldStrikeFinale]: CuePriority.Override,
  [SoundCueId.BulldogAttack]: CuePriority.BulldogAttack,
  [SoundCueId.ExtraLife]: CuePriority.Fanfare,
  [SoundCueId.GrannyTurn]: CuePriority.Footfall,
  [SoundCueId.ForwardStrike]: CuePriority.Background,
  [SoundCueId.LowHit]: CuePriority.HeavyHit,
  [SoundCueId.SpinningHit]: CuePriority.HeavyHit,
  [SoundCueId.MafiosoMiddleStrike]: CuePriority.ArmedStrike,
  [SoundCueId.Jump]: CuePriority.Leap,
  [SoundCueId.Landing]: CuePriority.Footfall,
  [SoundCueId.LiftStrike]: CuePriority.LiftStrike,
  [SoundCueId.Punch]: CuePriority.Background,
  [SoundCueId.MafiosoOuterStrike]: CuePriority.ArmedStrike,
  [SoundCueId.Knockback]: CuePriority.Background,
  [SoundCueId.GrannyProjectile]: CuePriority.Fanfare,
  [SoundCueId.HeldStrike]: CuePriority.HeldStrike,
  [SoundCueId.FuseImpact]: CuePriority.Impact,
  [SoundCueId.Recovery]: CuePriority.Impact,
  [SoundCueId.Knockdown]: CuePriority.Override,
};
