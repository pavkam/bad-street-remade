import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

/** The palette index that draws nothing, in every picture that has holes (sprites). */
export const TRANSPARENT_INDEX = 255;

/** Colours in a picture file's palette. */
export const PALETTE_COLOURS = 256;

/**
 * The palette every picture file carries, as 0xRRGGBB by index: the game's sixteen colours first
 * (their order is the game's, which the original's pictures and the recordings number), the rest
 * unused until the game draws with more.
 */
export async function gamePalette(root) {
  const { GAME_RGB } = await import(
    pathToFileURL(join(root, 'dist/game/rendering/video-format.js')).href
  );

  return [...GAME_RGB, ...new Array(PALETTE_COLOURS - GAME_RGB.length).fill(0)];
}
