// The sprite pictures as the pinned tests know them: pixels numbered by the sprite palette
// (index 0 draws nothing) and a palette of sixteen colours. The game's pictures hold the colour
// they are drawn in (the game's palette index, 255 for nothing); this table turns one into the other.
import { recordedNumbers } from './recorded/game-colours.mjs';

/** The ink each sprite palette index was drawn in; 3 is a second black that is drawn, 12 and 13 the same red. */
export const LEGACY_SPRITE_INKS = [0, 6, 5, 0, 2, 4, 9, 12, 11, 14, 13, 15, 10, 8, 7, 1];

/** The colour (0xRRGGBB) of each sprite palette index. */
export const LEGACY_SPRITE_PALETTE = [
  0x000000, 0x0000aa, 0x00aa00, 0x000000, 0xaa0000, 0xaa00aa, 0xaa5500, 0xaaaaaa, 0x555555,
  0x5555ff, 0x55ff55, 0x55ffff, 0xff5555, 0xff5555, 0xffff55, 0xffffff,
];

const TRANSPARENT = 255;

/** The sprite palette index of each ink that a sprite is drawn in (the first index that has it). */
const INDEX_OF_INK = new Map(LEGACY_SPRITE_INKS.map((ink, index) => [ink, index]).reverse());

/** A picture of the game (its colours, or a file's numbers) as the sprite palette numbered it. */
export function legacySprite(picture) {
  const numbers =
    picture.pixels instanceof Uint32Array ? recordedNumbers(picture.pixels) : picture.pixels;

  return {
    width: picture.width,
    height: picture.height,
    pixels: numbers.map((pixel) => {
      if (pixel === TRANSPARENT) {
        return 0;
      }

      // Black is index 3 here: index 0 is the transparent one.
      return pixel === 0 ? 3 : INDEX_OF_INK.get(pixel);
    }),
    palette: LEGACY_SPRITE_PALETTE,
  };
}
