import { colourOf } from './colour.js';
import type { Area, Layer, Picture, Size } from './index.js';
import { LayerSurface } from './layer-surface.js';

/** All of something, in percents. */
const WHOLE: Area = { left: 0, top: 0, width: 100, height: 100 };

const BLACK = 0x000000;

/** Lays layers over each other into one picture. */
export class Compositor {
  /** The picture as it was last composed. */
  readonly picture: Picture;

  /** `size` is the picture's, in pixels; `layers` go from the back to the front. */
  constructor(
    { width, height }: Size,
    private readonly layers: readonly Layer[],
  ) {
    this.picture = {
      width,
      height,
      pixels: new Uint32Array(width * height).fill(colourOf(BLACK)),
    };
  }

  /** Draws every layer, whole and in order; the picture is the same one each time. */
  compose(): Picture {
    for (const layer of this.layers) {
      layer.draw(
        new LayerSurface(this.picture, this.pixelsOf(layer.frame ?? WHOLE), layer.view ?? WHOLE),
      );
    }

    return this.picture;
  }

  /** A part of the screen in pixels. */
  private pixelsOf(frame: Area): Area {
    const { width, height } = this.picture;
    const left = Math.round((frame.left * width) / WHOLE.width);
    const top = Math.round((frame.top * height) / WHOLE.height);

    return {
      left,
      top,
      width: Math.round(((frame.left + frame.width) * width) / WHOLE.width) - left,
      height: Math.round(((frame.top + frame.height) * height) / WHOLE.height) - top,
    };
  }
}
