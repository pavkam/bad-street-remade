import { colourOf, SCREEN_COLOURS } from './colour.js';
import type {
  Area,
  Compositor,
  Layer,
  Picture,
  PicturePlace,
  Size,
  Surface,
  TextStyle,
} from './index.js';

const WHOLE: Area = { left: 0, top: 0, width: 100, height: 100 };
const BLACK = 0x000000;
const ALIGNMENT = { left: 0, centre: 0.5, right: 1 } as const;

/** Draw layers back to front into one reusable picture whenever the game asks for a frame. */
export function compositor({ width, height }: Size, layers: readonly Layer[]): Compositor {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) {
    throw new RangeError('A screen needs positive whole pixel dimensions');
  }

  const picture = { width, height, pixels: new Uint32Array(width * height).fill(colourOf(BLACK)) };

  return {
    picture,
    layers,
    compose(): Picture {
      for (const layer of layers) {
        const frame = pixelsOf(picture, layer.frame ?? WHOLE);

        layer.draw(layerSurface(picture, frame, layer.view ?? WHOLE));
      }

      return picture;
    },
  };
}

/** Round adjacent edges at the same coordinate so neighbouring frames meet exactly. */
function pixelsOf({ width, height }: Size, frame: Area): Area {
  const left = Math.round((frame.left * width) / WHOLE.width);
  const top = Math.round((frame.top * height) / WHOLE.height);

  return {
    left,
    top,
    width: Math.round(((frame.left + frame.width) * width) / WHOLE.width) - left,
    height: Math.round(((frame.top + frame.height) * height) / WHOLE.height) - top,
  };
}

/** Keep the original edges for sampling a clipped or mirrored picture. */
interface Span {
  readonly start: number;
  readonly end: number;
  readonly from: number;
  readonly to: number;
}

function span(
  offset: number,
  length: number,
  origin: number,
  extent: number,
  scale: number,
  limit: number,
): Span {
  const start = origin + Math.round(offset * scale);
  const end = origin + Math.round((offset + length) * scale);

  return {
    start,
    end,
    from: Math.max(0, origin, start),
    to: Math.min(limit, origin + extent, end),
  };
}

/** Translate the layer's own coordinates into a clipped region of the output picture. */
function layerSurface(target: Picture, frame: Area, view: Area): Surface {
  const scaleX = frame.width / view.width;
  const scaleY = frame.height / view.height;

  function across(left: number, width: number): Span {
    return span(left - view.left, width, frame.left, frame.width, scaleX, target.width);
  }

  function down(top: number, height: number): Span {
    return span(top - view.top, height, frame.top, frame.height, scaleY, target.height);
  }

  function widthOf(picture: Picture, height: number): number {
    const pixels = (height * frame.height * picture.width) / (view.height * picture.height);

    return (pixels * view.width) / frame.width;
  }

  function fill(colour: number, area: Area = view): void {
    const columns = across(area.left, area.width);
    const lines = down(area.top, area.height);
    const pixel = colourOf(colour);

    for (let line = lines.from; line < lines.to && columns.from < columns.to; line++) {
      const start = line * target.width;

      target.pixels.fill(pixel, start + columns.from, start + columns.to);
    }
  }

  /** Pictures carry their own colours. A text mask uses the requested ink for every opaque pixel. */
  function draw(
    { width, height, pixels }: Picture,
    columns: Span,
    lines: Span,
    mirrored: boolean,
    ink?: number,
  ): void {
    if (pixels.length !== width * height) {
      throw new RangeError('Picture dimensions do not match its pixels');
    }

    const drawnWidth = columns.end - columns.start;
    const drawnHeight = lines.end - lines.start;

    for (let line = lines.from; line < lines.to; line++) {
      const row = Math.floor(((line - lines.start) * height) / drawnHeight) * width;
      const start = line * target.width;

      for (let at = columns.from; at < columns.to; at++) {
        const along = mirrored ? columns.end - 1 - at : at - columns.start;
        const colour = pixels[row + Math.floor((along * width) / drawnWidth)];

        if (colour !== undefined && colour !== SCREEN_COLOURS.Transparent) {
          target.pixels[start + at] = ink ?? colour;
        }
      }
    }
  }

  return {
    fill,
    picture(picture: Picture, place: PicturePlace): void {
      const { left, top, height, mirrored = false } = place;
      const width = place.width ?? widthOf(picture, height);

      draw(picture, across(left, width), down(top, height), mirrored);
    },
    text(text: string, style: TextStyle): void {
      if (!text) {
        return;
      }

      const { font, x, top, height, align = 'left', colour, background } = style;
      const line = font(text);
      const width = style.width ?? widthOf(line, height);
      const left = x - width * ALIGNMENT[align];

      if (background !== undefined) {
        fill(background, { left, top, width, height });
      }

      draw(line, across(left, width), down(top, height), false, colourOf(colour));
    },
  };
}
