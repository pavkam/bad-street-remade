// A life lost while the clear delay runs takes the player to the next street with the restart point
// they had reached. After street 5 that would be the third restart point of Bank Row (street 11),
// two thirds of the way down a street of double length: Bank Row ignores a carried restart point and
// is played from its opening with its whole clock. The Plaza (street 14) is the last of the route, so
// there the life is lost and the game is won all the same.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enterAuthoredStreet, runSession } from './adapters/street-game-fixture.mjs';
import { setScrollGate } from './adapters/engine-views.mjs';
import { stageOutcomeOf, startGame, startOnStreet } from './adapters/session-probe.mjs';
import { game as createGame } from '../dist/game/game.js';
import { SHIPPED_ROUTE, SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';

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

    if (name === 'game.won') {
      Object.assign(seen, { won: true, lives: session.active.lives });

      return true;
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

test('losing a life in the clear delay of street 5 at its last restart point enters street 11 at its opening', async () => {
  assert.deepEqual(await loseALifeInTheClearDelay(5, 2, 40), {
    wasClearing: true,
    street: 11,
    restartPoint: 0,
    clock: 300,
    firstColumn: 0,
  });
});

// Every hop of the route, left from the last restart point of the street before: the next street is
// entered, and where either street keeps its restart points to itself it is entered at its opening
// with its whole clock.
for (const [stop, index] of SHIPPED_ROUTE.slice(0, -1).entries()) {
  const next = SHIPPED_ROUTE[stop + 1];
  const last = SHIPPED_STREETS[index].checkpoints.length - 1;
  const own =
    SHIPPED_STREETS[index].keepsRestartPointsToItself ||
    SHIPPED_STREETS[next].keepsRestartPointsToItself;

  test(`a life lost as street ${index + 1} clears from its last restart point enters street ${next + 1}`, async () => {
    const seen = await loseALifeInTheClearDelay(index + 1, last, 40);

    assert.equal(seen.wasClearing, true);
    assert.equal(seen.street, next + 1);

    if (own) {
      assert.equal(seen.restartPoint, 0);
      assert.equal(seen.firstColumn, 0);
      assert.equal(seen.clock, SHIPPED_STREETS[next].timeLimitSeconds);
    } else {
      assert.ok(seen.clock > 0, 'the street takes the restart point or opens with its penalty');
    }
  });
}

test('losing a life in the clear delay of the last street still wins the game', async () => {
  assert.deepEqual(await loseALifeInTheClearDelay(14, 1, 40), {
    wasClearing: true,
    won: true,
    lives: 4,
  });
});

/** The player loses a life with their street in `completion`; the game's own step runs. */
async function loseALife(completion) {
  const game = createGame({ randomInteger: () => 0 });

  startGame(game, 1);
  const { session } = game;

  startOnStreet(session, 3);
  Object.assign(session.active, completion, { lives: 3 });
  // He has fallen: the player is not in the street.
  game.playfield.units.leave(game.playfield.units.player);
  const outcome = await stageOutcomeOf(game, {
    pollKey: () => undefined,
    redrawLives() {},
    markTimerTilesDirty() {},
    enterHighScore: async () => ({ returnToMenu: false }),
  });

  assert.equal(outcome, 'restart-stage');

  return session.active;
}

// A street is won from the moment its last opponent is gone.
test('a life lost in the clear delay still wins the street', async () => {
  const player = await loseALife({ stage: 'clearing', clearMillisecondsLeft: 667 });

  assert.equal(player.stage, 'cleared');
});

test('a life lost before the last opponent is gone leaves the street to be played again', async () => {
  const player = await loseALife({ stage: 'held' });

  assert.equal(player.stage, 'held');
});
