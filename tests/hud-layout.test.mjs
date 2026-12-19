import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureHudFrames } from './pins/hud-panel/hud-frames.mjs';

const expected = JSON.parse(readFileSync(new URL('./fixtures/hud-frames.json', import.meta.url)));

test(`both player panels, stamina and low-time warning on the street`, async () => {
  assert.deepEqual(await captureHudFrames(), expected);
});
