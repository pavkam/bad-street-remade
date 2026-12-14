import type { StreetPicture } from '../../../data/street-pictures.js';
import { requiredAt } from '../../encoding.js';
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
  const ega = buffers.kind === 'ega';
  const pixelsPerByte = ega ? 1 : 4;

  for (let y = bounds.top; y < bounds.bottom; y++) {
    const row = rows.offsetOf(y) * (ega ? 8 : 1);
    const left = row + bounds.left / pixelsPerByte;
    const right = row + bounds.right / pixelsPerByte;
    const source = (y - PLAYFIELD_TOP) * picture.width + viewportLeft;
    let target = row + start / pixelsPerByte;

    if (ega) {
      for (let x = start; x < bounds.right; x++) {
        buffers.underlay[target++] = requiredAt(egaIndices, requiredAt(picture.pixels, source + x));
      }
    } else {
      for (let x = start; x < bounds.right; x += 4) {
        let packed = 0;

        for (let pixel = 0; pixel < 4; pixel++) {
          packed =
            (packed << 2) | requiredAt(cgaIndices, requiredAt(picture.pixels, source + x + pixel));
        }

        buffers.underlay[target++] = packed;
      }
    }

    buffers.work.set(buffers.underlay.subarray(left, right), left);
  }
}
