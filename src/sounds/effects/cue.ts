import type { Cue, Mixing } from '../../audio/index.js';

/*
 * How loud each cue sits in the mix (../README.md, "The mix"). Every cue asked for plays to its end. While one
 * sounds, the music and every cue of a lower priority are turned down by its `duckDb` decibels, and they
 * swell back after it. The music is priority 0.
 */

/** Long and tune-like cues: over the music, under the fighting. */
export const TUNE: Mixing = { priority: 1, duckDb: 8 };

/** Blows and other short sounds of the fight: on top. */
export const HIT: Mixing = { priority: 2, duckDb: 4.5 };

/** Small sounds that come again and again, like paws: under the blows, and the music does not dip for them. */
export const STEP: Mixing = { priority: 1, duckDb: 0 };

/** The cue whose recording is `assets/sounds/<name>.wav`, made from the score `<name>.json`. */
export function cue(name: string, mixing: Mixing): Cue {
  return { name, ...mixing };
}
