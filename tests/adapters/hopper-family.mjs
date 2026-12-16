// The Hopper as a family that brings its own sheet and pictures from tests/assets/hopper: used by
// tests/hopper-enemy.test.mjs and the picture-folder test. The pictures are plain test art.
import { fileURLToPath } from 'node:url';
import { readPictureFolder } from '../../tools/build/picture-folder.mjs';

export const HOPPER_PICTURES = fileURLToPath(new URL('../assets/hopper', import.meta.url));

export const pictures = await readPictureFolder(HOPPER_PICTURES);

// The same pictures drawn twice as large (tests/assets/hopper-2x, from the same draw.mjs): a family
// states artScale 2 for them and plays the same game.
export const HOPPER_2X_PICTURES = fileURLToPath(new URL('../assets/hopper-2x', import.meta.url));

export const pictures2x = await readPictureFolder(HOPPER_2X_PICTURES);
