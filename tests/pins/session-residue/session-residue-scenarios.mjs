// Serves session-residue.json: what a stage number does to the street a player enters next, what the title
// menu starts for each run of keys, and what the demo player holds for each random draw.
import { createHash } from 'node:crypto';
import { game as createGame } from '../../../dist/game/game.js';
import { maskOf } from '../../adapters/buttons.mjs';
import { menuChoices } from '../../adapters/recording-surface.mjs';
import { runSession } from '../../adapters/street-game-fixture.mjs';

const sha = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export async function sessionResidueScenarios() {
  return {
    stageNumbers: stageNumbers(),
    menuSelections: await menuSelections(),
    demoGestures: demoGestures(),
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
        active.earnsTimeBonus,
        game.lobby.furthestStreetIndex + 1,
      ]);
    }
  }

  return { rows: rows.length, digest: sha(rows) };
}

/** The menu's keys: 1 changes the street, 2 the players, 3 starts. */
const MENU_SCRIPTS = [
  ['3'],
  ['1', '3'],
  ['1', '1', '3'],
  ['1', '1', '1', '3'],
  ['1', '1', '1', '1', '1', '3'],
  ['1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '3'],
  ['1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '1', '3'],
  ['2', '3'],
  ['2', '2', '3'],
  ['1', '2', '3'],
];

async function menuSelections() {
  const rows = [];

  for (const script of MENU_SCRIPTS) {
    let step = 0;
    let record;
    let choices;

    await runSession((name, game) => {
      const { session } = game;

      if (name === 'menu.ready') {
        choices = menuChoices(game);
        const key = script[step++];

        game.keyboard.press(`Digit${key}`, key);
        game.keyboard.release(`Digit${key}`);
      }

      if (name === 'stage.enter') {
        record = {
          streetId: session.active.streetIndex + 1,
          stageNumber: session.active.stageNumber,
          alternate:
            session.alternate === undefined
              ? null
              : {
                  streetId: session.alternate.streetIndex + 1,
                  stageNumber: session.alternate.stageNumber,
                },
          twoPlayers: session.isTwoPlayerGame,
          menu: choices,
        };

        return true;
      }

      return false;
    });
    rows.push([script.join(''), record]);
  }

  return rows;
}

function demoGestures() {
  const rows = [];

  for (const draw of [0, 3, 7, 15]) {
    const game = createGame({ randomInteger: () => draw });
    const held = [];

    for (let poll = 0; poll < 40; poll++) {
      held.push(maskOf(game.session.readButtons()));
    }

    rows.push([draw, held]);
  }

  return rows;
}
