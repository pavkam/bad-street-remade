import { requiredAt } from './game/required.js';
import palette from './game/rendering/compiled-palette.js';
import { PICTURE_SIZE } from './game/rendering/drawing.js';
import type { IndexedBitmap } from './resources.js';

const RGBA_CHANNELS = 4;
/** A pixel is shown this much taller than wide: the picture fills 4:3, as on the DOS display. */
const PIXEL_ASPECT = 1.2;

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

/** The picture as the canvas shows it: every palette index becomes its colour. */
export function decodePicture(
  picture: IndexedBitmap,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  const { width, height } = picture;
  const length = width * height * RGBA_CHANNELS;
  const pixels = reuse?.length === length ? reuse : new Uint8ClampedArray(length);
  // One 32-bit write per pixel. The table holds each colour's four bytes as they lie in memory, so
  // the bytes written are the same whatever the machine's byte order.
  const table = new Uint32Array(COLORS.length);

  for (const [entry, color] of COLORS.entries()) {
    new Uint8Array(table.buffer).set(color, entry * RGBA_CHANNELS);
  }

  const words = new Uint32Array(pixels.buffer, pixels.byteOffset, width * height);

  for (let index = 0; index < words.length; index++) {
    words[index] = requiredAt(table, requiredAt(picture.pixels, index));
  }

  return { width, height, pixels };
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
 * box is the same whatever picture the canvas holds: the publisher splash (twice as many pixels across)
 * fits it too.
 */
export function fitViewport(area: Area, devicePixelRatio: number): ViewportFit {
  const ratio = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const naturalHeight = PICTURE_SIZE.height * PIXEL_ASPECT;
  const scale = Math.max(
    0,
    Math.min((area.width * ratio) / PICTURE_SIZE.width, (area.height * ratio) / naturalHeight),
  );

  return {
    width: Math.round(PICTURE_SIZE.width * scale) / ratio,
    height: Math.round(PICTURE_SIZE.height * scale * PIXEL_ASPECT) / ratio,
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
  present(picture: IndexedBitmap): void {
    const frame = decodePicture(picture, this.frame?.data);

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
