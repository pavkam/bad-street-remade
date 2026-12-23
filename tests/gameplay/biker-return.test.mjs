import assert from 'node:assert/strict';
import test from 'node:test';
import { simulationSteps } from '../../dist/timing.js';
import { Facing } from '../../dist/units/facing.js';
import { liveFight } from '../adapters/live-fight.mjs';

const VIEW_WIDTH = 320;
const MOTORCYCLE_WIDTH = 96;
/** How far he rides in one turn. */
const TRAVEL = 27;

const isOutOfTheView = (left) => left >= VIEW_WIDTH || left + MOTORCYCLE_WIDTH <= 0;

test('the biker is clear of the picture before he stops to wait, whichever way he rides', async () => {
  for (const playerX of [80, 120, 160, 200, 240]) {
    const { player, others, turn } = await liveFight({
      streetIndex: 9,
      playerX,
      facing: Facing.Right,
      cast: [{ preset: 'biker', x: 400, facing: Facing.Right }],
    });
    const [biker] = others;
    const waits = new Set();
    let hits = 0;
    let shown;

    for (let count = 0; waits.size < 2; count++) {
      const struck = (await turn()).some(({ landed }) => landed);
      const sprite = biker.sprite();

      player.state.health = 10;
      hits += struck ? 1 : 0;

      if (hits > 0 && shown && !sprite) {
        const { facing, left } = shown;
        const next = left + (facing === Facing.Right ? TRAVEL : -TRAVEL);

        assert.ok(
          [left, next].some(isOutOfTheView),
          `he vanishes at ${left} with the player at ${playerX}`,
        );
        waits.add(facing);
      }

      shown = sprite && { facing: biker.state.facing, left: sprite.left };
      assert.ok(count < 200, 'he rides out both ways');
    }
  }
});

test('after he has run the player down, the biker gives him time to stand before he is back', async () => {
  for (const playerX of [80, 120, 160, 200, 240]) {
    const fight = await liveFight({
      streetIndex: 9,
      playerX,
      facing: Facing.Right,
      cast: [{ preset: 'biker', x: 400, facing: Facing.Right }],
    });
    const { player } = fight;
    let hits = 0;
    let standing = 0;

    for (let turn = 0; hits < 2; turn++) {
      const struck = (await fight.turn()).some(({ landed }) => landed);

      player.state.health = 10;
      hits += struck ? 1 : 0;

      if (hits === 1 && !struck && player.sprite()?.image === 'player/fighting-stance') {
        standing++;
      }

      assert.ok(turn < 150, 'he comes back');
    }

    assert.ok(standing >= simulationSteps(300), `${standing} turns on his feet at ${playerX}`);
  }
});

test('called off, the biker rides out of the picture from wherever he is and does not come back', async () => {
  for (const playerX of [80, 160, 240]) {
    const facings = new Set();

    for (let calledOffAt = 1; calledOffAt <= 120; calledOffAt++) {
      const { player, others, turn } = await liveFight({
        streetIndex: 9,
        playerX,
        facing: Facing.Right,
        cast: [{ preset: 'biker', x: 400, facing: Facing.Right }],
      });
      const [biker] = others;
      const where = `called off on turn ${calledOffAt} with the player at ${playerX}`;
      let shown;
      let hits = 0;

      for (let count = 1; !biker.removed; count++) {
        if (count === calledOffAt) {
          biker.state.timeout.passed = true;
        }

        const struck = (await turn()).some(({ landed }) => landed);

        player.state.health = 10;
        hits += struck && count >= calledOffAt ? 1 : 0;

        const sprite = biker.removed ? undefined : biker.sprite();

        if (sprite) {
          shown = { facing: biker.state.facing, left: sprite.left, turn: count };
        }

        assert.ok(count < calledOffAt + 25, `he is gone soon, ${where}`);
      }

      assert.ok(hits <= 1, `he runs the player over once at most, ${where}`);

      if (shown && shown.turn >= calledOffAt) {
        const { facing, left } = shown;
        const next = left + (facing === Facing.Right ? TRAVEL : -TRAVEL);

        assert.ok([left, next].some(isOutOfTheView), `he vanishes at ${left}, ${where}`);
        facings.add(facing);
      }
    }

    assert.equal(facings.size, 2, 'he was called off riding either way');
  }
});
