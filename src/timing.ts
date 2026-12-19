import { ok, validateInteger } from './utils.js';

/** The recorded distance of a stride and its attack windows assume this much playing time per turn. */
const TURNS_PER_SECOND = 18;

/** Duration of one ordered movement and combat update. Display refreshes have no effect on it. */
export const STEP_MS = 1000 / TURNS_PER_SECOND;

/** Schedule a rule on the nearest turn, including at least one update. */
export function simulationSteps(milliseconds: number): number {
  validateInteger(milliseconds, 'milliseconds', 1);

  return Math.max(1, Math.round(milliseconds / STEP_MS));
}

/** Read the host's monotonic clock, including partial milliseconds. */
export function nowMilliseconds(clock: { readMilliseconds(): number }): number {
  const milliseconds = clock.readMilliseconds();

  ok(Number.isFinite(milliseconds) && milliseconds >= 0, 'Invalid elapsed time');

  return milliseconds;
}

/** Count deadlines reached. Multiplying back handles an exact deadline rounded down by division. */
export function elapsedIntervals(milliseconds: number, interval: number): number {
  ok(Number.isFinite(milliseconds) && milliseconds >= 0);
  ok(Number.isFinite(interval) && interval > 0);

  const whole = Math.floor(milliseconds / interval);

  return (whole + 1) * interval <= milliseconds ? whole + 1 : whole;
}
