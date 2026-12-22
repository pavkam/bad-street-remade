import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodeIndexedPng } from '../tools/build/indexed-png.mjs';

// The thug's white hair is the biggest light patch of any drawing of him on his feet. When three
// steps of his walk carried a bigger head than the other three, it swelled and shrank as he walked,
// and it grew from the first drawing of his thrust to the last.
const SPRITES = new URL('../assets/graphics/sprites/thug/', import.meta.url);

/** A colour this light on every channel is his hair, his teeth, his collar or his blade. */
const LIGHT = 150;

const WALK = [
  'walk-long-stride',
  'walk-heel-lift',
  'walk-feet-together',
  'walk-foot-passing',
  'walk-front-foot-raised',
  'walk-heel-down',
];

/** How wide and how big the largest light patch of a drawing is. */
function hair(name) {
  const file = `${name}.png`;
  const { width, height, pixels, palette, transparent } = decodeIndexedPng(
    new Uint8Array(readFileSync(new URL(file, SPRITES))),
    file,
  );
  const light = Array.from(pixels, (index) => {
    const colour = palette[index] ?? 0;

    return (
      index !== transparent && Math.min(colour >> 16, (colour >> 8) & 0xff, colour & 0xff) > LIGHT
    );
  });
  const seen = new Uint8Array(light.length);
  let best = { size: 0, width: 0 };

  for (let start = 0; start < light.length; start++) {
    if (!light[start] || seen[start]) {
      continue;
    }

    const stack = [start];
    let size = 0;
    let left = width;
    let right = -1;

    seen[start] = 1;

    while (stack.length > 0) {
      const at = stack.pop();
      const x = at % width;
      const y = (at - x) / width;

      size++;
      left = Math.min(left, x);
      right = Math.max(right, x);

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          const next = ny * width + nx;

          if (nx >= 0 && nx < width && ny >= 0 && ny < height && light[next] && !seen[next]) {
            seen[next] = 1;
            stack.push(next);
          }
        }
      }
    }

    if (size > best.size) {
      best = { size, width: right - left + 1 };
    }
  }

  return best;
}

const THRUST = [
  'knife-thrust-bent-arm',
  'knife-thrust-draw-back',
  'knife-thrust-straight-arm',
  'knife-thrust-retract',
];

test('the thug carries one head through his walk, where he stands and through his thrust', () => {
  const widths = Object.fromEntries(
    [...WALK, 'stand-knife-low', ...THRUST].map((name) => [name, hair(name).width]),
  );
  const [first] = Object.values(widths);

  assert.deepEqual(widths, Object.fromEntries(Object.keys(widths).map((name) => [name, first])));
});

test("the thug's hair keeps its size through his walk and his thrust", () => {
  const sizes = [...WALK, ...THRUST].map((name) => hair(name).size);

  // The drawings differ by a few shaded pixels along the edge of the hair, never by a whole rim.
  assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 12, sizes.join(' '));
});
