// Shared lifecycle harness (street-camera, session-lifecycle, levels-game, synthetic-level): the full game on a bounded clock, zero random draws and silent audio.
import assert from 'node:assert/strict';
import { BadstrGame } from '../../dist/game/controller.js';
import { loadRuntimeArtwork } from './artwork.mjs';

const artwork = loadRuntimeArtwork();

// Exercise the full controller with a bounded clock and short, explicit scenario setup.
export async function runSession(graphics, onBoundary, environment = {}) {
  const completed = Symbol('observed lifecycle boundary');
  let tick = 0;
  let presentations = 0;
  const game = new BadstrGame(artwork, {
    ...environment,
    graphics,
    randomInteger: () => 0,
    clock: {
      readTick: () => tick,
      async waitForNextTick() {
        return ++tick;
      },
    },
    speaker: { playTone() {}, playNoise() {}, silence() {} },
    present() {
      assert.ok(++presentations < 3000, 'session exceeded its presentation budget');
    },
    async waitMilliseconds() {},
    async yieldInput() {
      assert.fail('controller requested input outside the scenario');
    },
    onBoundary(name, current) {
      if (onBoundary(name, current)) {
        throw completed;
      }
    },
  });

  try {
    await game.run();
  } catch (error) {
    if (error !== completed) {
      throw error;
    }

    return;
  }

  assert.fail('session ended before its expected boundary');
}
