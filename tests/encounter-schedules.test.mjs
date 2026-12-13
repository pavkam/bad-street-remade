import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { scheduleFixture } from './level-fixture.mjs';

// Captured on fbd470e for Stage 1 and a68318c for Stages 2–3. Keep retry and skip
// attempts as well as successful spawns; either can advance a generator incorrectly.
const before = JSON.parse(
  readFileSync(new URL('./fixtures/encounter-schedules.json', import.meta.url)),
);

for (const [level, entries] of [
  [1, 2],
  [2, 2],
  [3, 3],
]) {
  for (let entry = 0; entry < entries; entry++) {
    for (const path of ['ordinary', 'backpressure', 'allocation-results', 'wrapped-world']) {
      test(`Stage ${level} entry ${entry} keeps allocation order and suspension under ${path}`, () => {
        const { game, advance } = scheduleFixture(level, entry, path);
        const digest = createHash('sha256');
        let count = 0;
        const allocate = game.entityAssets.initializeEntityFromDescriptor.bind(game.entityAssets);

        game.entityAssets.initializeEntityFromDescriptor = (...args) => {
          const result = allocate(...args);

          digest.update(JSON.stringify([count, args, result.accepted, result.initialized]));

          return result;
        };

        for (; count < 960 && !game.stage.encounter.finished; count++) {
          const result = advance(count);
          const encounter = game.stage.encounter;
          const actors = game.entities.items.map(({ role, health, timeoutTrigger, x, y }) => [
            role,
            health,
            timeoutTrigger,
            x,
            y,
          ]);

          digest.update(
            JSON.stringify([
              count,
              game.camera.worldColumn,
              result.spawned,
              game.session.active.difficulty,
              encounter.scrollGate,
              encounter.initialPlayerPending,
              encounter.unavailableSpawn,
              encounter.finished,
              actors,
            ]),
          );
        }

        assert.deepEqual(
          { count, digest: digest.digest('hex') },
          before[level][`${entry}-${path}`],
        );
      });
    }
  }
}
