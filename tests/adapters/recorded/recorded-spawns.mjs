// A spawn as it was recorded: the timeout was a count of 16-update steps (now seconds, as
// timeoutSeconds) and the entry's world position was named sceneX (now x).
import assert from 'node:assert/strict';
import { kindNumber } from './kind-numbers.mjs';

const UPDATES_PER_SECOND = 50;
const UPDATES_PER_STEP = 16;

export function recordedSpawn(spawn) {
  const { timeoutSeconds, entry, role, ...rest } = spawn;
  const { x, facing } = entry;
  const recorded = { role: kindNumber(role), ...rest, entry: { sceneX: x, facing } };

  if (timeoutSeconds === undefined) {
    return recorded;
  }

  const steps = (timeoutSeconds * UPDATES_PER_SECOND) / UPDATES_PER_STEP;

  assert.ok(Number.isInteger(steps), `${timeoutSeconds} s is not a whole number of steps`);

  return { ...recorded, timeoutSteps: steps };
}
