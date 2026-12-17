// Draws the test pictures of the Hopper and the Spark (tests/hopper-enemy.test.mjs): small, plain,
// original pixel art that exists only to prove an enemy can bring its own pictures. They are not part
// of the game and are never bundled with it. Run `node tests/assets/hopper/draw.mjs` to redraw the files.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodeIndexedPng } from '../../../tools/build/indexed-png.mjs';
import { LEGACY_SPRITE_INKS } from '../../adapters/legacy-sprites.mjs';
import { RECORDED_COLOURS } from '../../adapters/recorded/game-colours.mjs';

const here = dirname(fileURLToPath(import.meta.url));
/** The number that draws nothing: the one after the game's sixteen colours. */
const TRANSPARENT_INDEX = RECORDED_COLOURS.length;
const palette = [...RECORDED_COLOURS, 0x000000];

/**
 * An indexed PNG of a picture drawn from rows of colour digits (hex: the figure is drawn in the
 * sixteen colours of the old sprite palette, which the table turns into the game's; '.' and 0 are
 * transparent).
 */
function bitmap(rows) {
  const width = rows[0].length;
  const pixels = Uint8Array.from(rows.join(''), (c) =>
    c === '.' || c === '0' ? TRANSPARENT_INDEX : LEGACY_SPRITE_INKS[Number.parseInt(c, 16)],
  );

  return encodeIndexedPng({
    width,
    height: rows.length,
    pixels,
    palette,
    transparent: TRANSPARENT_INDEX,
  });
}

/** A figure 21 wide and 41 rows tall: head, body, arms and legs in the pose given. */
function hopper({ legs, arms, crouch = 0, lying = false }) {
  const grid = Array.from({ length: 41 }, () => Array(21).fill('.'));
  const put = (x, y, c) => {
    if (x >= 0 && x < 21 && y >= 0 && y < 41) {
      grid[y][x] = c;
    }
  };

  const box = (x0, y0, x1, y1, c) => {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        put(x, y, c);
      }
    }
  };

  if (lying) {
    box(1, 33, 19, 40, 'a');
    box(14, 30, 19, 35, 'e');
    box(1, 36, 6, 40, '1');

    return grid.map((row) => row.join(''));
  }

  const top = crouch;

  box(7, top + 1, 13, top + 8, 'e'); // head
  box(9, top + 4, 9, top + 4, '0'); // eye
  box(6, top + 9, 14, top + 22, 'a'); // body
  box(arms === 'up' ? 2 : 3, top + 10, arms === 'up' ? 5 : 5, top + (arms === 'up' ? 4 : 20), 'a');
  box(15, top + 10, arms === 'up' ? 18 : 17, top + (arms === 'up' ? 4 : 20), 'a');

  if (legs === 'wide') {
    box(4, top + 23, 8, 39, '1');
    box(12, top + 23, 16, 39, '1');
  } else if (legs === 'step') {
    box(5, top + 23, 9, 39, '1');
    box(11, top + 23, 15, 33, '1');
  } else {
    box(7, top + 23, 13, 39, '1');
  }

  box(3, 40, 17, 40, '8');

  return grid.map((row) => row.join(''));
}

const spark = [
  '....00....',
  '...0ee0...',
  '..0efffe0.',
  '.0efffffe0',
  '0efffffffe',
  '.0efffffe0',
  '..0efffe0.',
  '...0ee0...',
  '....00....',
].map((row) => row.slice(0, 10));

const pictures = {
  'hopper/stand.bmp': hopper({ legs: 'close', arms: 'down' }),
  'hopper/step-wide.bmp': hopper({ legs: 'wide', arms: 'down' }),
  'hopper/step-near.bmp': hopper({ legs: 'step', arms: 'down' }),
  'hopper/throw.bmp': hopper({ legs: 'close', arms: 'up' }),
  'hopper/jump.bmp': hopper({ legs: 'step', arms: 'up', crouch: 0 }),
  'hopper/crouch.bmp': hopper({ legs: 'wide', arms: 'down', crouch: 6 }),
  'hopper/hurt.bmp': hopper({ legs: 'close', arms: 'up', crouch: 3 }),
  'hopper/down.bmp': hopper({ lying: true }),
  'spark/bright.bmp': spark,
  'spark/dim.bmp': spark.map((row) => row.replaceAll('f', 'b').replaceAll('e', '3')),
};

/** Every pixel drawn `factor` times across and down: the same figure at a larger resolution. */
function enlarged(rows, factor) {
  return rows.flatMap((row) => {
    const wide = [...row].map((c) => c.repeat(factor)).join('');

    return Array(factor).fill(wide);
  });
}

// The same pictures at the shipped resolution (hopper) and drawn twice as large (hopper-2x, for a
// sheet with artScale 2: tests/hopper-enemy.test.mjs plays both and expects the same game).
for (const [folder, factor] of [
  ['', 1],
  ['../hopper-2x', 2],
]) {
  for (const [name, rows] of Object.entries(pictures)) {
    mkdirSync(join(here, folder, dirname(name)), { recursive: true });
    writeFileSync(
      join(here, folder, name.replace(/\.bmp$/, '.png')),
      bitmap(enlarged(rows, factor)),
    );
  }
}
