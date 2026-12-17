import { fileURLToPath } from 'node:url';
import { lurker, pounceSound } from '../../dist/examples/lurker/lurker.js';
import { readPictureFolder } from '../../tools/build/picture-folder.mjs';

// The Lurker example's pictures, read from their folder the way the page build does.
export const lurkerPictures = await readPictureFolder(
  fileURLToPath(new URL('../../examples/lurker/pictures', import.meta.url)),
);
export const lurkers = lurker.family(lurkerPictures);

// The ids the Lurker's tests ask for.
export const LURKER_KIND = lurker.name;
export const LURKER_PRESET = lurker.name;
export const PEBBLE_KIND = 'pebble';
export const POUNCE_HIT = 'pounce';
export { lurker, pounceSound };
