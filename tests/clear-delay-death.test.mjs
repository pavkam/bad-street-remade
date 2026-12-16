// A life lost while the clear delay runs takes the player to the next street with the restart point
// they had reached. After street 5 or 10 that is a third restart point on street 6, which has two:
// the original plays street 6 from its opening with 80 seconds on the clock
// (tools/reference/observations/unlisted-restart-point.mjs).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activeEncounter } from './adapters/engine-views.mjs';
import { enterAuthoredStreet, runSession } from './adapters/street-game-fixture.mjs';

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
