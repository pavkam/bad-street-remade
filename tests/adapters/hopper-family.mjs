// The Hopper as a family that brings its own sheet and pictures from tests/assets/hopper: used by
// tests/hopper-enemy.test.mjs and the picture-folder test. The pictures are plain test art.
import { fileURLToPath } from 'node:url';
import { readPictureFolder } from '../../tools/picture-folder.mjs';

export const HOPPER_PICTURES = fileURLToPath(new URL('../assets/hopper', import.meta.url));

export const pictures = await readPictureFolder(HOPPER_PICTURES);
