import assert from 'node:assert/strict';
import { GameParameters } from '../dist/game/parameters.js';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { withoutGoneState, workspaceStateOf } from './adapters/workspace-state.mjs';

// The controller used to return every owner of session state to its starting values once, on the
// state it had just built (resetSessionWorkspace). The record was made on c276d00a, before those
// resets were deleted: the built game (after the title backdrop is prepared, as the controller does
// first), the same after the resets, and that after the scene setup that follows them. The resets
// changed exactly two values, and the scene setup writes both again before anything reads them
// (docs/evidence/removed-actor-routines.md): so the built game holds the state the resets left.
const recorded = JSON.parse(
  readFileSync(new URL('./fixtures/fresh-workspace.json', import.meta.url), 'utf8'),
);
const built = withoutGoneState(recorded.built);
const afterReset = withoutGoneState(recorded.afterReset);
const afterResetThenInit = withoutGoneState(recorded.afterResetThenInit);
const DEAD_VALUES = ['camera.phaseUnits', 'renderer.backgroundColor'];

function builtGame() {
  const game = new GameComponents({ randomInteger: () => 0 });

  game.beginScreen(GameParameters.colours.ground);

  return game;
}

test('a newly built game holds the state the owners resets left, but for two values the scene setup rewrites', () => {
  const state = workspaceStateOf(builtGame());

  assert.deepEqual(state, built);

  for (const key of Object.keys(built)) {
    if (!DEAD_VALUES.includes(key)) {
      assert.deepEqual(state[key], afterReset[key], key);
    }
  }

  // The two values the reset changed: the backdrop's own (7 and 6) against the reset's zeros.
  assert.deepEqual(
    DEAD_VALUES.map((key) => [built[key], afterReset[key]]),
    [
      [7, 0],
      [6, 0],
    ],
  );
});

test('the scene setup after the session screen leaves the same state with or without the resets', () => {
  const game = builtGame();

  game.renderer.resetSceneRendererState();
  game.beginScreen(GameParameters.colours.ground);
  game.renderer.hudShown.reset();

  assert.deepEqual(workspaceStateOf(game), afterResetThenInit);
});
