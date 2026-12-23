import assert from 'node:assert/strict';
import test from 'node:test';
import { Facing } from '../../dist/units/facing.js';
import { simulationSteps } from '../../dist/timing.js';
import { menuKeys } from '../adapters/buttons.mjs';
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

/** Someone at the keys looks again every so many turns, and lets a blow land before the next decision. */
const LOOK_TURNS = 4;
const BLOW_TURNS = 6;

/**
 * The same draws every run from each seed, spread over the whole range. These simple hands clear a
 * street on one life with about one seed in ten, so each street has one that lets them through.
 */
function draws(seed) {
  let state = seed;

  return (limit) => {
    state = (Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;

    return Math.floor((state / 2 ** 32) * limit);
  };
}

for (const { street, seed, taps } of [
  { street: 1, seed: 10, taps: true },
  { street: 2, seed: 6 },
  { street: 3, seed: 6, taps: true },
]) {
  test(`play street ${street} from the menu to the next street using only keys`, async () => {
    const keys = menuKeys(street);
    const checkpoints = new Set();
    let turns = 0;
    let down = new Set();
    let struckAt = -BLOW_TURNS;
    let scoreAtClear;

    await runSession(
      (name, game) => {
        const { session, playfield, keyboard } = game;
        const { active } = session;

        if (name === 'menu.ready') {
          const key = keys.shift();

          assert.ok(key, 'returned to the menu before clearing the street');
          keyboard.press(...key);
          keyboard.release(key[0]);
        }

        if (name === 'stage.enter') {
          assert.equal(active.lives, 5);

          if (!turns) {
            assert.equal(active.streetIndex, street - 1);

            return;
          }

          assert.equal(active.streetIndex, street);
          assert.equal(active.checkpoint, 0);
          assert.deepEqual([...checkpoints], [0, 1, 2]);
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

          if (taps) {
            if (down.delete('Enter')) {
              keyboard.release('Enter');
            }

            if (turns % LOOK_TURNS || turns - struckAt < BLOW_TURNS) {
              return;
            }
          }

          // On street two alternate the swing and knee, including in moving crowds.
          const half = simulationSteps(889);
          const swing = street === 2 ? turns % (2 * half) < half : undefined;

          // Keep a key down while it is wanted. Pressing it again would ask for a second attack.
          const wanted = new Set(controls(playfield, swing));

          for (const key of down) {
            if (!wanted.has(key)) {
              keyboard.release(key);
            }
          }

          for (const key of wanted) {
            keyboard.press(key);
          }

          if (wanted.has('Enter')) {
            struckAt = turns;
          }

          down = wanted;
        }
      },
      { randomInteger: draws(seed), presentationBudget: 6000 },
    );
  });
}
