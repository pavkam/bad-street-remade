import { readFileSync } from 'node:fs';
import { originalImage } from './native-fixture.mjs';
import { originalRendererScratch } from '../tools/verification/data-codecs/renderer-scratch.mjs';

const retired = JSON.parse(readFileSync('tests/fixtures/actor-retired-controls.json'));

export function actorStateImage(game) {
  const bytes = originalImage(game).bytes.slice();

  for (const [address, mask] of byteMasks) {
    bytes[address] &= mask;
  }

  return bytes;
}

export function actorMotionDirections(game) {
  return game.entities.items.map((item) =>
    Object.hasOwn(item, 'motionPacked') ? item.motionPacked >= 128 : item.movingLeft,
  );
}

const byteMasks = new Map();

for (const { address, length, paths } of retired) {
  const mask = paths.some((path) => path.endsWith('.motionPacked')) ? 128 : 0;

  for (let offset = address; offset < address + length; offset++) {
    byteMasks.set(offset, mask);
  }
}

for (const { address, width } of originalRendererScratch) {
  for (let offset = address; offset < address + width; offset++) {
    byteMasks.set(offset, 0);
  }
}

/** Only semantic RAM comparisons omit retired encodings. Original images and video stay intact. */
export function actorComparisonByte(value, address) {
  return value & (byteMasks.get(address) ?? 255);
}
