import { GameParameters } from './parameters.js';

/*
 * The units an author writes in, stated once:
 *  - distance: world units (the world is 512 wide; a scene column is two units, `toWorldUnits`);
 *  - time: game updates (`hold`, frame durations) or seconds, where a value is thought of in
 *    seconds (an enemy's timeout); a second is `UPDATES_PER_SECOND` updates;
 *  - speed: world units per update.
 * Art measurements inside pose sheets stay in the bitmap's own pixels.
 *
 * The four names of time, with their ratios (measured on the original and on the candidate that
 * matches its recordings; tag `dos-verification-v1`):
 *  - tick: one beat of the game's clock, 1/18 of a second (18.2 a second on the machine's timer).
 *    The browser clock keeps the nominal 18 (`NOMINAL_TICKS_PER_SECOND`).
 *  - frame: one paced pass of the loop, one tick long at most. Every actor takes one step (one
 *    poll) in a frame, and every frame count in a pose sheet is in frames. So a real second is
 *    18 frames.
 *  - update: the unit the game's counters (waits, banners, an enemy's timeout) are written in, a
 *    third of a frame (`UPDATES_PER_FRAME`): a counter is lowered by three each frame and stops at
 *    zero. The values are the original's (`startMessageUpdates: 90` is 30 frames).
 *  - stage second: the stage clock lowers a counter of `UPDATES_PER_SECOND` (50) updates; 50 is
 *    16 frames of three and two over, so the clock changes every 17 frames, not 16.67: a stage
 *    second is 17 frames, 0.944 of a real second. A 150 second stage lasts 2,550 frames.
 *    `seconds()` writes an authored time in these updates, which is why the two seconds differ.
 * (The original's one "update" is therefore not an actor step; that is a frame. Nothing here
 * changes a value: it names what the values already are.)
 */

/** The game's clock runs at 18 ticks a second; every wait and cue duration is counted in them. */
export const NOMINAL_TICKS_PER_SECOND = 18;

/** The updates one paced frame stands for: a third of a frame is one update. */
export const UPDATES_PER_FRAME = 3;

/** Game updates in one second of play. */
export const UPDATES_PER_SECOND = GameParameters.stage.updatesPerClockSecond;

/**
 * A time in seconds as a whole number of updates. A value that is not a whole number of updates
 * is an error rather than a silent rounding, so no authored time drifts from what is written.
 */
export function seconds(value: number): number {
  const updates = value * UPDATES_PER_SECOND;
  const whole = Math.round(updates);

  if (Math.abs(updates - whole) > 1e-6) {
    throw new RangeError(
      `${String(value)} seconds is not a whole number of updates (${String(UPDATES_PER_SECOND)} a second)`,
    );
  }

  return whole;
}
