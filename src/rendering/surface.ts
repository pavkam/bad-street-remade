import { colorOf, SCREEN_COLORS } from './color.js';
import { validateFont, validateImage, validateSize } from './validation.js';
import { image } from './index.js';
import type { Area, Image, Size, Surface } from './index.js';

/** Allocate one opaque black screen. All its views draw into the same pixel buffer. */
export function surface(size: Size): Surface {
  validateSize(size);

  const { width, height } = size;
  const pixels = new Uint32Array(width * height).fill(colorOf(BLACK));

  return drawingView(image({ width, height, pixels }), WHOLE, WHOLE, {
    sourceColumns: new Int32Array(width),
    ends: new Int32Array(width),
    stretches: new Int32Array(width + 1),
    enlarged: [],
  });
}

/** Notes about the line being drawn. A screen and its views share them, so drawing allocates nothing. */
interface Scratch {
  /** The source column behind each run of equal screen columns, and where that run ends. */
  readonly sourceColumns: Int32Array;
  readonly ends: Int32Array;
  /** Where the opaque stretches start and end, in turn. */
  readonly stretches: Int32Array;
  /** Wide solid pictures at the widths they were last drawn, the latest at the end. */
  readonly enlarged: Enlarged[];
}

/** A picture with every row already stretched or shrunk to the width it is drawn at. */
interface Enlarged {
  readonly pixels: Uint32Array;
  readonly drawnWidth: number;
  readonly rows: Uint32Array;
}

const WHOLE: Area = { left: 0, top: 0, width: 100, height: 100 };
const BLACK = 0x000000;
/** From this many pixels a block copy is quicker than a loop. */
const LONG_STRETCH = 48;
/** The street and the panel. The street alternates between two widths in a window of an odd size. */
const MAX_ENLARGED = 4;
const ALIGNMENT = { left: 0, centre: 0.5, right: 1 } as const;

function validatePosition(x: number, y: number): void {
  if (typeof x !== 'number' || typeof y !== 'number') {
    throw new TypeError('Drawing coordinates must be numbers');
  }

  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new RangeError('Drawing coordinates must be finite');
  }
}

function validateDrawOptions(extra: unknown): asserts extra is object {
  if (typeof extra !== 'object' || extra === null || Array.isArray(extra)) {
    throw new TypeError('Drawing options must be an object');
  }
}

function validateArea({ left, top, width, height }: Area, allowEmpty = false): void {
  validatePosition(left, top);
  validateDimensions(width, height, allowEmpty);
}

function validateDimensions(width: number, height: number, allowEmpty = false): void {
  if (typeof width !== 'number' || typeof height !== 'number') {
    throw new TypeError('Drawing dimensions must be numbers');
  }

  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    throw new RangeError('Drawing dimensions must be finite');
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

/** One axis of a drawn picture in pixels: its unclipped edges and the part that is visible. */
interface Span {
  readonly start: number;
  readonly end: number;
  readonly from: number;
  readonly to: number;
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

  return (position: number, length: number): Span => {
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

/** Find the rows of a solid picture at the drawn width, or make and keep them. */
function enlargedRows(
  { pixels, width, height }: Image,
  drawnWidth: number,
  kept: Enlarged[],
): Uint32Array {
  if (drawnWidth === width) {
    return pixels;
  }

  const at = kept.findIndex((copy) => copy.pixels === pixels && copy.drawnWidth === drawnWidth);
  const found = at < 0 ? undefined : kept[at];

  if (found) {
    if (at < kept.length - 1) {
      kept.splice(at, 1);
      kept.push(found);
    }

    return found.rows;
  }

  const rows = new Uint32Array(drawnWidth * height);

  for (let column = 0; column < drawnWidth; column++) {
    const sourceColumn = Math.floor((column * width) / drawnWidth);

    for (let row = 0; row < height; row++) {
      rows[row * drawnWidth + column] = pixels[row * width + sourceColumn] ?? 0;
    }
  }

  kept.push({ pixels, drawnWidth, rows });

  if (kept.length > MAX_ENLARGED) {
    kept.shift();
  }

  return rows;
}

/** Copy whole lines of a solid picture. The street and the panel cover the screen this way. */
function drawSolid(
  source: Image,
  { pixels: screen, width: screenWidth }: Image,
  columns: Span,
  lines: Span,
  kept: Enlarged[],
): void {
  const visible = columns.to - columns.from;

  if (visible <= 0 || lines.to <= lines.from) {
    return;
  }

  const drawnWidth = columns.end - columns.start;
  const drawnHeight = lines.end - lines.start;
  const rows = enlargedRows(source, drawnWidth, kept);
  let drawnRow = -1;
  let drawnStart = 0;

  for (let line = lines.from; line < lines.to; line++) {
    const row = Math.floor(((line - lines.start) * source.height) / drawnHeight);
    const start = line * screenWidth + columns.from;

    if (row === drawnRow) {
      screen.copyWithin(start, drawnStart, drawnStart + visible);
    } else {
      const first = row * drawnWidth + columns.from - columns.start;

      screen.set(rows.subarray(first, first + visible), start);
      drawnRow = row;
      drawnStart = start;
    }
  }
}

/** Draw one line and note where each opaque stretch starts and ends. Return how many notes there are. */
function drawLine(
  pixels: Uint32Array,
  row: number,
  screen: Uint32Array,
  start: number,
  { sourceColumns, ends, stretches }: Scratch,
  cells: number,
  ink?: number,
): number {
  const { Transparent } = SCREEN_COLORS;
  let notes = 0;
  let opaque = false;
  let at = 0;

  for (let cell = 0; cell < cells; cell++) {
    const color = pixels[row + (sourceColumns[cell] ?? 0)];
    const end = ends[cell] ?? 0;

    if (color === undefined) {
      throw new Error('Clipped sample fell outside the source image');
    }

    if (color === Transparent) {
      if (opaque) {
        stretches[notes++] = at;
        opaque = false;
      }
    } else {
      const pixel = ink ?? color;

      if (!opaque) {
        stretches[notes++] = at;
        opaque = true;
      }

      for (; at < end; at++) {
        screen[start + at] = pixel;
      }
    }

    at = end;
  }

  if (opaque) {
    stretches[notes++] = at;
  }

  return notes;
}

/** Keep clipping and scaling local to each view, including when a camera moves between frames. */
function drawingView(target: Image, view: Area, region: Area, scratch: Scratch): Surface {
  const frame = pixelsOf(target, region);
  const across = span(frame.left, frame.width, view.left, view.width, target.width);
  const down = span(frame.top, frame.height, view.top, view.height, target.height);

  function widthOf(source: Image, height: number): number {
    const pixels = (height * frame.height * source.width) / (view.height * source.height);

    return (pixels * view.width) / frame.width;
  }

  function heightOf(source: Image, width?: number): number {
    const pixels =
      width === undefined
        ? source.height
        : (width * frame.width * source.height) / (view.width * source.width);

    return (pixels * view.height) / frame.height;
  }

  function bounds(source: Image, left: number, top: number, size: Partial<Size>, anchor = 0): Area {
    const { height = heightOf(source, size.width), width = widthOf(source, height) } = size;

    validateDimensions(width, height);

    return { left: left - width * anchor, top, width, height };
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

  /**
   * Pictures carry their own colors. A text mask uses the requested ink for every opaque pixel.
   *
   * This runs for every picture of every frame. An enlarged picture repeats its pixels both ways, so
   * each source pixel is read once for all the columns it covers, and a line that repeats the one
   * above copies its opaque stretches.
   */
  function blit(source: Image, area: Area, mirrored: boolean, ink?: number): void {
    const columns = across(area.left, area.width);
    const lines = down(area.top, area.height);

    // A smaller picture gains nothing from a kept copy and would push the street's out.
    const wide = columns.end - columns.start >= target.width;

    if (source.solid && wide && !mirrored && ink === undefined) {
      drawSolid(source, target, columns, lines, scratch.enlarged);

      return;
    }

    const { width, height } = source;
    const { pixels: screen, width: screenWidth } = target;
    // A surface can draw itself. Read the original pixels even where the two areas overlap.
    const pixels = source.pixels.buffer === screen.buffer ? source.pixels.slice() : source.pixels;
    const drawnWidth = columns.end - columns.start;
    const drawnHeight = lines.end - lines.start;
    const visible = columns.to - columns.from;
    const { sourceColumns, ends, stretches } = scratch;
    let cells = 0;

    for (let at = 0; at < visible; at++) {
      const column = columns.from + at;
      const along = mirrored ? columns.end - 1 - column : column - columns.start;
      const sourceColumn = Math.floor((along * width) / drawnWidth);

      if (cells === 0 || sourceColumns[cells - 1] !== sourceColumn) {
        sourceColumns[cells++] = sourceColumn;
      }

      ends[cells - 1] = at + 1;
    }

    let drawnRow = -1;
    let drawnStart = 0;
    let notes = 0;

    for (let line = lines.from; line < lines.to && visible > 0; line++) {
      const row = Math.floor(((line - lines.start) * height) / drawnHeight) * width;
      const start = line * screenWidth + columns.from;

      if (row !== drawnRow) {
        notes = drawLine(pixels, row, screen, start, scratch, cells, ink);
        drawnRow = row;
        drawnStart = start;
        continue;
      }

      for (let note = 0; note < notes; note += 2) {
        const from = stretches[note] ?? 0;
        const to = stretches[note + 1] ?? 0;

        if (to - from >= LONG_STRETCH) {
          screen.copyWithin(start + from, drawnStart + from, drawnStart + to);
        } else {
          for (let at = from; at < to; at++) {
            screen[start + at] = screen[drawnStart + at] ?? 0;
          }
        }
      }
    }
  }

  return {
    ...target,
    view(area: Area, region: Area = WHOLE): Surface {
      validateArea(area);
      validateArea(region);

      return drawingView(target, area, region, scratch);
    },
    fill,
    draw(x, y, source, textOrExtra = {}, extra: Parameters<Surface['draw']>[4] = {}): void {
      validatePosition(x, y);

      if (!('print' in source)) {
        validateImage(source);
        validateDrawOptions(textOrExtra);

        const { mirrored = false } = textOrExtra;

        if (typeof mirrored !== 'boolean') {
          throw new TypeError('Image mirroring must be a boolean');
        }

        if (frame.width > 0 && frame.height > 0) {
          blit(source, bounds(source, x, y, textOrExtra), mirrored);
        }

        return;
      }

      validateFont(source);

      if (typeof textOrExtra !== 'string') {
        throw new TypeError('Text must be a string');
      }

      if (textOrExtra.length === 0 || frame.width === 0 || frame.height === 0) {
        return;
      }

      validateDrawOptions(extra);

      const { align = 'left', color = SCREEN_COLORS.text, background } = extra;

      if (typeof align !== 'string' || !Object.hasOwn(ALIGNMENT, align)) {
        throw new RangeError('Text alignment must be left, centre or right');
      }

      const ink = colorOf(color);
      const line = source.print(textOrExtra);

      validateImage(line);

      const area = bounds(line, x, y, extra, ALIGNMENT[align]);

      if (background !== undefined) {
        fill(background, area);
      }

      blit(line, area, false, ink);
    },
  };
}
