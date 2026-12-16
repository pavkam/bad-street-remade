import { Screen } from './screen.js';

/** An area in CSS pixels. */
export interface Area {
  width: number;
  height: number;
}

/** Where the picture goes in its area, in CSS pixels, and the scale it was fitted at. */
export interface ViewportFit {
  /** Device pixels across each picture pixel. */
  scale: number;
  /** Device lines down each picture line: `Screen.pixelAspect` times `scale`. */
  scaleY: number;
  /** The size the picture is shown at. */
  width: number;
  height: number;
  /** The black margins that centre it in the area. */
  offsetX: number;
  offsetY: number;
}

/**
 * Fit the logical picture into `area` on a display with `devicePixelRatio` device pixels per CSS
 * pixel, centred and letterboxed. The picture is the same 320 × 200 whatever the canvas
 * holds, so the monochrome splash (twice as wide) fits the same box.
 */
export function fitViewport(area: Area, devicePixelRatio: number): ViewportFit {
  const ratio = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const deviceWidth = area.width * ratio;
  const deviceHeight = area.height * ratio;
  const naturalHeight = Screen.height * Screen.pixelAspect;
  const scale = Math.max(0, Math.min(deviceWidth / Screen.width, deviceHeight / naturalHeight));
  const scaleY = scale * Screen.pixelAspect;

  const width = Math.round(Screen.width * scale) / ratio;
  const height = Math.round(Screen.height * scaleY) / ratio;

  return {
    scale,
    scaleY,
    width,
    height,
    offsetX: Math.max(0, (area.width - width) / 2),
    offsetY: Math.max(0, (area.height - height) / 2),
  };
}
