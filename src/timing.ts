import { ok, validateInteger } from './utils.js';

/** Movement, collision checks and sound advance together at the original 18 Hz. */
export const STEPS_PER_SECOND = 18;

/** One fixed simulation step in milliseconds. */
export const STEP_MS = 1000 / STEPS_PER_SECOND;

/** Schedule a positive duration on the nearest simulation step, independently of display FPS. */
export function simulationSteps(milliseconds: number): number {
  validateInteger(milliseconds, 'milliseconds', 1);

  return Math.max(1, Math.round(milliseconds / STEP_MS));
}

/** Read monotonic elapsed time. Replay clocks supply only fixed simulation ticks. */
export function nowMilliseconds(clock: {
  readMilliseconds?(): number;
  readTick(): number;
}): number {
  const milliseconds = clock.readMilliseconds?.() ?? Math.round(clock.readTick() * STEP_MS);

  ok(Number.isFinite(milliseconds) && milliseconds >= 0, 'Invalid elapsed time');

  return milliseconds;
}
