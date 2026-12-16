import { fileURLToPath } from 'node:url';
import { makeLurker } from '../../dist/examples/lurker/lurker.js';
import { readPictureFolder } from '../../tools/picture-folder.mjs';
import { readSoundFolder } from '../../tools/sound-folder.mjs';

// The Lurker example's pictures and sounds, read from their folders the way the page build does.
const folder = (name) => fileURLToPath(new URL(`../../examples/lurker/${name}`, import.meta.url));

export const lurkerPictures = await readPictureFolder(folder('pictures'));
export const lurkerSounds = await readSoundFolder(folder('sounds'));
export const lurkers = makeLurker(lurkerPictures, lurkerSounds);
