import { Screen } from './screen.js';

/** An area in CSS pixels. */
export interface Area {
  width: number;
  height: number;
}

/**
 * How the picture is scaled into its area: `fit` takes the largest scale that keeps exactly 4:3
 * (the default); `integer` gives every picture pixel a whole number of device pixels across and
 * of device lines down, the pair whose shape is nearest 4:3 that fits (larger on ties).
 */
export type ScaleMode = 'integer' | 'fit';

/** Where the picture goes in its area, in CSS pixels, and the scale it was fitted at. */
export interface ViewportFit {
  /** Device pixels across each picture pixel. */
  scale: number;
  /** Device lines down each picture line: `Screen.pixelAspect` times `scale` in fit mode. */
  scaleY: number;
  /** The size the picture is shown at. */
  width: number;
  height: number;
  /** The black margins that centre it in the area. */
  offsetX: number;
  offsetY: number;
}

/** How near two shapes are, and so whether a pair ties. */
const SHAPE_TOLERANCE = 1e-9;

/** Whole device pixels across and lines down each picture pixel. */
interface WholeScales {
  readonly across: number;
  readonly down: number;
}

/**
 * The whole scales (across, down) that fit `deviceWidth` × `deviceHeight` with down / across
 * nearest the display's pixel shape; among equally near pairs the larger. Undefined when not even
 * one device pixel per picture pixel fits.
 */
function nearestWholeScales(deviceWidth: number, deviceHeight: number): WholeScales | undefined {
  let best: WholeScales | undefined;
  let bestError = Infinity;

  for (let across = Math.floor(deviceWidth / Screen.width); across >= 1; across--) {
    for (let down = Math.floor(deviceHeight / Screen.height); down >= 1; down--) {
      const error = Math.abs(down / across - Screen.pixelAspect);
      const larger = best === undefined || across * down > best.across * best.down;

      if (error < bestError - SHAPE_TOLERANCE || (error < bestError + SHAPE_TOLERANCE && larger)) {
        best = { across, down };
        bestError = Math.min(error, bestError);
      }
    }
  }

  return best;
}

/**
 * Fit the logical picture into `area` on a display with `devicePixelRatio` device pixels per CSS
 * pixel, centred and letterboxed. It never overflows: when not even one device pixel per picture
 * pixel fits, integer mode falls back to fit. The picture is the same 320 × 200 whatever the canvas
 * holds, so the monochrome splash (twice as wide) fits the same box.
 */
export function fitViewport(
  area: Area,
  devicePixelRatio: number,
  mode: ScaleMode = 'fit',
): ViewportFit {
  const ratio = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const deviceWidth = area.width * ratio;
  const deviceHeight = area.height * ratio;
  const naturalHeight = Screen.height * Screen.pixelAspect;
  let scale = Math.max(0, Math.min(deviceWidth / Screen.width, deviceHeight / naturalHeight));
  let scaleY = scale * Screen.pixelAspect;
  const whole = mode === 'integer' ? nearestWholeScales(deviceWidth, deviceHeight) : undefined;

  if (whole) {
    scale = whole.across;
    scaleY = whole.down;
  }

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
