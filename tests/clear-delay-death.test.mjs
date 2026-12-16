// A life lost while the clear delay runs takes the player to the next street with the restart point
// they had reached. After street 5 or 10 that is a third restart point on street 6, which has two:
// the original plays street 6 from its opening with 80 seconds on the clock
// (tools/reference/observations/unlisted-restart-point.mjs).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activeEncounter } from './adapters/engine-views.mjs';
import { enterAuthoredStreet, runSession } from './adapters/street-game-fixture.mjs';
import { stageOutcomeOf } from './adapters/session-probe.mjs';
import { GameComponents } from '../dist/game/components.js';

// The player is downed first; the last opponent goes while they fall, so the clear delay is running
// when the life is lost. The game starts the delay, loses the life and enters the next street itself.
const DOWNED_AT_FRAME = 3;

async function loseALifeInTheClearDelay(street, checkpoint, wonAtFrame) {
  const seen = {};
  let setups = 0;
  let frames = 0;

  await runSession((name, game) => {
    const { session, entities, stage, renderer } = game.components;

    if (name === 'stage.setup') {
      setups++;
    }

    if (setups <= 1) {
      enterAuthoredStreet(name, game, { streetId: street, checkpoint });
    }

    if (name === 'stage.enter' && setups === 2) {
      Object.assign(seen, {
        street: session.active.streetId,
        restartPoint: session.active.checkpoint,
        clock: session.clock.secondsRemaining,
        firstColumn: renderer.street.firstColumn,
      });
      activeEncounter(stage).advanceCheckpoint();
      seen.earned = session.active.checkpoint;

      return true;
    }

    if (name === 'stage.frame.after' && setups === 1) {
      frames++;

      if (frames >= DOWNED_AT_FRAME) {
        entities.player.health = 0;
      }

      if (frames >= wonAtFrame) {
        stage.encounter.finished = true;
        stage.encounter.scrollGate = 'background-held';

        for (const enemy of [...entities.enemies()]) {
          enemy.role = undefined;
        }
      }

      if (session.active.completion.kind === 'clearing') {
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
      // The checkpoint the opening earns is the street's own second one.
      earned: 1,
    });
  });
}

/** Player one loses a life with their street in `completion`; the game's own step runs. */
async function playerOneLosesALife(completion) {
  const game = new GameComponents(() => 0);
  const { session } = game;

  session.playGame(2);
  session.startGame(session.mode);
  session.selectStartingStage(3);
  session.players.forEach((player) => {
    player.lives = 3;
  });
  session.active.completion = completion;
  game.entities.player.role = undefined;
  const lose = () =>
    stageOutcomeOf(game, {
      pollKey: () => undefined,
      redrawLives() {},
      markTimerTilesDirty() {},
      enterHighScore: async () => ({ returnToMenu: false }),
    });

  assert.equal(await lose(), 'restart-stage');
  assert.equal(session.activePlayerOrdinal, 2);

  return { session, lose, one: session.players[0], two: session.players[1] };
}

// A street is won from the moment its last opponent is gone, and it is the player who lost the life
// who leaves it: the hand-over does not move that to the other player.
test('a life lost in the clear delay wins the street for the player who lost it', async () => {
  const { one, two } = await playerOneLosesALife({ kind: 'clearing', remaining: 12 });

  assert.deepEqual(one.completion, { kind: 'cleared' });
  assert.deepEqual(two.completion, { kind: 'not-started' });
});

test('a life lost before the last opponent is gone leaves the street to be played again', async () => {
  const { one } = await playerOneLosesALife({ kind: 'held' });

  assert.deepEqual(one.completion, { kind: 'held' });
});

// The time bonus is for the turn in which the street was reached: after a hand-over it is gone.
test('a street won with the last breath pays no time bonus when the turn comes back', async () => {
  const { session, lose, one, two } = await playerOneLosesALife({
    kind: 'clearing',
    remaining: 12,
  });

  one.earnsTimeBonus = true;
  two.completion = { kind: 'held' };
  assert.equal(await lose(), 'restart-stage');
  assert.equal(session.active, one);
  assert.deepEqual(one.completion, { kind: 'cleared' });
  assert.equal(one.earnsTimeBonus, false);
});
