import type { Voice } from './index.js';

/** What music says of itself besides its notes; an effect needs neither. */
interface MusicOptions {
  /** Steps of it that are over when it is first heard. */
  readonly entersAfterSteps?: number;
  /** Steps of silence before it is first heard, and after an effect. */
  readonly pauseSteps?: number;
}

/** A sound has this many voices at most. */
const MOST_VOICES = 2;

/**
 * A sound: an effect, which plays once and ends with the last of its voices, or music, which plays while no
 * effect does and goes on from where one stopped it.
 *
 * It is one voice, or two that play at the same time. The output sounds one tone at a time, so two voices take
 * turns when both have something new, the second one first.
 * Nothing is left of the sound before it, so an effect always sounds the same.
 */
export class Track {
  readonly entersAfterSteps: number;
  readonly pauseSteps: number;

  constructor(
    readonly voices: readonly [Voice] | readonly [Voice, Voice],
    { entersAfterSteps = 0, pauseSteps = 0 }: MusicOptions = {},
  ) {
    if (voices.length < 1 || voices.length > MOST_VOICES) {
      throw new RangeError(
        `A sound has one voice or two, and this one has ${String(voices.length)}`,
      );
    }

    this.entersAfterSteps = entersAfterSteps;
    this.pauseSteps = pauseSteps;
  }
}
