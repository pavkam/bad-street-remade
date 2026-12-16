import { LOW_NIBBLE_MASK } from '../../encoding.js';
import { hudLines } from '../../ui/hud-picture.js';
import { Picture } from '../video-format.js';
import { writeText } from '../text-writer.js';
import { SCENE_BACKGROUND_COLOR } from './setup.js';

import type { VideoBuffers } from '../video-buffers.js';
import type { SceneRenderer } from './renderer.js';

/** Paint the status panel's lines (see `hudLines`) into the picture, over the scene's background. */
export function paintHud(renderer: SceneRenderer, buffers: VideoBuffers): void {
  // Before the artwork is loaded there is no font and the panel has nothing to show.
  if (renderer.glyphs.length === 0) {
    return;
  }

  const picture = { width: Picture.Width, height: Picture.Height, pixels: buffers.video };

  for (const line of hudLines(renderer.hudShown)) {
    writeText(picture, renderer.glyphs, line.tiles, line.place, {
      foreground: line.ink & LOW_NIBBLE_MASK,
      background: SCENE_BACKGROUND_COLOR,
    });
  }
}
