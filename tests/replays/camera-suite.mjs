import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { game as createGame } from '../../dist/game/game.js';
import { verifyCameraRoute } from './camera.mjs';
import { checkpointCounts } from './camera-route.mjs';

// The camera's baseline: one route per street and restart point.
const { scrollRequests, routes } = JSON.parse(
  readFileSync(new URL('./camera-baseline.json', import.meta.url)),
);
const expectedNames = checkpointCounts.flatMap((count, index) =>
  Array.from({ length: count }, (_, checkpoint) => [index + 1, checkpoint]),
);

assert.deepEqual(
  routes.map(({ level, checkpoint }) => [level, checkpoint]),
  expectedNames,
);

/** Register the camera replays of one shard (routes dealt round-robin) and, in shard 0, the threshold test. */
export function defineCameraReplays(shard, shards) {
  routes
    .filter((_, index) => index % shards === shard)
    .forEach((route) => {
      test(`camera ${route.level}/${route.checkpoint} prefill, paced scroll, encounter stop, impact and street end`, async () => {
        await verifyCameraRoute(route);
      });
    });

  if (shard !== 0) {
    return;
  }

  test('player position selects and releases both scroll requests at the street thresholds', () => {
    const game = createGame();
    const player = game.playfield.units.player;

    for (const expected of scrollRequests) {
      player.x = expected.x;
      game.playfield.camera.followPlayer(player.x);
      assert.deepEqual(
        {
          x: player.x,
          request: game.playfield.camera.follow,
          step: game.playfield.camera.stepUnits,
        },
        expected,
        `player x ${player.x}: scroll request and applied step`,
      );
    }
  });
}
