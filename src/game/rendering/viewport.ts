import { Screen } from './screen.js';

/** An area in CSS pixels. */
export interface Area {
  width: number;
  height: number;
}

/**
 * How the picture is scaled into its area: `integer` keeps every picture pixel the same whole
 * number of device pixels wide (crisp), `fit` takes the largest scale the area allows.
 */
export type ScaleMode = 'integer' | 'fit';

/** Where the picture goes in its area, in CSS pixels, and the scale it was fitted at. */
export interface ViewportFit {
  /** Device pixels per picture pixel across. Down the picture each pixel is `pixelAspect` times as tall. */
  scale: number;
  /** The size the picture is shown at. */
  width: number;
  height: number;
  /** The black margins that centre it in the area. */
  offsetX: number;
  offsetY: number;
}

/**
 * Fit the logical picture, shown at the display's 4:3 shape (every pixel `Screen.pixelAspect`
 * times as tall as wide), into `area` on a display with `devicePixelRatio` device pixels per CSS
 * pixel, centred and letterboxed. It never overflows: when the area is smaller than one device
 * pixel per picture pixel, the picture shrinks instead. The picture is the same 320 × 200
 * whatever the canvas holds, so the monochrome splash (twice as wide) fits the same box.
 */
export function fitViewport(area: Area, devicePixelRatio: number, mode: ScaleMode): ViewportFit {
  const ratio = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const naturalWidth = Screen.width;
  const naturalHeight = Screen.height * Screen.pixelAspect;
  const room = Math.max(
    0,
    Math.min((area.width * ratio) / naturalWidth, (area.height * ratio) / naturalHeight),
  );
  const scale = mode === 'integer' && room >= 1 ? Math.floor(room) : room;
  const width = Math.round(naturalWidth * scale) / ratio;
  const height = Math.round(naturalHeight * scale) / ratio;

  return {
    scale,
    width,
    height,
    offsetX: Math.max(0, (area.width - width) / 2),
    offsetY: Math.max(0, (area.height - height) / 2),
  };
}
