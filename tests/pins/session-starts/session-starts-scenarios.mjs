// Serves session-starts.json: what a stage number does to the street a player enters next and what the
// title menu starts for each run of keys.
import { createHash } from 'node:crypto';
import { game as createGame } from '../../../dist/game/game.js';
import { menuKeys } from '../../adapters/buttons.mjs';
import { menuChoices } from '../../adapters/recording-surface.mjs';
import { runSession } from '../../adapters/street-game-fixture.mjs';

const sha = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export async function sessionStartScenarios() {
  return {
    stageNumbers: stageNumbers(),
    menuSelections: await menuSelections(),
  };
}

/** Every stage number from 0 to 99 on four streets: the street entered next and what the player holds. */
function stageNumbers() {
  const rows = [];

  for (let number = 0; number < 100; number++) {
    for (const streetId of [1, 3, 7, 10]) {
      const game = createGame();
      const { active } = game.session;

      active.streetIndex = streetId - 1;
      active.stageNumber = number;
      game.stagePlay.enterNextStreet();

      rows.push([
        number,
        streetId,
        active.streetIndex + 1,
        active.stageNumber,
        game.lobby.furthestStage + 1,
      ]);
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

/** How many times the menu's stage is moved on before the game starts. */
const STAGE_MOVES = [0, 1, 2, 3, 5, 10, 12];

async function menuSelections() {
  const rows = [];

  for (const moves of STAGE_MOVES) {
    const keys = menuKeys(moves + 1);
    let record;
    let choices;

    await runSession((name, game) => {
      const { session } = game;

      if (name === 'menu.ready') {
        choices = menuChoices(game);
        const key = keys.shift();

        game.keyboard.press(...key);
        game.keyboard.release(key[0]);
      }

      if (name === 'stage.enter') {
        record = {
          streetId: session.active.streetIndex + 1,
          stageNumber: session.active.stageNumber,
          menu: choices,
        };

        return true;
      }

      return false;
    });
    rows.push([moves, record]);
  }

  return rows;
}
