import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { showStageCard } from '../dist/game/stage-play.js';
import { screenLines, watchCards } from './adapters/recording-surface.mjs';

for (const turn of ['first', 'second']) {
  test(`the stage sign and ${turn} player's panel agree for every displayed stage`, () => {
    const game = watchCards(createGame());
    const stages = [];

    game.startSession(game.newGame(2));
    game.session.turn = turn;
    game.hud.showPlayer = (side, { stage }) => stages.push([side, stage]);

    for (let number = 0; number < 100; number++) {
      game.session.active.stageNumber = number;
      assert.equal(showStageCard(game), true);
      assert.deepEqual(stages.shift(), [turn, number]);
      assert.deepEqual(
        screenLines(game).map(({ text }) => text),
        [`STAGE ${String(number).padStart(2)}`],
      );
    }
  });
}

test('the demo has no opening stage sign', () => {
  const game = watchCards(createGame());

  game.startSession(game.newDemo());
  assert.equal(showStageCard(game), false);
  assert.deepEqual(screenLines(game), []);
});
