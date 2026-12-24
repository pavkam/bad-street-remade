import type { Image, Renderer, Size } from './index.js';
import { validateSize } from './validation.js';

// The CPU paints every pixel on every refresh. Let the browser scale the finished picture beyond
// this width, even on a high-density display. At 1600 × 1200 every pixel of the 320 × 200 view
// covers exactly 5 × 6, so the art and the lettering stay even.
const MAX_RENDER_WIDTH = 1600;

/** Render on demand. A resize changes only the displayed size and never advances the game. */
export function browserRenderer(
  canvas: HTMLCanvasElement,
  aspect: Size,
  signal: AbortSignal,
): Renderer {
  if (typeof canvas.getContext !== 'function') {
    throw new TypeError('Renderer needs a canvas with getContext');
  }

  if (typeof signal.aborted !== 'boolean' || typeof signal.addEventListener !== 'function') {
    throw new TypeError('Renderer needs an abort signal');
  }

  validateSize(aspect);

  const context = canvas.getContext('2d', { alpha: false });

  if (!context) {
    throw new Error('Canvas2D unavailable');
  }

  if (typeof context.putImageData !== 'function') {
    throw new TypeError('Canvas context must implement putImageData');
  }

  let resolution: Size | undefined;

  watchViewport(canvas, aspect, signal, (size) => {
    resolution = size;
  });

  let source: Image['pixels'] | undefined;
  let frame: ImageData | undefined;

  return {
    get resolution() {
      return resolution;
    },
    render(image: Image): void {
      const { width, height, pixels } = image;

      // Stills and composed pictures can have the same size but different buffers, or vice versa.
      if (source !== pixels || frame?.width !== width || frame.height !== height) {
        frame = new ImageData(image.rgbaBytes(), width, height);
        source = pixels;
      }

      if (frame.data.byteLength !== pixels.byteLength || pixels.length !== width * height) {
        throw new Error('Canvas frame lost its pixel buffer');
      }

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      context.putImageData(frame, 0, 0);
    },
  };
}

/** Follow the available room and display density until the page releases the canvas. */
function watchViewport(
  canvas: HTMLCanvasElement,
  aspect: Size,
  signal: AbortSignal,
  resize: (size: Size) => void,
): void {
  const stage = canvas.parentElement;

  if (!stage || signal.aborted) {
    return;
  }

  let density: MediaQueryList | undefined;

  const fitCanvas = (): void => {
    if (signal.aborted) {
      return;
    }

    const ratio = window.devicePixelRatio || 1;
    const size = fitViewport(
      { width: stage.clientWidth, height: stage.clientHeight },
      aspect,
      ratio,
    );

    canvas.style.width = `${String(size.width)}px`;
    canvas.style.height = `${String(size.height)}px`;

    if (size.width > 0 && size.height > 0) {
      const width = Math.round(size.width * ratio);

      resize(
        width > MAX_RENDER_WIDTH
          ? {
              width: MAX_RENDER_WIDTH,
              height: Math.round((MAX_RENDER_WIDTH * aspect.height) / aspect.width),
            }
          : { width, height: Math.round(size.height * ratio) },
      );
    }

    density?.removeEventListener('change', fitCanvas);
    density =
      typeof matchMedia === 'function'
        ? matchMedia(`(resolution: ${String(ratio)}dppx)`)
        : undefined;
    density?.addEventListener('change', fitCanvas);
  };

  window.addEventListener('resize', fitCanvas, { signal });
  signal.addEventListener('abort', () => density?.removeEventListener('change', fitCanvas));

  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(fitCanvas);

    observer.observe(stage);
    signal.addEventListener('abort', () => observer.disconnect());
  }

  fitCanvas();
}

/** Fit the display aspect ratio into the available CSS pixels, rounding to device pixels. */
function fitViewport(room: Size, aspect: Size, devicePixelRatio: number): Size {
  const ratio = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const width = Math.max(
    0,
    Math.min(room.width * ratio, (room.height * ratio * aspect.width) / aspect.height),
  );

  return {
    width: Math.round(width) / ratio,
    height: Math.round((width * aspect.height) / aspect.width) / ratio,
  };
}
