/** Two musical steps per tick of the 18 Hz game clock. */
export const STEPS_PER_SECOND = 36;

export function stepsFor(milliseconds: number): number {
  const steps = Math.round((milliseconds * STEPS_PER_SECOND) / 1000);

  if (milliseconds <= 0 || !Number.isSafeInteger(steps)) {
    throw new RangeError(`Invalid duration in milliseconds: ${String(milliseconds)}`);
  }

  return Math.max(1, steps);
}
