import type { Voice } from './index.js';

/** What music says of itself besides its notes; an effect needs neither. */
interface MusicOptions {
  /** Steps of it that are over when it is first heard. */
  readonly entersAfterSteps?: number;
  /** Steps of silence before it is first heard, and after an effect. */
  readonly pauseSteps?: number;
}

/**
 * A sound: an effect, which plays once and ends with the last of its voices, or music, which plays while no
 * effect does and goes on from where one stopped it.
 *
 * It is up to three voices that play at the same time. The output sounds one tone at a time, so the first and
 * the third take turns; the second is kept in time (the sound can last longer for it) and is not heard.
 * Nothing is left of the sound before it, so an effect always sounds the same.
 */
export class Track {
  readonly entersAfterSteps: number;
  readonly pauseSteps: number;

  constructor(
    readonly voices: readonly Voice[],
    { entersAfterSteps = 0, pauseSteps = 0 }: MusicOptions = {},
  ) {
    this.entersAfterSteps = entersAfterSteps;
    this.pauseSteps = pauseSteps;
  }
}
