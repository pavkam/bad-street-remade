import assert from 'node:assert/strict';
/** Both production video backends are compared with the same original game call paths. */
import { installNativeRoutines, NativeRuntime } from '../.analysis/abi-reference/dist/index.js';
import { DosBios } from '../.analysis/abi-reference/dist/platform/dos-bios.js';
import { EgaBios, EgaBus } from './ega-reference.mjs';

export function createSceneReference(assets, graphics) {
  const bus = graphics === 'ega' ? new EgaBus() : undefined;
  const bios = bus ? new EgaBios(assets, bus) : new DosBios(assets, 'deterministic');
  const game = new NativeRuntime(assets.get('badstr.exe'), bios);

  bus?.attach(game.memory);
  installNativeRoutines(game);
  bios.initialize(game);

  return {
    game,
    bios,
    readVideo: () => (bus ? bus.pixels(0, 8000) : game.memory.bytes.subarray(0xb8000, 0xbc000)),
  };
}

/** Match every displayed byte, independently of the legacy state projection. */
export function assertReferenceFrame(actual, expected, context) {
  assert.ok(actual.length >= expected.length, context);
  const offset = expected.findIndex((value, index) => actual[index] !== value);

  if (offset !== -1) {
    assert.fail(
      `${context} at video offset ${offset}: expected ${expected[offset]}, got ${actual[offset]}`,
    );
  }
}
