import { Screen } from './screen.js';
import { type DisplayProfile, Picture, TileGrid } from './video-format.js';

/**
 * The layers of a profile's picture, one palette index per entry, both 320 × 200. `video` is the
 * picture that is composed and presented; `underlay` is what the screen showed before the street (a
 * stage card, the title), which the part of a street line left of the street's art keeps and
 * scrolls with the street.
 */
export interface VideoBuffers {
  kind: DisplayProfile;
  underlay: Uint8Array;
  video: Uint8Array;
}
export function createVideoBuffers(kind: DisplayProfile): VideoBuffers {
  return {
    kind,
    underlay: new Uint8Array(Picture.Pixels),
    video: new Uint8Array(Picture.Pixels),
  };
}

/** Where a screen line starts in a layer. */
export function lineOffset(line: number): number {
  return line * Picture.Width;
}

/**
 * Scroll the street one tile: every street line of the underlay moves left by eight pixels. The
 * eight pixels revealed on the right are painted by the street the same update. (The DOS game kept
 * the lines in a ring of video memory instead of moving them; nothing it drew depended on that.)
 */
export function scrollStreetLines(buffers: VideoBuffers): void {
  const kept = Picture.Width - TileGrid.PixelTileWidth;

  for (let line = Screen.street.top; line < Picture.Height; line++) {
    const start = lineOffset(line);

    const from = start + TileGrid.PixelTileWidth;

    buffers.underlay.copyWithin(start, from, from + kept);
  }
}
