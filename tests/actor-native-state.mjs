import { readFileSync } from 'node:fs';
import { originalImage } from './native-fixture.mjs';

// Only action continuations, repeat/watch storage and the old motion encoding are retired here.
// Position, speed, direction, health, allocation, scores, audio and drawing remain compared.
// Typed action decisions are compared independently by actorDecisionSnapshot.
const retired = JSON.parse(readFileSync('tests/fixtures/actor-retired-controls.json'));

export function actorStateImage(game) {
  const bytes = originalImage(game).bytes.slice();

  for (const { address, length, paths } of retired) {
    if (paths.some((path) => path.endsWith('.motionPacked'))) {
      bytes[address] &= 128;
    } else {
      bytes.fill(0, address, address + length);
    }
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

/** Normalize only retired action storage. Video arrays never pass through this projection. */
export function actorComparisonByte(value, address) {
  return value & (byteMasks.get(address) ?? 255);
}
