import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { decodeIndexedPng, PictureError } from './indexed-png.mjs';
import { pictureOf } from './picture-pack.mjs';

const SPRITE_FOLDER = 'assets/graphics/sprites';
const BUBBLE_FOLDER = 'assets/graphics/bubbles';

/**
 * The names of every picture below a folder, as the poses name them (`player/walk-long-stride`, the
 * file `player/walk-long-stride.png`).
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

  async function card(name) {
    const file = `assets/graphics/${name}.png`;
    const picture = decodeIndexedPng(await read(file), file);

    // Illustrations can use any resolution with the same proportions as the logical canvas.
    if (picture.width * 5 !== picture.height * 8) {
      throw new PictureError(file, `The ${name} picture must be in 8:5 proportions`);
    }

    if (picture.transparent !== undefined) {
      throw new PictureError(file, 'A full-screen picture must be opaque');
    }

    return pictureOf(picture);
  }

  const bubbles = new Map();

  for (const name of await bitmapNames(join(root, BUBBLE_FOLDER))) {
    const file = `${BUBBLE_FOLDER}/${name}.png`;

    bubbles.set(name, pictureOf(decodeIndexedPng(await read(file), file)));
  }

  return {
    bubbles,
    sprites,
    splash: await card('splash'),
    title: await card('title'),
    menu: await card('menu'),
    pause: await card('pause'),
    keys: await card('keys'),
    scores: await card('scores'),
    won: await card('won'),
  };
}
