import type { Size } from './index.js';

/** The picture is shown this much wider than tall, whatever pixels it has: 4:3, as on the DOS display. */
const SHAPE = 4 / 3;

/**
 * The size a picture is shown at in `room`, both in CSS pixels, on a display with `devicePixelRatio` device
 * pixels to one: the largest that keeps its shape, rounded to a device pixel.
 */
export function fitViewport(room: Size, devicePixelRatio: number): Size {
  const ratio = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const width = Math.max(0, Math.min(room.width * ratio, room.height * ratio * SHAPE));

  return { width: Math.round(width) / ratio, height: Math.round(width / SHAPE) / ratio };
}
