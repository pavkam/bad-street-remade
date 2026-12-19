import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { decodeIndexedPng, PictureError } from './indexed-png.mjs';
import { pictureOf } from './picture-pack.mjs';

// Source illustrations keep the original logical canvas even on a larger display.
const CARD_WIDTH = 320;
const CARD_HEIGHT = 200;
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

  async function card(name) {
    const file = `assets/graphics/${name}.png`;
    const picture = decodeIndexedPng(await read(file), file);

    if (picture.width !== CARD_WIDTH || picture.height !== CARD_HEIGHT) {
      throw new PictureError(file, `The ${name} picture must be ${CARD_WIDTH} x ${CARD_HEIGHT}`);
    }

    if (picture.transparent !== undefined) {
      throw new PictureError(file, 'A full-screen picture must be opaque');
    }

    return pictureOf(picture);
  }

  return {
    sprites,
    splash: await card('splash'),
    title: await card('title'),
    scores: await card('scores'),
  };
}
