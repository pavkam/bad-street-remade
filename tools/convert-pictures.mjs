// Converts the pictures that were authored as 16-colour BMPs and RGB PNGs, in the order of the picture
// files' own numbering, into the game's one format: an 8-bit indexed PNG whose pixel is the game's
// palette index (tools/indexed-png.mjs, tools/game-palette.mjs). Run from the repository root after a
// build:  node tools/convert-pictures.mjs panoramas
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';
import { decodeIndexedBitmap } from './bitmap.mjs';
import { gamePalette } from './game-palette.mjs';
import { encodeIndexedPng } from './indexed-png.mjs';

const root = process.cwd();
const { FILE_RGB, GAME_RGB } = await import(
  pathToFileURL(join(root, 'dist/game/rendering/video-format.js')).href
);
const palette = await gamePalette(root);

/** The game's index of each file colour: the first palette slot that holds it. */
const gameIndexOfFileColour = FILE_RGB.map((rgb) => GAME_RGB.indexOf(rgb));

const step = process.argv[2];

if (step === 'panoramas') {
  const directory = join(root, 'assets/graphics/panoramas');
  const files = new Set();

  for (const manifest of readdirSync(directory).filter((file) => file.endsWith('.json'))) {
    const street = JSON.parse(readFileSync(join(directory, manifest), 'utf8'));

    files.add(street.image);

    for (const { patch } of Object.values(street.entries)) {
      if (patch) {
        files.add(patch.image);
      }
    }
  }

  for (const file of [...files].sort()) {
    const { width, height, data } = PNG.sync.read(readFileSync(join(directory, file)));
    const pixels = new Uint8Array(width * height);

    for (let at = 0; at < pixels.length; at++) {
      const rgb = (data[at * 4] << 16) | (data[at * 4 + 1] << 8) | data[at * 4 + 2];
      const colour = FILE_RGB.indexOf(rgb);

      if (colour < 0 || data[at * 4 + 3] !== 255) {
        throw new Error(`${file}: unexpected pixel ${String(at)}`);
      }

      pixels[at] = gameIndexOfFileColour[colour];
    }

    writeFileSync(join(directory, file), encodeIndexedPng({ width, height, pixels, palette }));
  }
} else if (step === 'screens') {
  const directory = join(root, 'assets/graphics');
  const read = (name) =>
    decodeIndexedBitmap(new Uint8Array(readFileSync(join(directory, name))), name);
  const write = (name, picture, pixels) => {
    writeFileSync(
      join(directory, `${name}.png`),
      encodeIndexedPng({ width: picture.width, height: picture.height, pixels, palette }),
    );
    rmSync(join(directory, `${name}.bmp`));
  };

  // The title's colours are looked up by their colour in the game's palette (its own index order was
  // already the game's).
  const title = read('title.bmp');

  write(
    'title',
    title,
    title.pixels.map((pixel) => {
      // Keep a pixel's own index where its colour is the game's colour of that index.
      const index =
        GAME_RGB[pixel] === title.palette[pixel] ? pixel : GAME_RGB.indexOf(title.palette[pixel]);

      if (index < 0) {
        throw new Error('title.bmp: a colour outside the game palette');
      }

      return index;
    }),
  );

  // The splash and the font are shapes of one bit: index 0 is the background, index 1 the shape.
  for (const name of ['splash', 'font']) {
    const picture = read(`${name}.bmp`);

    write(name, picture, picture.pixels);
  }
} else {
  throw new Error('Usage: node tools/convert-pictures.mjs panoramas|screens');
}
