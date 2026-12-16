import { Screen } from './screen.js';
import { Picture, TileGrid } from './video-format.js';

/**
 * The layers of the picture, one palette index per entry, both 320 × 200. `video` is the
 * picture that is composed and presented; `backdrop` is what the screen showed before the street (a
 * stage card, the title), which the part of a street line left of the street's art keeps and
 * scrolls with the street.
 */
export interface VideoBuffers {
  backdrop: Uint8Array;
  video: Uint8Array;
}
export function createVideoBuffers(): VideoBuffers {
  return {
    backdrop: new Uint8Array(Picture.Pixels),
    video: new Uint8Array(Picture.Pixels),
  };
}

/**
 * The picture's street lines, as the screen shows them without a street, become the backdrop: the
 * part of a street line left of the street's art keeps them and scrolls with the street.
 */
export function keepBackdrop(buffers: VideoBuffers): void {
  const first = lineOffset(Screen.street.top);

  buffers.backdrop.set(buffers.video.subarray(first), first);
}

/** Where a screen line starts in a layer. */
export function lineOffset(line: number): number {
  return line * Picture.Width;
}

/**
 * Scroll the street one tile: every street line of the backdrop moves left by eight pixels. The
 * eight pixels revealed on the right are painted by the street the same update. (The DOS game kept
 * the lines in a ring of video memory instead of moving them; nothing it drew depended on that.)
 */
export function scrollStreetLines(buffers: VideoBuffers): void {
  const kept = Picture.Width - TileGrid.PixelTileWidth;

  for (let line = Screen.street.top; line < Picture.Height; line++) {
    const start = lineOffset(line);

    const from = start + TileGrid.PixelTileWidth;

    buffers.backdrop.copyWithin(start, from, from + kept);
  }
}
