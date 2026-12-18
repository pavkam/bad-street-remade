import assert from 'node:assert/strict';
import test from 'node:test';
import { hit } from '../dist/combat/index.js';
import { Impact } from '../dist/units/impact.js';
import { advanceAnimation } from '../dist/units/action-cycle.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { Enemy } from '../dist/units/enemies/enemy.js';
import { Interruption } from '../dist/units/state.js';
import { UnitBeat } from '../dist/units/unit-script.js';

// A unit knows the game only by the interfaces of src/units/index.ts, so it plays in a world a test
// makes: no game, no street, no playfield.

const REACH = 40;
const PUSH = hit(Impact.Knockdown, { height: 40, near: 0, far: REACH });

/** An enemy that waits for the player to come within reach, strikes him, shakes the picture and leaves. */
class Guard extends Enemy {
  *begin() {
    while (this.horizontalPlayerDistance() >= this.game.play.street.enemyReach) {
      yield UnitBeat.Pause;
    }

    this.strike(PUSH);
    this.game.response.requestShake();
    yield this.remove();
  }
}

/** What a unit's slot holds, as far as a guard and the cycle of an update read it. */
function slot(index, projectedX) {
  return {
    index,
    health: 1,
    actionMode: Interruption.ByAnything,
    actionLockTicks: 0,
    shownFrame: { framesLeft: 0, justStarted: false },
    timeout: { stepsLeft: undefined, passed: false },
    seen: { projectedX },
  };
}

test('a unit plays in a world a test makes, without a game or a street', () => {
  const happened = [];
  const player = slot(0, 100);
  const guard = new Guard(
    {
      slots: { player, free: (left) => happened.push(`place ${left.index} is free`) },
      play: { street: { enemyReach: REACH } },
      combat: {
        strike: (striker, { impact }) => happened.push(`${striker.state.index} strikes: ${impact}`),
      },
      response: { requestShake: () => happened.push('shake') },
      geometry: { updateFloorStanding: () => undefined },
    },
    slot(1, 100 + REACH),
  );
  const services = { leaveRoom: ({ index }) => happened.push(`${index} leaves its room`) };

  guard.initializeBehavior(SpawnBehavior.Default);
  advanceAnimation(guard, services);
  assert.deepEqual(happened, [], 'the player stands just out of reach');

  player.seen.projectedX += 1;
  advanceAnimation(guard, services);
  assert.deepEqual(happened, [
    '1 strikes: knockdown',
    'shake',
    '1 leaves its room',
    'place 1 is free',
  ]);
  assert.equal(guard.removed, true);
});
