import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureHudFixtures } from './pins/hud-panel/hud-panel-capture.mjs';

// The baseline (tools/baseline/write-baseline.mjs) of what the status panel shows (its values, held by the
// Hud's parts, and its rows of the picture) after every call of the HUD, and what it and the screen's text
// show at a stage's start, for the opponent's panel and on the score screens.
const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));
const actual = await captureHudFixtures();

const TITLES = {
  'hud-panel-values': 'the panel shows its baseline values after every call of the HUD, in order',
  'hud-panel-pictures': 'the status panel keeps its baseline picture after every call of the HUD',
  'hud-panel-labels':
    'the stage start keeps its baseline panel and text for every player, mode and number',
  'hud-panel-opponent':
    'the opponent panel keeps its baseline for every set of live units, followed unit and countdown',
  'hud-panel-scores':
    "the score screens keep their baseline: the high-score entry, the leader's line and a new game's start",
};

for (const [name, title] of Object.entries(TITLES)) {
  test(title, () => {
    assert.deepEqual(actual[name], fixture(name));
  });
}

test('every fixture of the panel is in the baseline', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(TITLES));
});
