import type { IndexedBitmap } from '../../resources.js';
import { requiredAt } from '../encoding.js';
import type { VideoBuffers } from './video-buffers.js';
import { CgaLayout } from './video-format.js';

// The first menu redraw can uncover the title, so initialize both background copies.
export function placeTitlePicture(picture: IndexedBitmap, buffers: VideoBuffers): void {
  if (buffers.kind === 'ega') {
    buffers.video.set(picture.pixels);
    buffers.work.set(picture.pixels);
    buffers.underlay.set(picture.pixels);

    return;
  }

  const row = new Uint8Array(CgaLayout.BytesPerLine);

  for (let y = 0; y < picture.height; y++) {
    for (let byte = 0; byte < row.length; byte++) {
      const start = y * picture.width + byte * 4;

      row[byte] =
        (requiredAt(picture.pixels, start) << 6) |
        (requiredAt(picture.pixels, start + 1) << 4) |
        (requiredAt(picture.pixels, start + 2) << 2) |
        requiredAt(picture.pixels, start + 3);
    }

    buffers.work.set(row, y * row.length);
    buffers.underlay.set(row, y * row.length);
    buffers.video.set(row, Math.floor(y / 2) * row.length + (y % 2) * CgaLayout.OddBankOffset);
  }
}
