import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { capture } from '../../tools/motion/capture.mjs';
import { decodeIndexedPng } from '../../tools/build/indexed-png.mjs';

/**
 * A walk must not slide: while one foot stands, its toe stays at the same place on the street from
 * drawing to drawing, although the body moves on. Each entry lists one stance in the order of the
 * walk, with the columns of each drawing in which the standing shoe is (facing right). The last
 * entry is the same foot in the first drawing of the next cycle, now trailing.
 */
const STANCES = [
  {
    unit: 'thug',
    move: 'walk',
    tolerance: 2,
    drawings: [
      ['walk-long-stride', 20, 42],
      ['walk-heel-lift', 18, 42],
      ['walk-feet-together', 0, 32],
      ['walk-foot-passing', 0, 22],
      ['walk-front-foot-raised', 0, 19],
      ['walk-heel-down', 0, 19],
      ['walk-long-stride', 0, 14],
    ],
  },
  {
    unit: 'granny',
    move: 'walk',
    tolerance: 2,
    drawings: [
      ['walk-long-stride', 12, 30],
      ['walk-heel-lift', 11, 30],
      ['walk-feet-together', 0, 30],
      ['walk-foot-passing', 0, 22],
      ['walk-long-stride', 0, 14],
    ],
  },
];

/** The column just past the front-most pixel of the shoe in the lowest rows between two columns. */
function toe(image, from, to) {
  const { pixels, width, height, transparent } = decodeIndexedPng(
    readFileSync(`assets/graphics/sprites/${image}.png`),
    image,
  );
  const opaque = (x, y) => pixels[y * width + x] !== transparent;
  const columns = [...Array(Math.min(to, width) - from).keys()].map((i) => from + i);
  const floor = [...Array(height).keys()].findLast((y) => columns.some((x) => opaque(x, y)));
  const shoe = columns.filter((x) => [0, 1, 2, 3, 4, 5].some((up) => opaque(x, floor - up)));

  return Math.max(...shoe) + 1;
}

for (const { unit, move, tolerance, drawings } of STANCES) {
  test(`the standing foot of the ${unit}'s ${move} stays put on the street, both ways`, () => {
    const clips = capture({ unit }).clips.filter((c) => c.label === move);

    assert.equal(clips.length, 2);

    for (const { frames, direction } of clips) {
      const starts = frames.filter((f, i) => f.image !== frames[i - 1]?.image);

      assert.equal(starts.length, drawings.length, `${direction}: drawings in one cycle`);

      const places = drawings.map(([name, from, to], i) => {
        const { image, left, width, mirrored } = starts[i];

        assert.equal(image, `${unit}/${name}`);

        const column = toe(image, from, to);

        return mirrored ? -(left + width - column) : left + column;
      });

      for (let i = 1; i < places.length; i++) {
        const slide = places[i] - places[i - 1];

        assert.ok(
          Math.abs(slide) <= tolerance,
          `${direction}: ${drawings[i][0]} slides the foot by ${slide.toFixed(2)} units`,
        );
      }
    }
  });
}
