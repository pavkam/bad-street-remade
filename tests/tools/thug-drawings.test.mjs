import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { capture } from '../../tools/motion/capture.mjs';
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

/** Each pair shares a pose in which he stands still, so the second drawing must stand where the first does. */
const STANDING_PAIRS = [
  ['knife-swing-windup', 'knife-swing-overhead'],
  ['knife-held-upright', 'knife-guard-shift'],
  ['knife-thrust-bent-arm', 'knife-thrust-draw-back'],
  ['knife-thrust-straight-arm', 'knife-thrust-retract'],
  ['knife-swing-follow-through', 'knife-swing-retract'],
  ['flinch-knife-at-hip', 'flinch-head-back'],
];

/** Where the game draws each of his pictures along the street, facing right. */
function placements() {
  const clip = capture({ unit: 'thug' }).clips.find(
    ({ label, direction }) => label === 'pose sheet' && direction === 'right',
  );

  return new Map(clip.frames.map(({ image, left }) => [image, left]));
}

/** The height of his quiff above his soles, and the columns in which the soles are. */
function footing(name, shift = 0) {
  const file = `assets/graphics/sprites/thug/${name}.png`;
  const { pixels, width, height, palette, transparent } = decodeIndexedPng(
    readFileSync(file),
    file,
  );
  const soles = new Set();
  let quiff = height;

  for (let i = 0; i < pixels.length; i++) {
    if (pixels[i] === transparent) {
      continue;
    }

    const row = Math.floor(i / width);
    const color = palette[pixels[i]];

    // The blade is as white as the quiff, but never behind column 24.
    if (i % width < 24 && color >> 16 > 225 && ((color >> 8) & 255) > 225 && (color & 255) > 215) {
      quiff = Math.min(quiff, row);
    }

    // The low swing puts the point of the blade on the street, ahead of his shoes.
    if (row >= height - 4 && i % width < 36) {
      soles.add((i % width) + shift);
    }
  }

  return { quiff: height - quiff, soles };
}

for (const [first, second] of STANDING_PAIRS) {
  test(`the thug stays on his feet from ${first} to ${second}`, () => {
    const places = placements();
    const a = footing(first);
    const b = footing(second, places.get(`thug/${second}`) - places.get(`thug/${first}`));
    const shared = [...a.soles].filter((column) => b.soles.has(column)).length;
    const overlap = shared / new Set([...a.soles, ...b.soles]).size;

    assert.ok(Math.abs(a.quiff - b.quiff) <= 2, `his head moves ${b.quiff - a.quiff} pixels up`);
    assert.ok(overlap >= 0.7, `only ${Math.round(overlap * 100)}% of his soles stay in place`);
  });
}

test("the thug's head keeps pace with his body through the walk, both ways", () => {
  for (const { frames, direction } of capture({ unit: 'thug' }).clips.filter(
    (clip) => clip.label === 'walk',
  )) {
    const drawings = frames.filter((frame, i) => frame.image !== frames[i - 1]?.image).slice(0, 7);
    const places = drawings.map(({ image, left, width, mirrored }) => {
      const file = `assets/graphics/sprites/${image}.png`;
      const picture = decodeIndexedPng(readFileSync(file), file);
      const [column] = middle(picture, [0, 30], (r, g, b) => r > 225 && g > 225 && b > 215);

      return mirrored ? -(left + width - column) : left + column;
    });

    // He covers 3.75 units a drawing.
    for (let i = 1; i < places.length; i++) {
      const step = places[i] - places[i - 1];

      assert.ok(
        step > 2.5 && step < 6,
        `${direction}: the head moves ${step.toFixed(1)} units into ${drawings[i].image}`,
      );
    }
  }
});
