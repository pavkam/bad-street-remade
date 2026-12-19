// A life lost while the clear delay runs takes the player to the next street with the restart point
// they had reached. After street 5 or 10 that is a third restart point on street 6, which has two:
// the game plays street 6 from its opening with 80 seconds on the clock.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enterAuthoredStreet, runSession } from './adapters/street-game-fixture.mjs';
import { setScrollGate } from './adapters/engine-views.mjs';
import { stageOutcomeOf, startGame, startOnStreet } from './adapters/session-probe.mjs';
import { game as createGame } from '../dist/game/game.js';

// The player is downed first; the last opponent goes while they fall, so the clear delay is running
// when the life is lost. The game starts the delay, loses the life and enters the next street itself.
const DOWNED_AT_FRAME = 3;

async function loseALifeInTheClearDelay(street, checkpoint, wonAtFrame) {
  const seen = {};
  let setups = 0;
  let frames = 0;

  await runSession((name, game) => {
    const { session, playfield } = game;
    const { units } = playfield;

    if (name === 'stage.setup') {
      setups++;
    }

    if (setups <= 1) {
      enterAuthoredStreet(name, game, { streetIndex: street - 1, checkpoint });
    }

    if (name === 'stage.enter' && setups === 2) {
      Object.assign(seen, {
        street: session.active.streetIndex + 1,
        restartPoint: session.active.checkpoint,
        clock: session.secondsRemaining,
        firstColumn: playfield.entry.firstColumn,
      });

      return true;
    }

    if (name === 'stage.frame.after' && setups === 1) {
      frames++;

      if (frames >= DOWNED_AT_FRAME) {
        units.player.health = 0;
      }

      if (frames >= wonAtFrame) {
        playfield.encounter.state.finished = true;
        setScrollGate(playfield.encounter.state, 'background-held');

        for (const { state } of [...units.enemies()]) {
          units.leave(state);
        }
      }

      if (session.active.stage === 'clearing') {
        seen.wasClearing = true;
      }
    }

    return false;
  });

  return seen;
}

for (const street of [5, 10]) {
  test(`losing a life in the clear delay of street ${street} at its last restart point enters street 6`, async () => {
    assert.deepEqual(await loseALifeInTheClearDelay(street, 2, 40), {
      wasClearing: true,
      street: 6,
      restartPoint: 2,
      clock: 80,
      firstColumn: 0,
    });
  });
}

/** Player one loses a life with their street in `completion`; the game's own step runs. */
async function playerOneLosesALife(completion) {
  const game = createGame({ randomInteger: () => 0 });

  startGame(game, 2);
  const { session } = game;

  startOnStreet(session, 3);
  session.players.forEach((player) => {
    player.lives = 3;
  });
  Object.assign(session.active, completion);
  // He has fallen: the player is not in the street.
  game.playfield.units.leave(game.playfield.units.player);
  const lose = () =>
    stageOutcomeOf(game, {
      pollKey: () => undefined,
      redrawLives() {},
      markTimerTilesDirty() {},
      enterHighScore: async () => ({ returnToMenu: false }),
    });

  assert.equal(await lose(), 'restart-stage');
  assert.equal(session.turn, 'second');

  return { session, lose, one: session.players[0], two: session.players[1] };
}

// A street is won from the moment its last opponent is gone, and it is the player who lost the life
// who leaves it: the hand-over does not move that to the other player.
test('a life lost in the clear delay wins the street for the player who lost it', async () => {
  const { one, two } = await playerOneLosesALife({ stage: 'clearing', clearMillisecondsLeft: 667 });

  assert.equal(one.stage, 'cleared');
  assert.equal(two.stage, 'not-started');
});

test('a life lost before the last opponent is gone leaves the street to be played again', async () => {
  const { one } = await playerOneLosesALife({ stage: 'held' });

  assert.equal(one.stage, 'held');
});

// The time bonus is for the turn in which the street was reached: after a hand-over it is gone.
test('a street won with the last breath pays no time bonus when the turn comes back', async () => {
  const { session, lose, one, two } = await playerOneLosesALife({
    stage: 'clearing',
    clearMillisecondsLeft: 667,
  });

  one.earnsTimeBonus = true;
  two.stage = 'held';
  assert.equal(await lose(), 'restart-stage');
  assert.equal(session.active, one);
  assert.equal(one.stage, 'cleared');
  assert.equal(one.earnsTimeBonus, false);
});
