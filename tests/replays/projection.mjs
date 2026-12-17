import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const actorKinds = [
  'Player',
  'Mafioso',
  'BasketBaller',
  'MafiosoBlade',
  'Granny',
  'Gorilla',
  'Bulldog',
  'KarateGuy',
  'GorillaAttack',
  'GrannyPurse',
  'KarateHands',
  'Basketball',
  'Fatty',
  'SpeechBubble',
  'Motorcyclist',
  'InvisibleScalper',
  'FlyingHeart',
  'InvisibleProjectile',
  'Scalper',
  'Bomb',
];

// The frozen Canvas uses RGBI colors for both adapters. Store four RGBA bytes
// explicitly; using native words for the copy works on either byte order.
const rgb = [
  0x000000, 0x0000aa, 0x00aa00, 0x00aaaa, 0xaa0000, 0xaa00aa, 0xaa5500, 0xaaaaaa, 0x555555,
  0x5555ff, 0x55ff55, 0x55ffff, 0xff5555, 0xff55ff, 0xffff55, 0xffffff,
];
const colors = new Uint32Array(
  Uint8Array.from(rgb.flatMap((color) => [color >>> 16, color >>> 8, color, 255])).buffer,
);

export function originalPixels(video, bios, destination) {
  const pixels = new Uint32Array(destination.buffer, destination.byteOffset, 320 * 200);

  if (bios.mode === 13) {
    const palette = Uint32Array.from(
      bios.bus.palette,
      (entry) => colors[(entry & 7) | ((entry >>> 1) & 8)],
    );

    for (let i = 0; i < pixels.length; i++) {
      pixels[i] = palette[video[i]];
    }

    return destination;
  }

  assert.equal(bios.mode, 4, 'original CGA gameplay mode');
  const bright = bios.palette & 16 ? 8 : 0;
  const inks = bios.palette & 1 ? [3, 5, 7] : [2, 4, 6];
  const palette = [colors[bios.background & 15], ...inks.map((ink) => colors[ink + bright])];

  for (let y = 0; y < 200; y++) {
    const row = (y % 2) * 8192 + Math.floor(y / 2) * 80;
    let pixel = y * 320;

    for (let column = 0; column < 80; column++) {
      const packed = video[row + column];

      for (let shift = 6; shift >= 0; shift -= 2) {
        pixels[pixel++] = palette[(packed >>> shift) & 3];
      }
    }
  }

  return destination;
}

// Original recorder column order (tests/replays/capture-original.mjs). Preserve
// the source record separately for the v1 cross-check. Empty slots own no state.
export function namedState([
  level,
  checkpoint,
  lives,
  countdown,
  activePlayer,
  low,
  middle,
  high,
  hundreds,
  tens,
  ones,
  worldColumn,
  ...slots
]) {
  const pair = (digits) => {
    const tensDigit = digits >>> 4;
    const onesDigit = digits & 15;

    assert.ok(tensDigit <= 9 && onesDigit <= 9, 'packed score has decimal digits');

    return 10 * tensDigit + onesDigit;
  };

  return {
    level,
    checkpoint,
    lives,
    clearFramesRemaining: countdown < 128 ? countdown : null,
    activePlayer,
    scorePoints: 10000 * pair(high) + 100 * pair(middle) + pair(low),
    timeSeconds: hundreds * 100 + tens * 10 + ones,
    worldColumn,
    actors: slots.flatMap((actor, slot) => {
      if (actor === null) {
        return [];
      }

      const [role, health, sceneX, sceneY, direction, heightOffset, image] = actor;
      const kind = actorKinds[role];

      assert.ok(kind, `unknown original actor role ${role}`);
      assert.ok(direction === 0 || direction === 1, `unknown original facing ${direction}`);

      return [
        {
          slot,
          kind,
          health,
          sceneX,
          sceneY,
          facing: direction ? 'left' : 'right',
          heightOffset,
          spriteFrame: image === 255 ? null : image,
        },
      ];
    }),
  };
}

export function digest() {
  let hash = createHash('sha256');

  return {
    event(value) {
      hash.update(JSON.stringify(value)).update('\n');
    },
    bytes(value) {
      hash.update(value);
    },
    finish() {
      const result = hash.digest('base64');

      hash = createHash('sha256');

      return result;
    },
  };
}

export function recordPresentation(hash, tick, { width, height, data }) {
  hash.event([tick, width, height]);
  hash.bytes(data);
}
