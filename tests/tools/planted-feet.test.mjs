import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { capture } from '../../tools/motion/capture.mjs';
import { decodeIndexedPng } from '../../tools/build/indexed-png.mjs';

/**
 * A walk must not slide: while one foot stands, its toe stays at the same place on the street from
 * drawing to drawing, although the body moves on. Each entry lists one stance in the order of the
 * walk, with the columns of each drawing in which the standing shoe is (facing right), and how
 * many rows from the floor show only the shoe (6 unless stated). A stance starts at the drawing
 * numbered `first` (0 unless stated). The drawing after the last one of a cycle is the first
 * drawing of the next cycle.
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
  ...['walk', 'run'].flatMap((move) => [
    {
      unit: 'shorty',
      move,
      foot: 'left',
      tolerance: 2,
      drawings: [
        ['walk-feet-together', 0, 18, 2],
        ['walk-foot-passing', 0, 16, 2],
        ['walk-long-stride', 0, 22, 2],
        ['walk-heel-lift', 0, 22, 2],
        ['walk-front-foot-raised', 0, 18, 2],
      ],
    },
    {
      unit: 'shorty',
      move,
      foot: 'right',
      first: 5,
      tolerance: 2,
      drawings: [
        ['walk-heel-down', 20, 48, 2],
        ['walk-feet-together', 18, 36, 2],
      ],
    },
  ]),
  {
    unit: 'bruiser',
    move: 'walk',
    foot: 'first standing',
    first: 1,
    tolerance: 3,
    drawings: [
      ['walk-heel-lift', 18, 46, 3],
      ['walk-feet-together', 15, 42, 3],
      ['walk-foot-passing', 0, 27, 3],
      ['walk-front-foot-raised', 0, 22, 3],
      ['walk-heel-down', 0, 17, 3],
    ],
  },
  {
    unit: 'bruiser',
    move: 'walk',
    foot: 'second standing',
    first: 5,
    tolerance: 3,
    drawings: [
      ['walk-heel-down', 16, 46, 3],
      ['walk-knees-bent', 0, 42, 3],
      ['walk-knee-through', 0, 42, 3],
      ['walk-long-stride', 0, 22, 3],
    ],
  },
  {
    unit: 'dribbler',
    move: 'walk',
    foot: 'first standing',
    tolerance: 2,
    drawings: [
      ['dribble-ball-by-knee', 26, 40, 10],
      ['dribble-ball-rising', 14, 46, 3],
      ['dribble-ball-at-waist', 14, 48, 3],
      ['dribble-ball-falling', 0, 30, 3],
    ],
  },
  {
    unit: 'dribbler',
    move: 'walk',
    foot: 'second standing',
    first: 4,
    tolerance: 2,
    drawings: [
      ['dribble-ball-by-shin', 15, 48, 3],
      ['dribble-ball-near-ground', 12, 40, 3],
      ['dribble-ball-on-ground', 10, 31, 3],
      ['dribble-ball-rebound', 0, 28, 3],
      ['dribble-ball-by-knee', 0, 20, 3],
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
function toe(image, from, to, rows = 6) {
  const { pixels, width, height, transparent } = decodeIndexedPng(
    readFileSync(`assets/graphics/sprites/${image}.png`),
    image,
  );
  const opaque = (x, y) => pixels[y * width + x] !== transparent;
  const columns = [...Array(Math.min(to, width) - from).keys()].map((i) => from + i);
  const floor = [...Array(height).keys()].findLast((y) => columns.some((x) => opaque(x, y)));
  const shoe = columns.filter((x) => [...Array(rows).keys()].some((up) => opaque(x, floor - up)));

  return Math.max(...shoe) + 1;
}

for (const { unit, move, foot = 'standing', first = 0, tolerance, drawings } of STANCES) {
  test(`the ${foot} foot of the ${unit}'s ${move} stays put on the street, both ways`, () => {
    const clips = capture({ unit }).clips.filter((c) => c.label === move);

    assert.equal(clips.length, 2);

    for (const { frames, direction } of clips) {
      const starts = frames.filter((f, i) => f.image !== frames[i - 1]?.image);

      const places = drawings.map(([name, from, to, rows], i) => {
        const { image, left, width, mirrored } = starts[first + i];

        assert.equal(image, `${unit}/${name}`);

        const column = toe(image, from, to, rows);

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
