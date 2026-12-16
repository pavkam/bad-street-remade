import { decodeVideoFrame } from './game/rendering/display.js';
import { fitViewport } from './game/rendering/viewport.js';
import type { Presentation } from './game/rendering/video-format.js';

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

  /** Shows a frame the game presented; none (a null presentation) leaves the picture as it is. */
  present(video: Uint8Array, presentation: Presentation | null): void {
    if (presentation === null) {
      return;
    }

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
      // Exactly 4:3, centred and letterboxed.
      'fit',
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
