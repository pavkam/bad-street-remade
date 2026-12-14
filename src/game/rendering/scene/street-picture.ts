import type { StreetPicture } from '../../../data/street-pictures.js';
import { requiredAt } from '../../encoding.js';
import { copyPixels } from '../pixels.js';
import type { WorkRows } from '../work-rows.js';
import type { VideoBuffers } from '../video-buffers.js';
import { ORIGINAL_EGA_PALETTE, TileGrid } from '../video-format.js';

export interface StreetEntry {
  readonly picture: StreetPicture;
  readonly firstColumn: number;
}

interface PixelRectangle {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const PLAYFIELD_TOP = 32;
const COLUMN_PIXELS = TileGrid.PixelTileWidth;
/**
 * The camera can scroll one column past the artwork: Level 5 played from the opening earns its
 * second checkpoint after the last drawn column, releases the scroll gate and shows column 233
 * before the end hold applies. The original's EGA frame there (clear-5, stage frame 1560) shows
 * the scenery repeating with a period of 230 columns: its new right-hand column equals artwork
 * column 3. No other street is known to scroll past its art; such a read fails loudly.
 */
const SCENERY_LOOP_COLUMNS = 230;
const CGA_INKS = [0, 3, 5, 7];
const EGA_INKS = ORIGINAL_EGA_PALETTE.map((ink) => (ink & 7) | ((ink >>> 1) & 8));

function paletteIndices(inks: readonly number[]): number[] {
  const indices: number[] = [];

  for (const [slot, ink] of inks.entries()) {
    indices[ink] ??= slot;
  }

  return indices;
}

const cgaIndices = paletteIndices(CGA_INKS);
const egaIndices = paletteIndices(EGA_INKS);

/** Project integer source pixels into the same work rows that subsequent actor spans and shake copies consume. */
export function paintStreetRectangle(
  { picture, firstColumn }: StreetEntry,
  viewportLeft: number,
  rows: WorkRows,
  buffers: VideoBuffers,
  bounds: PixelRectangle,
): void {
  // The scrolling rows already hold the previous scene, including the stage
  // card. Only the newly revealed part of the panorama has entered the viewport.
  const start = Math.min(
    bounds.right,
    Math.max(bounds.left, firstColumn * TileGrid.PixelTileWidth - viewportLeft),
  );
  const indices = buffers.kind === 'ega' ? egaIndices : cgaIndices;

  for (let y = bounds.top; y < bounds.bottom; y++) {
    const row = rows.offsetOf(y);
    const source = (y - PLAYFIELD_TOP) * picture.width + viewportLeft;

    for (let x = start; x < bounds.right; x++) {
      const worldX = viewportLeft + x;
      const sourceX =
        worldX >= picture.width ? worldX - SCENERY_LOOP_COLUMNS * COLUMN_PIXELS : worldX;

      buffers.underlay[row + x] = requiredAt(
        indices,
        requiredAt(picture.pixels, source - viewportLeft + sourceX),
      );
    }

    copyPixels(
      buffers.underlay,
      buffers.work,
      row + bounds.left,
      row + bounds.left,
      bounds.right - bounds.left,
    );
  }
}
