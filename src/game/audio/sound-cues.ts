/**
 * Selector of each sound cue. Actors request a cue by selector; the cue's score is the file named
 * after it, in kebab case (`ExtraLife` is `assets/music/extra-life.score`).
 *
 * The three `Unused` cues are in the original's table but no actor, move or session rule
 * requests them (every request in the game names a constant below). Their scores sit in
 * `tests/audio-cues/unreachable-cues/` (test evidence, not an asset), are compiled for the comparison with the recordings of the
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

/**
 * The rungs of the priority ladder. A cue an actor requests replaces the playing one only when its
 * priority is higher, so the street theme always yields and a rung wins over every rung below it.
 */
const CuePriority = {
  /** The street theme and the unused or never-contested effects. */
  Background: 0,
  /** Footfalls: a turn or a landing is heard only over the theme. */
  Footfall: 1,
  LiftStrike: 3,
  /** The mafioso's strikes. */
  ArmedStrike: 4,
  Leap: 90,
  /** Unused cues, placed between the leap and the combat cues as in the original. */
  UnusedSlide: 100,
  UnusedSweep: 120,
  /** Combat: the extra-life fanfare and projectile, then the bulldog, then heavy hits. */
  Fanfare: 126,
  BulldogAttack: 127,
  HeavyHit: 129,
  HeldStrike: 130,
  /** Fuse impacts and recoveries cut across the held strike. */
  Impact: 160,
  /** The finale and the knockdown override everything. */
  Override: 255,
} as const;

const CUE_PRIORITIES: Readonly<Record<keyof typeof SoundCueId, number>> = {
  Silence: CuePriority.Background,
  StreetTheme: CuePriority.Background,
  HeldStrikeFinale: CuePriority.Override,
  BulldogAttack: CuePriority.BulldogAttack,
  ExtraLife: CuePriority.Fanfare,
  UnusedRisingSlide: CuePriority.UnusedSlide,
  GrannyTurn: CuePriority.Footfall,
  ForwardStrike: CuePriority.Background,
  LowHit: CuePriority.HeavyHit,
  SpinningHit: CuePriority.HeavyHit,
  MafiosoMiddleStrike: CuePriority.ArmedStrike,
  Jump: CuePriority.Leap,
  Landing: CuePriority.Footfall,
  UnusedOctaveSweep: CuePriority.UnusedSweep,
  LiftStrike: CuePriority.LiftStrike,
  Punch: CuePriority.Background,
  MafiosoOuterStrike: CuePriority.ArmedStrike,
  Knockback: CuePriority.Background,
  GrannyProjectile: CuePriority.Fanfare,
  UnusedSustainedFifth: CuePriority.Background,
  HeldStrike: CuePriority.HeldStrike,
  FuseImpact: CuePriority.Impact,
  Recovery: CuePriority.Impact,
  Knockdown: CuePriority.Override,
};

/** The priority of each cue, indexed by selector, for actors comparing a request with the playing cue. */
export const CUE_PRIORITIES_BY_SELECTOR: readonly number[] = Object.entries(SoundCueId).reduce<
  number[]
>((priorities, [name, selector]) => {
  priorities[selector] = CUE_PRIORITIES[name as keyof typeof SoundCueId];

  return priorities;
}, []);

export const SoundSequence = { None: 0, Music: 1, ExtraLife: 4 } as const;
