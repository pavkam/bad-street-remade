// A spawn as it was recorded: the timeout was a count of 16-update steps, and is now in seconds.
const UPDATES_PER_SECOND = 50;
const UPDATES_PER_STEP = 16;

export function recordedSpawn(spawn) {
  const { timeoutSeconds, ...rest } = spawn;

  if (timeoutSeconds === undefined) {
    return spawn;
  }

  return {
    ...rest,
    timeoutSteps: Math.round((timeoutSeconds * UPDATES_PER_SECOND) / UPDATES_PER_STEP),
  };
}
