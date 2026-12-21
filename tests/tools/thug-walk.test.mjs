import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodeIndexedPng } from '../../tools/build/indexed-png.mjs';

/**
 * The Thug carries his knife still against his hip while he walks: only his legs step. A drawing
 * with the hand raised or swung across shows for a moment and reads as a twitch.
 */
const WALK = [
  'long-stride',
  'heel-lift',
  'feet-together',
  'foot-passing',
  'front-foot-raised',
  'heel-down',
];

/** The middle of the pixels of one colour range among some rows of a drawing. */
function middle(image, rows, matches) {
  const { pixels, width, palette, transparent } = image;
  let x = 0;
  let y = 0;
  let count = 0;

  for (let i = rows[0] * width; i < rows[1] * width; i++) {
    const color = palette[pixels[i]];

    if (pixels[i] !== transparent && matches(color >> 16, (color >> 8) & 255, color & 255)) {
      x += i % width;
      y += Math.floor(i / width);
      count++;
    }
  }

  return [x / count, y / count];
}

test("the thug's knife stays put against his head through his walk", () => {
  const offsets = WALK.map((name) => {
    const file = `assets/graphics/sprites/thug/walk-${name}.png`;
    const image = decodeIndexedPng(readFileSync(file), file);
    const hair = middle(image, [0, 30], (r, g, b) => r > 225 && g > 225 && b > 215);
    const blade = middle(image, [35, 66], (r, g, b) => b > 200 && g > 150);

    return [blade[0] - hair[0], blade[1] - hair[1]];
  });

  for (const [axis, label] of [
    [0, 'across'],
    [1, 'down'],
  ]) {
    const places = offsets.map((offset) => offset[axis]);
    const spread = Math.max(...places) - Math.min(...places);

    assert.ok(spread <= 4, `the knife moves ${spread.toFixed(1)} pixels ${label}`);
  }
});
