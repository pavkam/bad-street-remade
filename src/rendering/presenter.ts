// The picture onto the page: its colours as the canvas's bytes, and the canvas sized to the window.
import { Screen } from './screen.js';
import type { Bitmap } from './drawing.js';

const RGBA_CHANNELS = 4;
/** A pixel is shown this much taller than wide: the picture fills 4:3, as on the DOS display. */
const PIXEL_ASPECT = 1.2;

interface DisplayFrame {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

/** The picture as the canvas shows it: its pixels already hold the canvas's bytes, so they are copied as they are. */
export function decodePicture(
  picture: Bitmap,
  reuse?: Uint8ClampedArray<ArrayBuffer>,
): DisplayFrame {
  const { width, height } = picture;
  const length = width * height * RGBA_CHANNELS;
  const pixels = reuse?.length === length ? reuse : new Uint8ClampedArray(length);

  new Uint32Array(pixels.buffer, pixels.byteOffset, width * height).set(picture.pixels);

  return { width, height, pixels };
}

/** An area in CSS pixels. */
interface Area {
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
  const naturalHeight = Screen.SIZE.height * PIXEL_ASPECT;
  const scale = Math.max(
    0,
    Math.min((area.width * ratio) / Screen.SIZE.width, (area.height * ratio) / naturalHeight),
  );

  return {
    width: Math.round(Screen.SIZE.width * scale) / ratio,
    height: Math.round(Screen.SIZE.height * scale * PIXEL_ASPECT) / ratio,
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
  present(picture: Bitmap): void {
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
