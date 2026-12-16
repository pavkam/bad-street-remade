// Converts the pictures that were authored as 16-colour BMPs and RGB PNGs, in the order of the picture
// files' own numbering, into the game's one format: an 8-bit indexed PNG whose pixel is the game's
// palette index (tools/indexed-png.mjs, tools/game-palette.mjs). Run from the repository root after a
// build:  node tools/convert-pictures.mjs panoramas
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';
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
} else {
  throw new Error('Usage: node tools/convert-pictures.mjs panoramas');
}
