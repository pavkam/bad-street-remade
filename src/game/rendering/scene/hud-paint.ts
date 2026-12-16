import { LOW_NIBBLE_MASK } from '../../encoding.js';
import { hudLines } from '../../ui/hud-picture.js';
import { Screen } from '../screen.js';
import { type TextPlace, writeText } from '../text-writer.js';
import { SCENE_BACKGROUND_COLOR } from './setup.js';

import type { IndexedBitmap } from '../../../resources.js';
import type { VideoBuffers } from '../video-buffers.js';
import type { SceneRenderer } from './renderer.js';

/**
 * A tile colour with this bit set (colours 8 to 15) is drawn in two colours from its glyph's bit
 * mask; the original derived the rule from bit 16 of its renderer flags byte, which the session
 * sets once and nothing clears (the scene's phase offsets are at most 3).
 */
const SPECIAL_TILE_COLOR_BIT = 8;

/** The scene's own two foreground colours, which the bars' pairs of pixels name beside the background and the ink. */
const SCENE_FOREGROUND_A_COLOR = 1;
const SCENE_FOREGROUND_B_COLOR = 0;

/** The pixels a pair of neighbouring glyph pixels name: two bits, the left pixel's the high one. */
const PAIR_ENTRIES = 4;

/**
 * Paint a run of four-colour cells (the bars): each pair of neighbouring glyph pixels is one of
 * four entries (the background, the two scene foregrounds and the ink's own colour), and both
 * picture pixels of the pair take its colour.
 */
function writeBars(
  picture: IndexedBitmap,
  glyphs: readonly IndexedBitmap[],
  tiles: readonly number[],
  place: TextPlace,
  colors: readonly number[],
): void {
  for (const [index, tile] of tiles.entries()) {
    const glyph = glyphs[tile];

    if (glyph === undefined) {
      throw new RangeError(`The font has no glyph ${String(tile)}`);
    }

    const left = (place.column + index) * glyph.width;
    const top = place.row * glyph.height;

    for (let y = 0; y < glyph.height; y++) {
      for (let x = 0; x < glyph.width; x++) {
        const pair = x - (x % 2);
        const entry =
          (glyph.pixels[y * glyph.width + pair] !== 0 ? PAIR_ENTRIES / 2 : 0) +
          (glyph.pixels[y * glyph.width + pair + 1] !== 0 ? 1 : 0);

        picture.pixels[(top + y) * picture.width + left + x] = colors[entry] ?? 0;
      }
    }
  }
}

/** Paint the status panel's lines (see `hudLines`) into the picture, over the scene's background. */
export function paintHud(renderer: SceneRenderer, buffers: VideoBuffers): void {
  // Before the artwork is loaded there is no font and the panel has nothing to show.
  if (renderer.glyphs.length === 0) {
    return;
  }

  const picture = { width: Screen.width, height: Screen.height, pixels: buffers.video };

  for (const line of hudLines(renderer.hudShown)) {
    if ((line.ink & SPECIAL_TILE_COLOR_BIT) !== 0) {
      writeBars(picture, renderer.glyphs, line.tiles, line.place, [
        SCENE_BACKGROUND_COLOR,
        SCENE_FOREGROUND_A_COLOR,
        SCENE_FOREGROUND_B_COLOR,
        line.ink & (SPECIAL_TILE_COLOR_BIT ^ LOW_NIBBLE_MASK),
      ]);
    } else {
      writeText(picture, renderer.glyphs, line.tiles, line.place, {
        foreground: line.ink & LOW_NIBBLE_MASK,
        background: SCENE_BACKGROUND_COLOR,
      });
    }
  }
}
