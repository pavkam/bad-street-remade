import { validateNumber } from '../utils.js';

/** Musical steps per second at the written tempo. */
export const STEPS_PER_SECOND = 36;
/** The mixer sounds two score steps together in each batch. */
export const STEPS_PER_TICK = 2;
/** Time between mixer updates at the written tempo. */
export const AUDIO_INTERVAL_MS = (1000 * STEPS_PER_TICK) / STEPS_PER_SECOND;

/** Wake frequently enough to keep both music and effects on time during still screens. */
export const AUDIO_POLL_MS = 8;

/** Round a positive duration to the nearest musical step, with a minimum of one step. */
export function stepsFor(milliseconds: number): number {
  validateNumber(milliseconds, 'milliseconds');

  const steps = Math.round((milliseconds * STEPS_PER_SECOND) / 1000);

  if (milliseconds <= 0 || !Number.isSafeInteger(steps)) {
    throw new RangeError(`Invalid duration in milliseconds: ${String(milliseconds)}`);
  }

  return Math.max(1, steps);
}
