import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { presentFrameScenarios } from '../pins/present-frames/present-frames-scenarios.mjs';

// The baseline (tools/baseline/write-baseline.mjs) of every picture the game presents for the title, menu,
// streets, shake, stage complete, high-score entry and demo, drawn from stand-in artwork
// (tests/adapters/stand-in-artwork.mjs): where everything is drawn, in which order and what of it shows,
// whatever the shipped pictures look like.
const before = JSON.parse(
  readFileSync(new URL('../fixtures/present-frames.json', import.meta.url), 'utf8'),
);
const actual = await presentFrameScenarios();

for (const name of Object.keys(before)) {
  test(`presented frames: ${name} keep their baseline pictures in order`, () => {
    assert.equal(actual[name].presents, before[name].presents);
    assert.deepEqual(actual[name].hashes, before[name].hashes);
  });
}

test('presented frames: every scenario is in the baseline', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(before));
});
