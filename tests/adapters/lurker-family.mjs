import { fileURLToPath } from 'node:url';
import { lurker } from '../../dist/examples/lurker/lurker.js';
import { readPictureFolder } from '../../tools/build/picture-folder.mjs';
import { readSoundFolder } from '../../tools/build/sound-folder.mjs';

// The Lurker example's pictures and sounds, read from their folders the way the page build does.
const folder = (name) => fileURLToPath(new URL(`../../examples/lurker/${name}`, import.meta.url));

export const lurkerPictures = await readPictureFolder(folder('pictures'));
export const lurkerSounds = await readSoundFolder(folder('sounds'));
export const lurkers = lurker.family(lurkerPictures, lurkerSounds);

// The ids the Lurker's tests ask for.
export const LURKER_KIND = lurker.name;
export const LURKER_PRESET = lurker.name;
export const PEBBLE_KIND = 'pebble';
export const POUNCE_HIT = 'pounce';
export const POUNCE_CUE = 'lurker-pounce';
export { lurker };
