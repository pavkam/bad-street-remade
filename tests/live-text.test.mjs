import assert from 'node:assert/strict';
import test from 'node:test';
import { screenText } from '../dist/game/ui/screen-text.js';
import { GameComponents } from '../dist/game/components.js';

// The live parts of the screen text read domain values (a stage number, a player count, initials).
// These cases pin the tiles they produce against the stored-character arithmetic of the original
// (tile = stored character - 47; digits start at ASCII 48).
function liveTiles(layout, state) {
  return layout.flatMap((line) =>
    line.glyphs.filter((glyph) => typeof glyph === 'function').map((glyph) => glyph(state)),
  );
}

test('menu text shows the street, the player count and the plural S', () => {
  for (const stage of [0, 1, 7]) {
    for (const players of [0, 1, 2]) {
      const state = new GameComponents();

      state.session.menuStreet = stage;
      state.session.menuPlayers = players;
      assert.deepEqual(liveTiles(screenText.menu, state), [
        49 + stage - 47,
        48 + players - 47,
        (players === 1 ? 47 : 83) - 47,
      ]);
    }
  }
});

test('stage start label blanks a zero tens digit', () => {
  for (const stage of [0, 5, 10, 42, 99]) {
    const state = new GameComponents();

    state.labels.labelledStageNumber = stage;
    assert.deepEqual(liveTiles(screenText.stageStart, state), [
      stage < 10 ? 0 : 48 + Math.floor(stage / 10) - 47,
      48 + (stage % 10) - 47,
    ]);
  }
});

test('turn label and leader initials follow their domain values', () => {
  const state = new GameComponents();

  state.labels.turnPlayer = 2;
  assert.deepEqual(liveTiles(screenText.playerTurn, state), [50 - 47]);
  state.labels.leaderName = 'A Z';
  assert.deepEqual(liveTiles(screenText.leader, state), [18, 0, 43]);
});
