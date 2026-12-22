import assert from 'node:assert/strict';
import test from 'node:test';
import { Facing, headingOf } from '../../dist/units/facing.js';
import { liveFight } from '../adapters/live-fight.mjs';

for (const [side, behindX, facing] of [
  ['left', 60, Facing.Left],
  ['right', 260, Facing.Right],
]) {
  test(`a gorilla that jumps again throws at a player who has moved to his ${side}`, async () => {
    const fight = await liveFight({
      streetIndex: 6,
      playerX: 320 - behindX,
      facing,
      cast: [
        {
          preset: 'gorilla',
          x: 160,
          facing: facing === Facing.Left ? Facing.Right : Facing.Left,
          // The highest roll of every draw makes him jump again on the spot.
          move: (gorilla) => gorilla.boundaryApproach(),
        },
      ],
      randomInteger: (limit) => limit - 1,
    });
    const [gorilla] = fight.others;
    const headings = [];
    const launch = gorilla.launch;

    gorilla.launch = (move) => {
      const launched = launch(move);

      if (launched) {
        headings.push(gorilla.state.direction);
        // The player has gone past while he was in the air.
        fight.player.state.x = behindX;
      }

      return launched;
    };

    for (let turn = 0; turn < 60 && headings.length < 2; turn++) {
      await fight.turn();
    }

    assert.deepEqual(headings, [-headingOf(facing), headingOf(facing)]);
  });

  test(`a gorilla that has jumped leaps at a player who has moved to his ${side}`, async () => {
    const fight = await liveFight({
      streetIndex: 6,
      playerX: 320 - behindX,
      facing,
      cast: [
        {
          preset: 'gorilla',
          x: 160,
          facing: facing === Facing.Left ? Facing.Right : Facing.Left,
          // The lowest roll of every draw makes him leap after the first jump.
          move: (gorilla) => gorilla.boundaryApproach(),
        },
      ],
      randomInteger: () => 0,
    });
    const [gorilla] = fight.others;
    const launch = gorilla.launch;
    const leap = gorilla.leap;
    let from;

    gorilla.launch = (move) => {
      // The player goes past while he is in the air, and stays within his leap.
      fight.player.state.x = 160 + 60 * headingOf(facing);

      return launch(move);
    };

    gorilla.leap = function* () {
      from = gorilla.state.x;
      yield* leap.call(gorilla);
    };

    for (let turn = 0; turn < 60 && from === undefined; turn++) {
      await fight.turn();
    }

    assert.notEqual(from, undefined, 'he leaps');

    for (let turn = 0; turn < 6; turn++) {
      await fight.turn();
    }

    assert.equal(Math.sign(gorilla.state.x - from), headingOf(facing));
  });
}
