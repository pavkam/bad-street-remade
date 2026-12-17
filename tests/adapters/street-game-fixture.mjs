// Shared lifecycle harness (street-camera, session-lifecycle, levels-game, synthetic-level): the full game on a bounded clock, zero random draws and silent audio.
import assert from 'node:assert/strict';
import { Game } from '../../dist/game/game.js';
import { StopRun } from '../../dist/testing/stop-run.js';
import { testHost } from '../../dist/testing/test-host.js';
import { loadRuntimeArtwork } from './artwork.mjs';
import { withRecordedMenu } from './recorded/recorded-menu.mjs';

const artwork = loadRuntimeArtwork();

// Exercise the full controller with a bounded clock and short, explicit scenario setup.
// `recordedMenu` plays it on the menu of the recordings (START on 4).
export async function runSession(onBoundary, { recordedMenu = false, ...environment } = {}) {
  const host = testHost({ ...environment, randomInteger: () => 0, onBoundary });
  const game = new Game({ artwork }, host.environment);

  if (recordedMenu) {
    withRecordedMenu(game);
  }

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

/**
 * What the games of authored streets (street 11) do at the first two boundaries: the menu takes '3'
 * (start), and the stage that follows is set up on the street, at its restart point, with the
 * street's start-of-play completion and a displayed stage number of 10.
 */
export function enterAuthoredStreet(name, game, { streetId = 11, checkpoint = 0 } = {}) {
  if (name === 'menu.ready') {
    game.keyboard.press('Digit3', '3');
  }

  if (name === 'stage.setup') {
    Object.assign(game.session.active, {
      streetId,
      checkpoint,
      stage: 'held',
      stageNumber: 10,
    });
  }
}
