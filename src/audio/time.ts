import { validateNumber } from '../utils.js';

/** Two musical steps per tick of the 18 Hz game clock. */
export const STEPS_PER_SECOND = 36;

/** Round a positive duration to the nearest musical step, with a minimum of one step. */
export function stepsFor(milliseconds: number): number {
  validateNumber(milliseconds, 'milliseconds');

  const steps = Math.round((milliseconds * STEPS_PER_SECOND) / 1000);

  if (milliseconds <= 0 || !Number.isSafeInteger(steps)) {
    throw new RangeError(`Invalid duration in milliseconds: ${String(milliseconds)}`);
  }

  return Math.max(1, steps);
}
