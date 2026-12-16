import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../../dist/game/components.js';
import { verifyCameraRoute } from './camera.mjs';
import { checkpointCounts } from './camera-route.mjs';
import { RECORDED_HALF } from '../graphics.mjs';

const { revision, scrollRequests, routes } = JSON.parse(
  readFileSync(new URL('./camera-observations.json', import.meta.url)),
);

// The recording holds both original graphics modes; the camera is replayed against the EGA routes.
assert.equal(revision, '30da342def0e045a49adff4ea7f76b03e1b8fe8d');
const expectedNames = checkpointCounts.flatMap((count, index) =>
  Array.from({ length: count }, (_, checkpoint) =>
    ['cga', 'ega'].map((graphics) => [index + 1, checkpoint, graphics]),
  ).flat(),
);

assert.deepEqual(
  routes.map(({ level, checkpoint, graphics }) => [level, checkpoint, graphics]),
  expectedNames,
);

/** Register the camera replays of one shard (routes dealt round-robin) and, in shard 0, the threshold test. */
export function defineCameraReplays(shard, shards) {
  routes
    .filter((route) => route.graphics === RECORDED_HALF)
    .filter((_, index) => index % shards === shard)
    .forEach((route) => {
      test(`camera ${route.level}/${route.checkpoint} prefill, paced scroll, encounter stop, impact and street end`, async () => {
        await verifyCameraRoute(route);
      });
    });

  if (shard !== 0) {
    return;
  }

  test('player position selects and releases both scroll requests at the original thresholds', () => {
    const game = new GameComponents();
    const player = game.entities.player;

    for (const expected of scrollRequests) {
      player.x = expected.x;
      game.camera.followPlayer(player.x);
      assert.deepEqual(
        {
          x: player.x,
          request: game.camera.requestedUnitsPerUpdate,
          step: game.camera.stepUnits,
        },
        expected,
        `player x ${player.x}: scroll request and applied step`,
      );
    }
  });
}
