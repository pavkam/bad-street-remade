import { readdir, readFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { decodeIndexedPng, PictureError } from './indexed-png.mjs';
import { pictureOf } from './picture-pack.mjs';

const TITLE_FILE = 'assets/graphics/title.png';
const SPLASH_FILE = 'assets/graphics/splash.png';
const SPRITE_FOLDER = 'assets/graphics/sprites';
const HUD_FOLDER = 'assets/graphics/hud';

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

/** The title picture: its size is the picture's. */
function titlePicture(picture, file, size) {
  if (picture.width !== size.width || picture.height !== size.height) {
    throw new PictureError(
      file,
      `The title picture must be ${String(size.width)} x ${String(size.height)}`,
    );
  }

  return picture;
}

/** Validate the shipped files and build the pictures in the form GameArtwork expects. */
export async function shippedArtwork(root, spriteFiles) {
  const load = (path) => import(pathToFileURL(join(root, 'dist', path)).href);
  const [{ PICTURE_SIZE }, { hudPictureNames }] = await Promise.all([
    load('rendering/index.js'),
    load('hud/pictures.js'),
  ]);
  const monochromeWidth = PICTURE_SIZE.width * 2;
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

  const hudFiles = await bitmapNames(join(root, HUD_FOLDER));

  for (const name of hudFiles.filter((file) => !hudPictureNames.includes(file))) {
    throw new PictureError(`${HUD_FOLDER}/${name}.png`, 'The status panel names no such picture');
  }

  for (const name of hudPictureNames.filter((file) => !hudFiles.includes(file))) {
    throw new PictureError(
      `${HUD_FOLDER}/${name}.png`,
      'The status panel names this picture but the file is missing',
    );
  }

  async function pictures(folder, names) {
    const result = new Map();

    for (const name of names) {
      const file = `${folder}/${name}.png`;

      result.set(name, pictureOf(decodeIndexedPng(await read(file), file)));
    }

    return result;
  }

  const sprites = await pictures(SPRITE_FOLDER, named);
  const hud = await pictures(HUD_FOLDER, hudPictureNames);

  // A transparent pixel here would leave the previous frame visible on the reusable screen.
  if (hud.get('background').pixels.includes(0)) {
    throw new PictureError(
      `${HUD_FOLDER}/background.png`,
      'The status panel background must be opaque',
    );
  }

  const splash = decodeIndexedPng(await read(SPLASH_FILE), SPLASH_FILE);

  if (splash.width !== monochromeWidth || splash.height !== PICTURE_SIZE.height) {
    throw new PictureError(
      SPLASH_FILE,
      `The publisher splash must be ${String(monochromeWidth)} x ${String(PICTURE_SIZE.height)}`,
    );
  }

  if (splash.pixels.some((color) => color > 1)) {
    throw new PictureError(SPLASH_FILE, 'Splash artwork must be monochrome');
  }

  const titleFile = titlePicture(
    decodeIndexedPng(await read(TITLE_FILE), TITLE_FILE),
    TITLE_FILE,
    PICTURE_SIZE,
  );

  return { sprites, hud, splash: pictureOf(splash), title: pictureOf(titleFile) };
}
