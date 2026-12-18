import { colorOf, SCREEN_COLORS } from './color.js';
import { validateFont, validatePicture, validateSize } from './index.js';
import type {
  Area,
  Compositor,
  Font,
  Layer,
  Picture,
  PicturePlace,
  Size,
  Surface,
  TextStyle,
} from './index.js';

/** Draw layers back to front into one reusable picture whenever the game asks for a frame. */
export function compositor(size: Size, layers: readonly Layer[]): Compositor {
  validateSize(size);
  validateLayers(layers);
  const { width, height } = size;
  const picture = { width, height, pixels: new Uint32Array(width * height).fill(colorOf(BLACK)) };

  return {
    picture,
    layers,
    compose(): Picture {
      for (const layer of layers) {
        // Both can move between frames. Read each getter once per draw.
        const { frame = WHOLE, view = WHOLE } = layer;

        validateArea(frame);
        validateArea(view);
        const bounds = pixelsOf(picture, frame);

        if (bounds.width > 0 && bounds.height > 0) {
          layer.draw(layerSurface(picture, bounds, view));
        }
      }

      return picture;
    },
  };
}

const WHOLE: Area = { left: 0, top: 0, width: 100, height: 100 };
const BLACK = 0x000000;
const ALIGNMENT = { left: 0, centre: 0.5, right: 1 } as const;

function validateLayers(layers: readonly Layer[]): void {
  if (!Array.isArray(layers) || layers.some((layer: Layer) => typeof layer.draw !== 'function')) {
    throw new TypeError('Screen layers must be an array of objects with draw()');
  }
}

function validateArea({ left, top, width, height }: Area, allowEmpty = false): void {
  if (
    typeof left !== 'number' ||
    typeof top !== 'number' ||
    typeof width !== 'number' ||
    typeof height !== 'number'
  ) {
    throw new TypeError('Drawing coordinates and dimensions must be numbers');
  }

  if (
    !Number.isFinite(left) ||
    !Number.isFinite(top) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height)
  ) {
    throw new RangeError('Drawing coordinates and dimensions must be finite');
  }

  if (allowEmpty ? width < 0 || height < 0 : width <= 0 || height <= 0) {
    throw new RangeError(
      allowEmpty ? 'Fill dimensions cannot be negative' : 'Drawing dimensions must be positive',
    );
  }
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

/** Map one axis to pixels, keeping the unclipped edges for sampling mirrored pictures. */
function span(
  origin: number,
  extent: number,
  viewStart: number,
  viewLength: number,
  limit: number,
) {
  const scale = extent / viewLength;

  return (position: number, length: number) => {
    const offset = position - viewStart;
    const start = origin + Math.round(offset * scale);
    const end = origin + Math.round((offset + length) * scale);

    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)) {
      throw new RangeError('Projected pixel coordinates exceed the drawing range');
    }

    return {
      start,
      end,
      from: Math.max(0, origin, start),
      to: Math.min(limit, origin + extent, end),
    };
  };
}

/** Translate the layer's own coordinates into a clipped region of the output picture. */
function layerSurface(target: Picture, frame: Area, view: Area): Surface {
  const across = span(frame.left, frame.width, view.left, view.width, target.width);
  const down = span(frame.top, frame.height, view.top, view.height, target.height);

  function widthOf(picture: Picture, height: number): number {
    const pixels = (height * frame.height * picture.width) / (view.height * picture.height);

    return (pixels * view.width) / frame.width;
  }

  function fill(color: number, area: Area = view): void {
    // A street can fill a zero-width area after scrolling fully into view.
    validateArea(area, true);
    const columns = across(area.left, area.width);
    const lines = down(area.top, area.height);
    const pixel = colorOf(color);

    for (let line = lines.from; line < lines.to && columns.from < columns.to; line++) {
      const start = line * target.width;

      target.pixels.fill(pixel, start + columns.from, start + columns.to);
    }
  }

  /** Pictures carry their own colors. A text mask uses the requested ink for every opaque pixel. */
  function draw(source: Picture, area: Area, mirrored: boolean, ink?: number): void {
    const { width, height, pixels } = source;
    const columns = across(area.left, area.width);
    const lines = down(area.top, area.height);
    const drawnWidth = columns.end - columns.start;
    const drawnHeight = lines.end - lines.start;

    for (let line = lines.from; line < lines.to; line++) {
      const row = Math.floor(((line - lines.start) * height) / drawnHeight) * width;
      const start = line * target.width;

      for (let at = columns.from; at < columns.to; at++) {
        const along = mirrored ? columns.end - 1 - at : at - columns.start;
        const color = pixels[row + Math.floor((along * width) / drawnWidth)];

        if (color === undefined) {
          throw new Error('Clipped sample fell outside the source picture');
        }

        if (color !== SCREEN_COLORS.Transparent) {
          target.pixels[start + at] = ink ?? color;
        }
      }
    }
  }

  return {
    fill,
    picture(picture: Picture, place: PicturePlace): void {
      validatePicture(picture);
      const { left, top, height, width = widthOf(picture, height), mirrored = false } = place;
      const area = { left, top, width, height };

      validateArea(area);

      if (typeof mirrored !== 'boolean') {
        throw new TypeError('Picture mirroring must be a boolean');
      }

      draw(picture, area, mirrored);
    },
    text(text: string, font: Font, style: TextStyle): void {
      if (typeof text !== 'string') {
        throw new TypeError('Text must be a string');
      }

      if (text.length === 0) {
        return;
      }

      const { x, top, height, align = 'left', color, background } = style;

      validateFont(font);

      if (typeof align !== 'string' || !Object.hasOwn(ALIGNMENT, align)) {
        throw new RangeError('Text alignment must be left, centre or right');
      }

      const ink = colorOf(color);
      const line = font.print(text);

      validatePicture(line);
      const { width = widthOf(line, height) } = style;

      validateArea({ left: x, top, width, height });
      const area = { left: x - width * ALIGNMENT[align], top, width, height };

      if (background !== undefined) {
        fill(background, area);
      }

      draw(line, area, false, ink);
    },
  };
}
