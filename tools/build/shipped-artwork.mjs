import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { decodeIndexedPng, PictureError } from './indexed-png.mjs';
import { pictureOf } from './picture-pack.mjs';

const TITLE_FILE = 'assets/graphics/title.png';
const SPLASH_FILE = 'assets/graphics/splash.png';
const SPRITE_FOLDER = 'assets/graphics/sprites';

/**
 * The names of every picture below a folder, as the poses name them (`player/walk-wide`, the
 * file `player/walk-wide.png`).
 */
async function bitmapNames(directory) {
  return (await readdir(directory, { recursive: true }))
    .filter((file) => file.endsWith('.png'))
    .map((file) => file.slice(0, -'.png'.length).split(sep).join('/'))
    .sort();
}

/** Validate the shipped files and build the pictures in the form GameArtwork expects. */
export async function shippedArtwork(root, spriteFiles) {
  const read = async (file) => new Uint8Array(await readFile(join(root, file)));
  const named = [...new Set(spriteFiles)].sort();
  const actual = await bitmapNames(join(root, SPRITE_FOLDER));

  for (const name of actual.filter((file) => !named.includes(file))) {
    throw new PictureError(`${SPRITE_FOLDER}/${name}.png`, 'No pose names this picture');
  }

  for (const name of named.filter((file) => !actual.includes(file))) {
    throw new PictureError(
      `${SPRITE_FOLDER}/${name}.png`,
      'A pose names this picture but the file is missing',
    );
  }

  const sprites = new Map();

  for (const name of named) {
    const file = `${SPRITE_FOLDER}/${name}.png`;

    sprites.set(name, pictureOf(decodeIndexedPng(await read(file), file)));
  }

  const splash = decodeIndexedPng(await read(SPLASH_FILE), SPLASH_FILE);

  // The originals use different pixel proportions. A higher resolution export keeps the same layout.
  if (splash.width * 5 !== splash.height * 16) {
    throw new PictureError(SPLASH_FILE, 'The publisher splash must be in 16:5 proportions');
  }

  if (splash.pixels.some((color) => color > 1)) {
    throw new PictureError(SPLASH_FILE, 'Splash artwork must be monochrome');
  }

  const title = decodeIndexedPng(await read(TITLE_FILE), TITLE_FILE);

  if (title.width * 5 !== title.height * 8) {
    throw new PictureError(TITLE_FILE, 'The title picture must be in 8:5 proportions');
  }

  return { sprites, splash: pictureOf(splash), title: pictureOf(title) };
}
