import type { DisplayProfile } from './video-format.js';
import { Picture, TileGrid } from './video-format.js';

/**
 * The layers of a profile's picture, one palette index per entry. `work` holds the scene being
 * composed, `underlay` the background cache beside it, and `video` the picture that is
 * presented. All three are 320 × 200. The work layer cannot be folded into `video`: only repainted
 * rectangles are copied to `video`, and pixels drawn outside them stay off screen until a later
 * scroll copies the whole street (rule work-surface-spill, pinned in tests/composition-rules.test.mjs).
 */
export interface VideoBuffers {
  kind: DisplayProfile;
  work: Uint8Array;
  underlay: Uint8Array;
  video: Uint8Array;
}
export function createVideoBuffers(kind: DisplayProfile): VideoBuffers {
  return {
    kind,
    work: new Uint8Array(Picture.Pixels),
    underlay: new Uint8Array(Picture.Pixels),
    video: new Uint8Array(Picture.Pixels),
  };
}

/** The first line that scrolls with the street; the lines above it hold the HUD. */
const FIRST_STREET_LINE = 32;

/** Where a screen line starts in the work and underlay layers. */
export function lineOffset(line: number): number {
  return line * Picture.Width;
}

/**
 * Scroll the street one tile: every street line of the work and underlay layers moves left by
 * eight pixels. The eight pixels revealed on the right are painted by the street the same update.
 * (The original kept the lines in a ring of video memory that advanced eight pixels a step and
 * copied each line back to its start when it ran off the end; nothing it drew depended on that.)
 */
export function scrollStreetLines(buffers: VideoBuffers): void {
  const kept = Picture.Width - TileGrid.PixelTileWidth;

  for (let line = FIRST_STREET_LINE; line < Picture.Height; line++) {
    const start = lineOffset(line);

    const from = start + TileGrid.PixelTileWidth;

    buffers.work.copyWithin(start, from, from + kept);
    buffers.underlay.copyWithin(start, from, from + kept);
  }
}
