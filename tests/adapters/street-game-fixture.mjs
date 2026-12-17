// Shared lifecycle harness (street-camera, session-lifecycle, levels-game, synthetic-level): the full game on a bounded clock, zero random draws and silent audio.
import assert from 'node:assert/strict';
import { BadstrGame } from '../../dist/game.js';
import { StopRun, testHost } from '../../dist/testing.js';
import { loadRuntimeArtwork } from './artwork.mjs';
import { withRecordedMenu } from './recorded/recorded-menu.mjs';
import { STAGE_HELD } from '../../dist/players.js';

const artwork = loadRuntimeArtwork();

// Exercise the full controller with a bounded clock and short, explicit scenario setup.
// `recordedMenu` plays it on the menu of the recordings (START on 4).
export async function runSession(onBoundary, { recordedMenu = false, ...environment } = {}) {
  const host = testHost({ ...environment, randomInteger: () => 0, onBoundary });
  const game = new BadstrGame(artwork, host.environment);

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
    Object.assign(game.components.session.active, {
      streetId,
      checkpoint,
      completion: STAGE_HELD,
      stageNumber: 10,
    });
  }
}
