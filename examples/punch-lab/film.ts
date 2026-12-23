import type { Image } from 'badstr/rendering/index.js';
import type { Clip, Sprite } from './clips.js';

/** The part of the street a picture must show, in the street's units. It stands on the bottom edge. */
export interface Shot {
  readonly left: number;
  readonly width: number;
  /** How far up from the ground it has to reach. */
  readonly height: number;
}

/** The game's picture is 320 by 200 on a 4:3 screen, so a row is taller than a column is wide. */
const ROW_HEIGHT = 1.2;
const GROUND = 228;
/** Everybody stands on this line, a little above the edge of the picture. */
const FLOOR_ROOM = 6;

/** The bytes of one pixel: red, green, blue and opacity. */
const CHANNELS = 4;

const bitmaps = new WeakMap<Image, HTMLCanvasElement>();

function bitmapOf(picture: Image): HTMLCanvasElement {
  const known = bitmaps.get(picture);

  if (known) {
    return known;
  }

  const { width, height } = picture;
  const bitmap = document.createElement('canvas');

  bitmap.width = width;
  bitmap.height = height;
  bitmap.getContext('2d')?.putImageData(new ImageData(picture.rgbaBytes(), width, height), 0, 0);
  bitmaps.set(picture, bitmap);

  return bitmap;
}

/** Match the canvas to the pixels it covers on the screen, and empty it. */
function clear(canvas: HTMLCanvasElement): CanvasRenderingContext2D | undefined {
  const width = Math.round(canvas.clientWidth * devicePixelRatio);
  const height = Math.round(canvas.clientHeight * devicePixelRatio);

  if (width === 0 || height === 0) {
    return undefined;
  }

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const context = canvas.getContext('2d') ?? undefined;

  context?.clearRect(0, 0, width, height);

  if (context) {
    context.imageSmoothingEnabled = false;
  }

  return context;
}

/** Draw one moment of a clip. */
export function paint(canvas: HTMLCanvasElement, sprites: readonly Sprite[], shot: Shot): void {
  const context = clear(canvas);

  if (!context) {
    return;
  }

  const rows = shot.height + FLOOR_ROOM;
  const scale = Math.min(canvas.width / shot.width, canvas.height / (rows * ROW_HEIGHT));
  const edge = (canvas.width - shot.width * scale) / 2;

  for (const { picture, left, top, width, height, mirrored } of sprites) {
    const x = Math.round(edge + (left - shot.left) * scale);
    const y = Math.round(canvas.height - (GROUND + FLOOR_ROOM - top) * scale * ROW_HEIGHT);
    const across = Math.round(width * scale);
    const down = Math.round(height * scale * ROW_HEIGHT);

    context.save();
    context.translate(mirrored ? x + across : x, y);
    context.scale(mirrored ? -1 : 1, 1);
    context.drawImage(bitmapOf(picture), 0, 0, across, down);
    context.restore();
  }
}

/** Draw one picture as large as it fits, standing on the bottom edge. */
export function paintPicture(canvas: HTMLCanvasElement, picture: Image): void {
  const context = clear(canvas);

  if (context) {
    const { width, height } = picture;
    const scale = Math.min(canvas.width / width, canvas.height / (height * ROW_HEIGHT));
    const across = width * scale;
    const down = height * ROW_HEIGHT * scale;

    context.drawImage(
      bitmapOf(picture),
      (canvas.width - across) / 2,
      canvas.height - down,
      across,
      down,
    );
  }
}

/** Draw a part of a wide picture so that it fills the canvas. */
export function paintView(canvas: HTMLCanvasElement, picture: Image, from: number): void {
  const context = clear(canvas);

  if (context) {
    const { width, height } = picture;
    const across = (canvas.width / canvas.height) * height * ROW_HEIGHT;
    const left = Math.min(width - across, width * from);

    // Copy only the part shown. A whole street is several screens wide.
    const part = document.createElement('canvas');
    const columns = Math.ceil(across);
    const start = Math.max(0, Math.floor(left));
    const pixels = new Uint8ClampedArray(columns * height * CHANNELS);
    const bytes = picture.rgbaBytes();

    for (let row = 0; row < height; row++) {
      const at = (row * width + start) * CHANNELS;

      pixels.set(bytes.subarray(at, at + columns * CHANNELS), row * columns * CHANNELS);
    }

    part.width = columns;
    part.height = height;
    part.getContext('2d')?.putImageData(new ImageData(pixels, columns, height), 0, 0);
    context.drawImage(part, 0, 0, canvas.width, canvas.height);
  }
}

/** The brawler and whoever he strikes. */
export const FIGHT: Shot = { left: 118, width: 160, height: 132 };
/** The same fight with room for what flies out of it. */
export const RING: Shot = { left: 40, width: 300, height: 150 };
/** The whole street, edge to edge. */
export const STREET: Shot = { left: -4, width: 328, height: 150 };

/** Whose pictures are kept with somebody else's. */
const BORROWED: Readonly<Record<string, string>> = { 'bomb-drop': 'shorty/bomb-' };

/** Whether a picture belongs to this unit rather than to what it throws, says or fights. */
export const isOf =
  (unit: string) =>
  ({ name }: Pick<Sprite, 'name'>): boolean =>
    name.startsWith(BORROWED[unit] ?? `${unit}/`);

/** A little air above the tallest and beside the widest. */
const MARGIN = 6;
/** The smallest are shown larger, but not as large as a grown man. */
const LEAST_HEIGHT = 66;
const LEAST_WIDTH = 60;

/** What most of these stay within. A leap or a flying shoe may leave the picture for a moment. */
function usual(sizes: readonly number[]): number {
  const most = 0.75;

  return [...sizes].sort((a, b) => a - b)[Math.floor(sizes.length * most)] ?? 0;
}

/** Close on one unit wherever it goes, as large as most of its pictures allow. */
export function following(unit: string): (sprites: readonly Sprite[], clip: Clip) => Shot {
  let framed: { readonly clip: Clip; readonly width: number; readonly height: number } | undefined;
  let left = 0;

  return (sprites, clip) => {
    if (framed?.clip !== clip) {
      const own = clip.frames.flatMap((frame) => frame.filter(isOf(unit)));

      framed = {
        clip,
        width: Math.max(LEAST_WIDTH, usual(own.map(({ width }) => width))) + MARGIN,
        height: Math.max(LEAST_HEIGHT, usual(own.map(({ top }) => GROUND - top))) + MARGIN,
      };
    }

    const { width, height } = framed;
    const subject = sprites.find(isOf(unit));

    // While it is out of sight the picture stays where it was.
    if (subject) {
      left = subject.left + (subject.width - width) / 2;
    }

    return { left, width, height };
  };
}

/** Show the frames of a clip in time, over and over. Call the result to stop. */
export function loop(clip: Clip, show: (frame: number) => void, first = 0): () => void {
  const started = performance.now() - first * clip.frameMs;
  let request = requestAnimationFrame(tick);

  function tick(now: number): void {
    show(Math.floor(Math.max(0, now - started) / clip.frameMs) % clip.frames.length);
    request = requestAnimationFrame(tick);
  }

  return () => cancelAnimationFrame(request);
}
