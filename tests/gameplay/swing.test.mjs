import assert from 'node:assert/strict';
import test from 'node:test';
import { PLAYER_RIGHT_EDGE, STREET_LEFT_EDGE } from '../../dist/geometry.js';
import { Facing } from '../../dist/units/facing.js';
import { step } from '../../dist/units/shared/frames.js';
import { startCast } from '../adapters/play-stage.mjs';
import { unitKinds, unitSpawns } from '../adapters/shipped.mjs';

/** The middle of a unit's picture, in world units. */
function middle(unit) {
  return unit.sprite().left + unit.state.shownPose.drawn.width / 2;
}

const stances = {
  thug: 'WalkLongStride',
  granny: 'WalkLongStride',
  gorilla: 'WalkKnucklesDown',
  bruiser: 'WalkLongStride',
};

const swings = Object.entries(stances).flatMap(([kind, stance]) =>
  [Facing.Right, Facing.Left]
    // A swing to the left does not reach the gorilla's crouch.
    .filter((start) => kind !== 'gorilla' || start === Facing.Right)
    .map((start) => ({ kind, stance, start })),
);

for (const { kind, stance, start } of swings) {
  const way = start === Facing.Right ? 'right' : 'left';

  test(`a ${kind} swung facing ${way} changes sides with the hands, and neither walks off`, () => {
    const preset = Object.keys(unitSpawns).find((key) => unitSpawns[key].role === kind);
    const stage = startCast({ cast: [{ preset, x: 208 }], playerX: 200, streetIndex: 1 });
    const { game } = stage;
    const [player, held] = game.playfield.units.present();

    if (start === Facing.Left) {
      game.keyboard.heldButtons = () => new Set(['left']);
      stage.update(6);
      game.keyboard.heldButtons = () => new Set();
      stage.update(6);
    }

    assert.equal(player.state.facing, start);

    // An arm's length ahead of the player, facing him.
    const ahead = start === Facing.Right ? 48 : -32;
    const facingHim = start === Facing.Right ? Facing.Left : Facing.Right;

    held.appearAt({ x: player.state.x + ahead, y: held.state.y, facing: facingHim });
    held.beginBehavior({
      *create() {
        for (;;) {
          yield held.presentFrame(step(unitKinds[kind].poses.poses[stance], { stop: true }));
        }
      },
    });
    stage.update(3);
    game.keyboard.heldButtons = () => new Set(['attack', 'up']);

    // The player's and the held one's x each time the player has leaned back to a side.
    const places = { [Facing.Right]: [], [Facing.Left]: [] };

    for (let update = 0; update < 40; update++) {
      stage.update();

      // The first updates are the grab itself and the turn that starts the swing.
      if (update < 8 || !player.state.shownPose.image.endsWith('grab-lean-back')) {
        continue;
      }

      const { facing } = player.state;
      const side = facing === Facing.Right ? 1 : -1;

      assert.ok(
        side * (middle(held) - middle(player)) > 0,
        `update ${update}: the ${kind} is behind the player`,
      );
      places[facing].push([player.state.x, held.state.x]);
    }

    for (const seen of Object.values(places)) {
      assert.ok(seen.length > 4, 'the swing goes to both sides more than once');

      for (const index of [0, 1]) {
        const xs = seen.map((place) => place[index]);

        assert.ok(Math.max(...xs) - Math.min(...xs) <= 8, `x drifts: ${xs.join(', ')}`);
      }
    }
  });
}

for (const kind of ['thug', 'granny']) {
  test(`a ${kind} grabbed from behind is swung in the same places as one facing the hands`, () => {
    const gaps = [Facing.Left, Facing.Right].map((facing) => {
      const preset = Object.keys(unitSpawns).find((key) => unitSpawns[key].role === kind);
      const stage = startCast({ cast: [{ preset, x: 248 }], playerX: 200, streetIndex: 1 });
      const [player, held] = stage.game.playfield.units.present();

      held.appearAt({ x: 248, y: held.state.y, facing });
      held.beginBehavior({
        *create() {
          for (;;) {
            yield held.presentFrame(
              step(unitKinds[kind].poses.poses[stances[kind]], { stop: true }),
            );
          }
        },
      });
      stage.update(3);
      stage.game.keyboard.heldButtons = () => new Set(['attack', 'up']);

      return Array.from({ length: 24 }, () => {
        stage.update();

        return held.state.x - player.state.x;
      }).slice(8);
    });

    assert.deepEqual(gaps[1], gaps[0]);
  });
}

for (const [edge, playerX] of [
  ['right', PLAYER_RIGHT_EDGE],
  ['left', STREET_LEFT_EDGE],
]) {
  test(`a swing begun at the ${edge} edge holds the opponent where one in the open does`, () => {
    const gapsAt = (x) => {
      const preset = Object.keys(unitSpawns).find((key) => unitSpawns[key].role === 'granny');
      const stage = startCast({
        cast: [{ preset, x: (x + 48) % 512 }],
        playerX: x,
        streetIndex: 1,
      });
      const [player, held] = stage.game.playfield.units.present();

      held.beginBehavior({
        *create() {
          for (;;) {
            yield held.presentFrame(
              step(unitKinds.granny.poses.poses[stances.granny], { stop: true }),
            );
          }
        },
      });
      stage.update(3);
      stage.game.keyboard.heldButtons = () => new Set(['attack', 'up']);

      return Array.from({ length: 24 }, () => {
        stage.update();

        return ((held.state.x - player.state.x + 768) % 512) - 256;
      }).slice(8);
    };

    const open = gapsAt(160);

    gapsAt(playerX).forEach((gap, index) =>
      assert.ok(Math.abs(gap - open[index]) <= 4, `${gap} is near ${open[index]} at ${index}`),
    );
  });
}
