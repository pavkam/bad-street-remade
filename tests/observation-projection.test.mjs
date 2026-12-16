import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import {
  digest,
  namedState,
  originalPixels,
  recordPresentation,
} from '../tools/reference/observations/projection.mjs';

function visible(video, bios = { mode: 4, background: 0, palette: 1 }) {
  return originalPixels(video, bios, new Uint8Array(320 * 200 * 4));
}

test('CGA ignores 384 padding bytes and detects a changed pixel on either bank', () => {
  const bytes = new Uint8Array(16384);
  const untouched = createHash('sha256').update(bytes).digest('base64');
  const expected = visible(bytes);

  for (const bank of [0, 8192]) {
    bytes.fill(255, bank + 8000, bank + 8192);
  }

  assert.notEqual(createHash('sha256').update(bytes).digest('base64'), untouched);
  assert.deepEqual(visible(bytes), expected);

  // The low two bits of the last visible byte color the last pixel on the
  // last even/odd scanline. Mutate the banks independently.
  for (const [offset, y] of [
    [7999, 198],
    [8192 + 7999, 199],
  ]) {
    bytes[offset] = 1;
    const changed = visible(bytes);
    const position = (y * 320 + 319) * 4;

    assert.deepEqual([...changed.subarray(position, position + 4)], [0, 170, 170, 255]);
    assert.notDeepEqual(changed, expected);
    bytes[offset] = 0;
  }
});

test('identical EGA indexes and a changed live palette produce different displayed colors', () => {
  const indexes = new Uint8Array(64000);
  const palette = new Uint8Array(16);
  const bios = { mode: 13, bus: { palette } };

  indexes[0] = 7;
  palette[7] = 0x3f;
  const white = visible(indexes, bios);

  palette[7] = 4;
  const red = visible(indexes, bios);

  assert.deepEqual([...white.subarray(0, 4)], [255, 255, 255, 255]);
  assert.deepEqual([...red.subarray(0, 4)], [170, 0, 0, 255]);
  assert.deepEqual(red.subarray(4), white.subarray(4));
});

test('game units preserve occupied-slot order and distinguish a one-unit change in actor x', () => {
  const slot = [0, 10, 511, 196, 1, 12, 98];
  const fields = [6, 1, 5, 250, 1, 0x25, 0x02, 0, 1, 2, 3, 92, null, slot, null, null, null];
  const expected = namedState(fields);

  assert.deepEqual(expected, {
    level: 6,
    checkpoint: 1,
    lives: 5,
    clearFramesRemaining: null,
    activePlayer: 1,
    scorePoints: 225,
    timeSeconds: 123,
    worldColumn: 92,
    actors: [
      {
        slot: 1,
        kind: 'Player',
        health: 10,
        sceneX: 511,
        sceneY: 196,
        facing: 'left',
        heightOffset: 12,
        spriteFrame: 98,
      },
    ],
  });
  slot[2] = 510;
  const before = digest();
  const after = digest();

  before.event(expected);
  after.event(namedState(fields));
  assert.notEqual(after.finish(), before.finish());
});

test('moving one presentation tick or changing the order of same-tick speaker requests changes the interval', () => {
  const pixels = new Uint8Array([0, 170, 170, 255]);
  const presentation = (tick) => {
    const hash = digest();

    recordPresentation(hash, tick, { width: 1, height: 1, data: pixels });

    return hash.finish();
  };

  assert.notEqual(presentation(209), presentation(210));
  const audio = (events) => {
    const hash = digest();

    for (const event of events) {
      hash.event(event);
    }

    return hash.finish();
  };

  const requests = [
    [209, 'tone', 220],
    [209, 'noise', 80],
    [209, 'silence'],
  ];

  assert.notEqual(audio(requests), audio(requests.toReversed()));
});
