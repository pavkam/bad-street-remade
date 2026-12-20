import assert from 'node:assert/strict';
import test from 'node:test';
import { Facing } from '../../dist/units/facing.js';
import { simulationSteps } from '../../dist/timing.js';
import { runSession } from '../adapters/street-game-fixture.mjs';

// Play the three streets offered on a fresh menu using only keyboard input.
// Jump past moving crowds. When the street stops, turn toward the closest
// fighter and close to striking distance. Use a low grab on dogs and bombs.
function controls(field, alternate) {
  const { player } = field.units;
  const threats = [];

  for (const { state } of field.units.enemies()) {
    if (
      [
        'thug',
        'granny',
        'gorilla',
        'bruiser',
        'dribbler',
        'black-belt',
        'bulldog',
        'bomb',
      ].includes(state.role)
    ) {
      const dx = state.x - player.x;

      if (!field.scrolling || dx >= -4) {
        threats.push({ role: state.role, dx, distance: Math.abs(dx) });
      }
    }
  }

  const [target] = threats.sort((a, b) => a.distance - b.distance);

  if (!target || (field.scrolling && target.distance > 55)) {
    return ['ArrowRight'];
  }

  if (field.scrolling && alternate === undefined) {
    return ['ArrowRight', 'ArrowUp'];
  }

  const left = target.dx < 0;
  const direction = left ? 'ArrowLeft' : 'ArrowRight';

  if (target.distance > 54 || ((player.facing === Facing.Left) !== left && target.distance >= 8)) {
    return [direction];
  }

  if (target.role === 'bulldog' || target.role === 'bomb') {
    return ['ArrowDown', 'Enter'];
  }

  return [alternate ? 'ArrowUp' : direction, 'Enter'];
}

for (const street of [1, 2, 3]) {
  test(`play street ${street} from the menu to the next street using only keys`, async () => {
    const keys = [...Array(street - 1).fill('1'), '3'];
    const checkpoints = new Set();
    let turns = 0;
    let scoreAtClear;
    const randomInteger = street === 2 ? (limit) => limit - 1 : () => 0;

    await runSession(
      (name, game) => {
        const { session, playfield, keyboard } = game;
        const { active } = session;

        if (name === 'menu.ready') {
          const key = keys.shift();

          assert.ok(key, 'returned to the menu before clearing the street');
          keyboard.press(`Digit${key}`, key);
          keyboard.release(`Digit${key}`);
        }

        if (name === 'stage.enter') {
          assert.equal(active.lives, 5);

          if (!turns) {
            assert.equal(active.streetIndex, street - 1);

            return;
          }

          assert.equal(active.streetIndex, street);
          assert.equal(active.checkpoint, 0);
          assert.deepEqual([...checkpoints], street < 3 ? [0, 1] : [0, 1, 2]);
          assert.ok(scoreAtClear > 0, 'earned points in combat');
          assert.ok(active.score > scoreAtClear, 'received the time bonus');

          return true;
        }

        if (name === 'stage.frame.after') {
          checkpoints.add(active.checkpoint);
          turns++;

          if (active.stage === 'clearing') {
            scoreAtClear = active.score;
          }

          // On street two alternate the swing and knee, including in moving crowds.
          const half = simulationSteps(889);
          const swing = street === 2 ? turns % (2 * half) < half : undefined;

          keyboard.releaseAll();

          for (const key of controls(playfield, swing)) {
            keyboard.press(key);
          }
        }
      },
      { randomInteger, presentationBudget: 3000 },
    );
  });
}
