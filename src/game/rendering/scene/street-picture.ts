import { Screen } from '../screen.js';
import type { StreetPicture } from '../../../data/street-pictures.js';
import { requiredAt } from '../../encoding.js';
import { copyPixels } from '../pixels.js';
import { lineOffset, type VideoBuffers } from '../video-buffers.js';
import { CGA_RGB, type DisplayProfile, EGA_RGB, TileGrid } from '../video-format.js';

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

const COLUMN_PIXELS = TileGrid.PixelTileWidth;
/**
 * The camera can scroll one column past the artwork: Encounter 5 played from the opening earns its
 * second checkpoint after the last drawn column, releases the scroll gate and shows column 233
 * before the end hold applies. The original's EGA frame there (clear-5, stage frame 1560) shows
 * the scenery repeating with a period of 230 columns: its new right-hand column equals artwork
 * column 3. The repeat is a rule of the scroll, not of Encounter 5: every street reads a column at or
 * beyond its art as the column 230 earlier, and none fails. Encounter 5 is the only street whose
 * original frame pins the period; no other street's camera has been seen to read past its art, so
 * the same period there is the same rule applied without a frame of its own.
 */
const SCENERY_LOOP_COLUMNS = 230;
const CGA_INKS = [0, 3, 5, 7];
const EGA_INKS = EGA_RGB.map((rgb) => CGA_RGB.indexOf(rgb));

function paletteIndices(inks: readonly number[]): number[] {
  const indices: number[] = [];

  for (const [slot, ink] of inks.entries()) {
    indices[ink] ??= slot;
  }

  return indices;
}

const cgaIndices = paletteIndices(CGA_INKS);
const egaIndices = paletteIndices(EGA_INKS);

/**
 * The picture's display indices as a raster, so a screen line is a copy rather than a lookup per
 * pixel. A picture is read when first drawn, which is when a replaced picture takes effect.
 */
const rasters = new WeakMap<StreetPicture, Map<DisplayProfile, Uint8Array>>();

function streetRaster(picture: StreetPicture, profile: DisplayProfile): Uint8Array {
  const known = rasters.get(picture) ?? new Map<DisplayProfile, Uint8Array>();
  const cached = known.get(profile);

  if (cached) {
    return cached;
  }

  const indices = profile === 'ega' ? egaIndices : cgaIndices;
  const raster = new Uint8Array(picture.width * picture.height);

  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      raster[y * picture.width + x] = requiredAt(indices, picture.pixelAt(x, y));
    }
  }

  known.set(profile, raster);
  rasters.set(picture, known);

  return raster;
}

/**
 * Restore one street line from `left` to `right` (pixels) in the work layer: the background cache
 * first, then the street's picture over the part of the line that has art. A line left of the art
 * keeps the cache, which holds what the screen showed before the street (the stage card), scrolled
 * with the street. The street itself is never cached: it is the picture at the camera's offset.
 */
export function paintStreetLine(
  { picture, firstColumn }: StreetEntry,
  viewportLeft: number,
  buffers: VideoBuffers,
  line: number,
  left: number,
  right: number,
): void {
  const row = lineOffset(line);

  copyPixels(buffers.underlay, buffers.work, row + left, row + left, right - left);

  // Pixels before the entry's first column are not the street's yet.
  let x = Math.min(right, Math.max(left, firstColumn * TileGrid.PixelTileWidth - viewportLeft));
  const raster = streetRaster(picture, buffers.kind);
  const source = (line - Screen.street.top) * picture.width;

  while (x < right) {
    const worldX = viewportLeft + x;
    const sourceX =
      worldX >= picture.width ? worldX - SCENERY_LOOP_COLUMNS * COLUMN_PIXELS : worldX;
    const run = Math.min(right - x, picture.width - sourceX);

    buffers.work.set(raster.subarray(source + sourceX, source + sourceX + run), row + x);
    x += run;
  }
}

/** Project the street into the rectangle's lines of the work layer. */
export function paintStreetRectangle(
  street: StreetEntry,
  viewportLeft: number,
  buffers: VideoBuffers,
  bounds: PixelRectangle,
): void {
  for (let line = bounds.top; line < bounds.bottom; line++) {
    paintStreetLine(street, viewportLeft, buffers, line, bounds.left, bounds.right);
  }
}
