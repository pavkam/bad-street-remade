/**
 * Selector of each sound cue. Actors request a cue by selector; the cue's score is the file named
 * after it, in kebab case (`ExtraLife` is `assets/music/extra-life.score`).
 *
 * The three `Unused` cues are in the original's table but no actor, move or session rule
 * requests them (every request in the game names a constant below). Their scores sit in
 * `assets/music/unreachable/`, are compiled for the comparison with the recordings of the
 * original, and are not part of the browser bundle.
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

const kebabCase = (name: string): string =>
  name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** Each cue's score name, by selector. Silence has no score. */
export const SOUND_CUE_NAMES: Readonly<Record<number, string>> = Object.fromEntries(
  Object.entries(SoundCueId)
    .filter(([, selector]) => selector !== SoundCueId.Silence)
    .map(([key, selector]) => [selector, kebabCase(key)]),
);

/** The selector of each score name; the build reads the scores through it. */
export const SOUND_CUE_SELECTORS: Readonly<Record<string, number>> = Object.fromEntries(
  Object.entries(SOUND_CUE_NAMES).map(([selector, name]) => [name, Number(selector)]),
);
