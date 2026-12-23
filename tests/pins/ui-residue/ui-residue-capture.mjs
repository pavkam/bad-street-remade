// Serves ui-residue.json: the streets a player walks through from the first, and the high-score entry.
import { createHash } from 'node:crypto';
import { rowsWithSpare } from '../../adapters/spare-row.mjs';
import { useMode } from '../../adapters/session-probe.mjs';
import { game as createGame } from '../../../dist/game/game.js';
import { runHighScoreScreen } from '../../adapters/high-score-screen.mjs';

const sha = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** Fourteen streets entered one after another from the first: what the player and the menu hold. */
function streets() {
  const game = createGame({ randomInteger: () => 0 });
  const chain = [];

  game.session.active.streetIndex = 0;
  game.session.active.stageNumber = 1;

  for (let hop = 0; hop < 14; hop++) {
    game.stagePlay.enterNextStreet();
    chain.push([
      game.session.active.streetIndex + 1,
      game.lobby.furthestStage + 1,
      game.session.active.stageNumber,
    ]);
  }

  return chain;
}

async function highScores() {
  const outcomes = [];
  const scripts = {
    typed: ['A', 'B', 'C'],
    short: ['A', '\b', 'B', undefined, undefined],
    empty: [],
    over: ['A', 'B', 'C', 'D', 'E'],
  };

  for (const points of [1, 100, 5000, 99999]) {
    for (const [name, keys] of Object.entries(scripts)) {
      const game = createGame({ randomInteger: () => 0 });
      const queue = [...keys];
      const services = {
        async waitFrame() {},
        async wait() {
          return 'continue';
        },
        pollKey: () => undefined,
        readNameKey: () => queue.shift(),
        readFire: () => false,
        async waitMilliseconds() {},
      };

      useMode(game, 1);
      game.session.active.score = points;
      const { outcome, entry, table } = await runHighScoreScreen(game, services, points);

      outcomes.push([
        points,
        name,
        outcome,
        rowsWithSpare(table).map(({ score, name: letters }) => [score, letters]),
        entry === undefined
          ? null
          : { rank: entry.rank, letters: entry.letters, idleMilliseconds: entry.idleMilliseconds },
      ]);
    }
  }

  return sha(outcomes);
}

export async function captureUiResidue() {
  return {
    streets: streets(),
    highScores: await highScores(),
  };
}
