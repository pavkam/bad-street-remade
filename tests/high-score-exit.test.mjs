import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_ARTWORK } from './adapters/stand-in-artwork.mjs';

/** Ends the name of a ranked score with one key, held; how many frames the table then stays up. */
async function tableFramesAfter(code, key) {
  let polls = 0;
  let tableFrames = 0;
  const { environment, keyboard } = testHost({
    onBoundary(name, game) {
      if (name === 'high-score.key' && ++polls === 1) {
        keyboard.press(code, key);
      }

      if (name === 'frame.after' && polls > 0 && game.highScoreScreen.nameEntry === undefined) {
        tableFrames++;
      }
    },
  });
  const game = new Game({ artwork: STAND_IN_ARTWORK }, environment);

  game.startSession(game.newGame(1));
  assert.equal(await game.highScoreScreen.run(500_000), 'continue');
  assert.ok(polls > 0, 'a name was asked for');

  return tableFrames;
}

// Both keys are the attack button, but Enter also ends the name as a typed key: the game then first looks at
// the button with the table up. The number pad's 5 ends the name as fire, which leaves the table at once.
test('fire that ends the name leaves the table too, and Enter shows it for a frame', async () => {
  assert.equal(await tableFramesAfter('Numpad5', 'Clear'), 0);
  assert.equal(await tableFramesAfter('Enter', 'Enter'), 1);
});
