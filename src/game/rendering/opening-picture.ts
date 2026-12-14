import type { IndexedBitmap } from '../../resources.js';
import type { VideoBuffers } from './video-buffers.js';

// The first menu redraw can uncover the title, so initialize both background copies.
export function placeTitlePicture(picture: IndexedBitmap, buffers: VideoBuffers): void {
  buffers.video.set(picture.pixels);
  buffers.work.set(picture.pixels);
  buffers.underlay.set(picture.pixels);
}
