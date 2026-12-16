import { Screen } from './screen.js';

/** An area in CSS pixels. */
export interface Area {
  width: number;
  height: number;
}

/** The size the picture is shown at, in CSS pixels. */
export interface ViewportFit {
  width: number;
  height: number;
}

/**
 * Fit the logical picture into `area` on a display with `devicePixelRatio` device pixels per CSS
 * pixel: the largest size that keeps exactly 4:3, rounded to a device pixel. The
 * picture is the same 320 × 200 whatever the canvas holds, so the monochrome splash (twice as wide)
 * fits the same box.
 */
export function fitViewport(area: Area, devicePixelRatio: number): ViewportFit {
  const ratio = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const naturalHeight = Screen.height * Screen.pixelAspect;
  const scale = Math.max(
    0,
    Math.min((area.width * ratio) / Screen.width, (area.height * ratio) / naturalHeight),
  );

  return {
    width: Math.round(Screen.width * scale) / ratio,
    height: Math.round(Screen.height * scale * Screen.pixelAspect) / ratio,
  };
}
