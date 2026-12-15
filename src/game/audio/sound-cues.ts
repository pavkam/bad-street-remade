/**
 * The rungs of the priority ladder, lowest first. A cue an actor requests replaces the playing one only when
 * its rung is higher, so the street theme always yields and a rung wins over every rung below it. Only the
 * order matters: the original numbered the rungs 0, 1, 3, 4, 90, 100, 120, 126, 127, 129, 130, 160 and 255.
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
  /** Unused cues, placed between the leap and the combat cues as in the original. */
  UnusedSlide: 5,
  UnusedSweep: 6,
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
 * Every sound cue: its selector and its priority rung. Actors request a cue by selector; the
 * cue's score is the file named after it, in kebab case (`ExtraLife` is
 * `assets/music/extra-life.score`). The priority decides whether a request replaces the cue that
 * is playing (see `CuePriority`).
 *
 * The three `Unused` cues are in the original's table but no actor, move or session rule
 * requests them (every request in the game names an id below). Their scores sit in
 * `tests/audio-cues/unreachable-cues/` (test evidence, not an asset), are compiled for the comparison with the recordings of the
 * original, and are not part of the browser bundle.
 */
const SOUND_CUES = {
  /** Selector 0 has priority 0, so a request for it never replaces the cue that is playing. */
  Silence: { selector: 0, priority: CuePriority.Background },
  StreetTheme: { selector: 1, priority: CuePriority.Background },
  HeldStrikeFinale: { selector: 2, priority: CuePriority.Override },
  BulldogAttack: { selector: 3, priority: CuePriority.BulldogAttack },
  ExtraLife: { selector: 4, priority: CuePriority.Fanfare },
  UnusedRisingSlide: { selector: 5, priority: CuePriority.UnusedSlide },
  GrannyTurn: { selector: 6, priority: CuePriority.Footfall },
  ForwardStrike: { selector: 7, priority: CuePriority.Background },
  LowHit: { selector: 8, priority: CuePriority.HeavyHit },
  SpinningHit: { selector: 9, priority: CuePriority.HeavyHit },
  MafiosoMiddleStrike: { selector: 10, priority: CuePriority.ArmedStrike },
  Jump: { selector: 11, priority: CuePriority.Leap },
  Landing: { selector: 12, priority: CuePriority.Footfall },
  UnusedOctaveSweep: { selector: 13, priority: CuePriority.UnusedSweep },
  LiftStrike: { selector: 14, priority: CuePriority.LiftStrike },
  Punch: { selector: 15, priority: CuePriority.Background },
  MafiosoOuterStrike: { selector: 16, priority: CuePriority.ArmedStrike },
  Knockback: { selector: 17, priority: CuePriority.Background },
  GrannyProjectile: { selector: 18, priority: CuePriority.Fanfare },
  UnusedSustainedFifth: { selector: 19, priority: CuePriority.Background },
  HeldStrike: { selector: 20, priority: CuePriority.HeldStrike },
  FuseImpact: { selector: 21, priority: CuePriority.Impact },
  Recovery: { selector: 22, priority: CuePriority.Impact },
  Knockdown: { selector: 23, priority: CuePriority.Override },
} as const;

/** Selector of each sound cue, by its name. */
export const SoundCueId = Object.fromEntries(
  Object.entries(SOUND_CUES).map(([key, cue]) => [key, cue.selector]),
) as { readonly [Key in keyof typeof SOUND_CUES]: (typeof SOUND_CUES)[Key]['selector'] };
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

/** The priority of each cue, indexed by selector, for actors comparing a request with the playing cue. */
export const CUE_PRIORITIES_BY_SELECTOR: readonly number[] = Object.values(SOUND_CUES).reduce<
  number[]
>((priorities, cue) => {
  priorities[cue.selector] = cue.priority;

  return priorities;
}, []);

/**
 * The cues the score player and the session name directly, under their old names. Only the actors still use
 * these; they are the same selectors as `SoundCueId.Silence`, `StreetTheme` and `ExtraLife`, and go when the
 * actors name `SoundCueId` themselves.
 */
export const SoundSequence = {
  None: SoundCueId.Silence,
  Music: SoundCueId.StreetTheme,
  ExtraLife: SoundCueId.ExtraLife,
} as const;
