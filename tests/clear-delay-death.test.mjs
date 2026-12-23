// A life lost while the clear delay runs still wins the street: the next one is played from its opening
// with its whole clock, whatever restart point the player had reached. The Plaza (street 14) is the last
// of the route, so there the life is lost and the game is won all the same.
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

// Every hop of the route, left from the last restart point of the street before.
for (const [stop, index] of SHIPPED_ROUTE.slice(0, -1).entries()) {
  const next = SHIPPED_ROUTE[stop + 1];
  const last = SHIPPED_STREETS[index].checkpoints.length - 1;

  test(`a life lost as street ${index + 1} clears from its last restart point enters street ${next + 1} at its opening`, async () => {
    const seen = await loseALifeInTheClearDelay(index + 1, last, 40);

    assert.deepEqual(seen, {
      wasClearing: true,
      street: next + 1,
      restartPoint: 0,
      clock: SHIPPED_STREETS[next].timeLimitSeconds,
      firstColumn: 0,
    });
  });
}

test('losing a life in the clear delay of the last street still wins the game', async () => {
  assert.deepEqual(await loseALifeInTheClearDelay(14, 2, 40), {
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
