import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnBehavior } from '../../dist/units/action.js';
import { Facing } from '../../dist/units/facing.js';
import {
  beyondEntryLimit,
  ENTER_FROM_LEFT_X,
  ENTER_FROM_RIGHT_X,
  WorldView,
} from '../../dist/geometry.js';
import { drawnRows, liveFight } from '../adapters/live-fight.mjs';

const SEEDS = 40;

const WORLD_WIDTH = 512;

/** Whether any of his picture is on the screen. */
function inView(unit) {
  return [...drawnRows(unit).values()].some((edges) =>
    edges.some((x) => {
      const across = (((x - WorldView.left) % WORLD_WIDTH) + WORLD_WIDTH) % WORLD_WIDTH;

      return across < WorldView.width;
    }),
  );
}

/** A repeatable random source. */
function seeded(seed) {
  let state = seed;

  return (limit) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return Math.floor((state / 4294967296) * limit);
  };
}

for (const [side, x, facing] of [
  ['left', ENTER_FROM_LEFT_X, Facing.Right],
  ['right', ENTER_FROM_RIGHT_X, Facing.Left],
]) {
  test(`a thug who patrols from the ${side} walks into view and never cuts out of sight`, async () => {
    const waits = [];

    for (let seed = 1; seed <= SEEDS; seed++) {
      const fight = await liveFight({
        playerX: 160,
        facing: Facing.Right,
        cast: [{ preset: `thug-from-${side}`, x, facing, behavior: SpawnBehavior.Patrol }],
        randomInteger: seeded(seed),
      });
      const [thug] = fight.others;
      let entered;

      for (let turn = 0; turn < 200 && !thug.removed; turn++) {
        // Nothing may end his patrol early.
        fight.player.state.health = 10;

        const hidden = !inView(thug);

        entered ??= beyondEntryLimit(thug.state.x) ? undefined : turn;

        for (const { unit } of await fight.turn()) {
          assert.ok(unit !== thug || !hidden, `seed ${seed} cuts at ${thug.state.x}`);
        }
      }

      waits.push(entered ?? Infinity);
    }

    // The walk from the entrance, and the pause of a step at each end.
    assert.ok(Math.max(...waits) <= 50, `the longest wait is ${Math.max(...waits)} turns`);
  });
}
