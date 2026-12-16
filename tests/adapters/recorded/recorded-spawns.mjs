// A spawn as it was recorded: the timeout was a count of 16-frame steps (now frames, as
// timeoutFrames) and the entry's world position was named sceneX (now x).
import assert from 'node:assert/strict';
import { kindNumber } from './kind-numbers.mjs';

const FRAMES_PER_STEP = 16;

export function recordedSpawn(spawn) {
  const { timeoutFrames, entry, role, ...rest } = spawn;
  const { x, facing } = entry;
  const recorded = { role: kindNumber(role), ...rest, entry: { sceneX: x, facing } };

  if (timeoutFrames === undefined) {
    return recorded;
  }

  const steps = timeoutFrames / FRAMES_PER_STEP;

  assert.ok(Number.isInteger(steps), `${timeoutFrames} frames is not a whole number of steps`);

  return { ...recorded, timeoutSteps: steps };
}
