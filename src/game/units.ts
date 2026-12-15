import { GameParameters } from './parameters.js';

/*
 * The units an author writes in, stated once:
 *  - distance: world units (the world is 512 wide; a scene column is two units, `toWorldUnits`);
 *  - time: game updates (`hold`, frame durations) or seconds, where a value is thought of in
 *    seconds (an enemy's timeout); a second is `UPDATES_PER_SECOND` updates;
 *  - speed: world units per update.
 * Art measurements inside pose sheets stay in the bitmap's own pixels.
 */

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
