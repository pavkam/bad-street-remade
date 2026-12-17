import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  captureHighScoreScreen,
  captureHudPanel,
  captureNewGame,
  captureOpponentPanel,
  captureScoreLeader,
  captureStageLabels,
} from './pins/hud-panel/hud-panel-capture.mjs';

// What the status panel shows (its values, held by the Hud's parts, and its rows of the picture) after every call of
// the HUD, and what it and the screen's text show at a stage's start and for the opponent's panel.
// Recorded from fa1549de (the score screens from f3ccb1e2), where the pins of the tile planes (hud-trace, hud-pictures and the stage
// labels and opponent panel of session-residue) still held: the panel's pictures are the same digests,
// and the values tell apart every state those pins told apart.
const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));
const { values, pictures } = captureHudPanel();

test('the panel shows the same values after every call of the HUD, in order', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(values)), fixture('hud-panel-values'));
});

test('the status panel looks the same after every call of the HUD', () => {
  assert.deepEqual(pictures, fixture('hud-panel-pictures'));
});

test('the stage start shows the same stage number panel and text for every player, mode and number', () => {
  assert.deepEqual(captureStageLabels(), fixture('hud-panel-labels'));
});

test('the opponent panel shows the same for every set of live actors, followed actor and countdown', () => {
  assert.deepEqual(captureOpponentPanel(), fixture('hud-panel-opponent'));
});

test("the score screens show the same: the high-score entry, the leader's line and a new game's start", async () => {
  assert.deepEqual(
    {
      highScoreScreen: await captureHighScoreScreen(),
      scoreLeader: captureScoreLeader(),
      newGame: captureNewGame(),
    },
    fixture('hud-panel-scores'),
  );
});
