import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { presentFrameScenarios } from './pins/present-frames/present-frames-scenarios.mjs';

// Every picture handed to the presenter, as displayed RGBA, for the title, menu, streets, shake,
// stage complete, high-score entry and attract demo in both profiles. Captured from the code
// before the raster was converted to an indexed picture, so it names what the player saw and
// nothing about how frames are stored.
const before = JSON.parse(
  readFileSync(new URL('./fixtures/present-frames.json', import.meta.url), 'utf8'),
);
const actual = await presentFrameScenarios();

for (const name of Object.keys(before)) {
  test(`presented frames: ${name} show the same pictures in the same order`, () => {
    assert.equal(actual[name].presents, before[name].presents);
    assert.deepEqual(actual[name].hashes, before[name].hashes);
  });
}

test('presented frames: every scenario is pinned', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(before));
});
