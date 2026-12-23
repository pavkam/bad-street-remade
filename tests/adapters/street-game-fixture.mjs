import { watchCards } from './recording-surface.mjs';
import { font } from './node-font.mjs';
import assert from 'node:assert/strict';
import { game as createGame } from '../../dist/game/game.js';
import { StopRun } from '../../dist/testing/stop-run.js';
import { testHost } from '../../dist/testing/test-host.js';
import { loadRuntimeArtwork } from './artwork.mjs';

const artwork = loadRuntimeArtwork();

// Exercise the full controller with a bounded clock and short, explicit scenario setup.
export async function runSession(onBoundary, options = {}) {
  const host = testHost({ ...options, onBoundary });
  const game = watchCards(createGame({ artwork, font, ...host }));

  try {
    await game.run();
  } catch (error) {
    if (!(error instanceof StopRun)) {
      throw error;
    }

    return;
  }

  assert.fail('session ended before its expected boundary');
}

/** Start a game at a street, the last of its list unless told otherwise, and at a checkpoint. */
export function enterAuthoredStreet(
  name,
  game,
  { streetIndex = game.streets.length - 1, checkpoint = 0 } = {},
) {
  if (name === 'menu.ready') {
    game.keyboard.press('Digit3', '3');
  }

  if (name === 'stage.setup') {
    Object.assign(game.session.active, {
      streetIndex,
      checkpoint,
      stage: 'held',
      stageNumber: 10,
    });
  }
}
