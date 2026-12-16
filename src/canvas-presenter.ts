import { requiredAt } from './game/required.js';
import palette from './game/rendering/compiled-palette.js';
import { Ink } from './game/rendering/palette.js';
import { Screen } from './game/rendering/screen.js';
import type { Presentation } from './game/rendering/screen.js';

/** The publisher splash is a monochrome picture twice as wide. */
const SPLASH_WIDTH = Screen.width * 2;
const RGBA_CHANNELS = 4;

interface DisplayFrame {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

const OPAQUE_ALPHA = 255;
const BYTE_BITS = 8;
const CHANNEL_MASK = 255;

/** A packed 0xRRGGBB colour as red, green, blue and an opaque alpha. */
function rgbaOf(packed: number): number[] {
  return [
    (packed >>> (2 * BYTE_BITS)) & CHANNEL_MASK,
    (packed >>> BYTE_BITS) & CHANNEL_MASK,
    packed & CHANNEL_MASK,
    OPAQUE_ALPHA,
  ];
}

const COLORS = palette.colours.map(rgbaOf);

/** Map every palette index of a picture to its colour. */
function paintPicture(
  indices: Uint8Array,
  colors: readonly (readonly number[])[],
  width: number,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  const height = Screen.height;
  const length = width * height * RGBA_CHANNELS;
  const pixels = reuse?.length === length ? reuse : new Uint8ClampedArray(length);
  // One 32-bit write per pixel. The table holds each colour's four bytes as they lie in memory, so
  // the bytes written are the same whatever the machine's byte order.
  const table = new Uint32Array(colors.length);

  for (const [entry, color] of colors.entries()) {
    new Uint8Array(table.buffer).set(color, entry * RGBA_CHANNELS);
  }

  const words = new Uint32Array(pixels.buffer, pixels.byteOffset, width * height);

  for (let index = 0; index < words.length; index++) {
    words[index] = requiredAt(table, requiredAt(indices, index));
  }

  return { width, height, pixels };
}

/** Show the publisher splash: twice as wide, each pixel black or white. */
export function decodeMonochromeFrame(
  indices: Uint8Array,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  return paintPicture(
    indices,
    [requiredAt(COLORS, Ink.black), requiredAt(COLORS, Ink.white)],
    SPLASH_WIDTH,
    reuse,
  );
}

/** Show the game picture: pixels are indices into the palette. */
export function decodePictureFrame(
  indices: Uint8Array,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  return paintPicture(indices, COLORS, Screen.width, reuse);
}

export function decodeVideoFrame(
  indices: Uint8Array,
  presentation: Presentation,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  switch (presentation) {
    case 'picture':
      return decodePictureFrame(indices, reuse);
    case 'splash':
      return decodeMonochromeFrame(indices, reuse);
  }
}

/** An area in CSS pixels. */
export interface Area {
  width: number;
  height: number;
}

/** The size the picture is shown at, in CSS pixels. */
interface ViewportFit {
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

/**
 * Draws the game's picture on the page's canvas: the pixels of each presented frame, and the size
 * the canvas takes in the room its parent gives it (now, and whenever that room or the display's
 * pixel density changes). The listeners end with `signal`.
 */
export class CanvasPresenter {
  private readonly context: CanvasRenderingContext2D;
  private frame: ImageData | undefined;
  private densityQuery: MediaQueryList | undefined;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly signal: AbortSignal,
  ) {
    const context = canvas.getContext('2d', { alpha: false });

    if (!context) {
      throw new Error('Canvas2D unavailable');
    }

    this.context = context;
    this.watchViewport();
  }

  /** Shows a frame the game presented. */
  present(video: Uint8Array, presentation: Presentation): void {
    const frame = decodeVideoFrame(video, presentation, this.frame?.data);

    if (this.canvas.width !== frame.width || this.canvas.height !== frame.height) {
      this.canvas.width = frame.width;
      this.canvas.height = frame.height;
    }

    if (this.frame?.data !== frame.pixels) {
      this.frame = new ImageData(frame.pixels, frame.width, frame.height);
    }

    this.context.imageSmoothingEnabled = false;
    this.context.putImageData(this.frame, 0, 0);
  }

  private watchViewport(): void {
    const stage = this.canvas.parentElement;

    window.addEventListener('resize', this.fitCanvas, { signal: this.signal });
    this.signal.addEventListener('abort', () =>
      this.densityQuery?.removeEventListener('change', this.fitCanvas),
    );

    if (stage && typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(this.fitCanvas);

      observer.observe(stage);
      this.signal.addEventListener('abort', () => observer.disconnect());
    }

    this.fitCanvas();
  }

  /** Show the picture at the largest scale that fits the page's stage (the canvas's parent). */
  private readonly fitCanvas = (): void => {
    const { canvas } = this;
    const stage = canvas.parentElement;

    if (!stage || this.signal.aborted) {
      return;
    }

    const ratio = window.devicePixelRatio || 1;
    const { width, height } = fitViewport(
      { width: stage.clientWidth, height: stage.clientHeight },
      ratio,
    );

    canvas.style.width = `${String(width)}px`;
    canvas.style.height = `${String(height)}px`;
    // A change of display density moves this listener to the new ratio's query.
    this.densityQuery?.removeEventListener('change', this.fitCanvas);
    this.densityQuery =
      typeof matchMedia === 'function'
        ? matchMedia(`(resolution: ${String(ratio)}dppx)`)
        : undefined;
    this.densityQuery?.addEventListener('change', this.fitCanvas);
  };
}
