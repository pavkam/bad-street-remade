// A spawn as it was recorded: the timeout was a count of 16-update steps (now seconds, as
// timeoutSeconds) and the entry's world position was named sceneX (now x).
const UPDATES_PER_SECOND = 50;
const UPDATES_PER_STEP = 16;

export function recordedSpawn(spawn) {
  const { timeoutSeconds, entry, ...rest } = spawn;
  const { x, facing } = entry;
  const recorded = { ...rest, entry: { sceneX: x, facing } };

  if (timeoutSeconds === undefined) {
    return recorded;
  }

  return {
    ...recorded,
    timeoutSteps: Math.round((timeoutSeconds * UPDATES_PER_SECOND) / UPDATES_PER_STEP),
  };
}
