import { LOW_NIBBLE_MASK } from '../../encoding.js';
import { hudBars, hudLines } from '../../ui/hud-picture.js';
import { hudPictureKey } from '../../ui/hud-pictures.js';
import { Picture } from '../video-format.js';
import { writeText } from '../text-writer.js';
import { copyPicture } from '../copy-picture.js';
import { SCENE_BACKGROUND_COLOR } from './setup.js';

import type { IndexedBitmap } from '../../../resources.js';
import type { VideoBuffers } from '../video-buffers.js';
import type { SceneRenderer } from './renderer.js';

/**
 * Paint the status panel into the picture, over the scene's background: its lines of text (see
 * `hudLines`) with the text writer, then its bars (see `hudBars`) by copying their pictures.
 */
export function paintHud(
  renderer: SceneRenderer,
  pictures: ReadonlyMap<string, IndexedBitmap>,
  buffers: VideoBuffers,
): void {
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

  for (const bar of hudBars(renderer.hudShown)) {
    const bitmap = pictures.get(hudPictureKey(bar.picture));

    if (bitmap === undefined) {
      throw new RangeError(`The panel has no picture ${bar.picture}`);
    }

    copyPicture(picture, bitmap, {
      left: bar.place.column * bitmap.width,
      top: bar.place.row * bitmap.height,
    });
  }
}
