import assert from 'node:assert/strict';
import test from 'node:test';
import { recordLevelGame } from './level-game-fixture.mjs';
import {
  loadResource,
  runResourceStartup,
  waitForResourceErrorKey,
} from '../.analysis/test-data-codecs/resource-startup.js';

for (const graphics of ['cga', 'ega']) {
  for (const scenario of ['checkpoint-restart', 'alternating', 'transition']) {
    test(`${graphics}: direct artwork startup preserves frames, state and sound during ${scenario}`, async () => {
      const options = (reference) => ({
        setup(game) {
          if (reference) {
            game.run = runResourceStartup;
            game.loadResource = loadResource;
            game.waitForResourceErrorKey = waitForResourceErrorKey;
          }
        },
      });
      const before = await recordLevelGame(1, 0, graphics, scenario, false, options(true));
      const after = await recordLevelGame(1, 0, graphics, scenario, false, options(false));

      assert.deepEqual(
        after.rendered,
        before.rendered,
        'Every complete frame and tick, including splash and title',
      );
      assert.deepEqual(
        after.boundaries,
        before.boundaries,
        'Lifecycle and projected semantic state',
      );
      assert.deepEqual(after.randomCalls, before.randomCalls, 'Random requests');
      assert.deepEqual(after.sounds, before.sounds, 'Timed sound requests');
      assert.deepEqual(after.observed, before.observed, 'Level entries');
    });
  }
}
