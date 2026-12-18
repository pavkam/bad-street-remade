import { type Picture, type Renderer, rgbaBytes, type Size } from './index.js';

/** Render on demand. A resize changes only the displayed size and never advances the game. */
export function browserRenderer(canvas: HTMLCanvasElement, signal: AbortSignal): Renderer {
  if (typeof canvas.getContext !== 'function') {
    throw new TypeError('Renderer needs a canvas with getContext');
  }

  if (typeof signal.aborted !== 'boolean' || typeof signal.addEventListener !== 'function') {
    throw new TypeError('Renderer needs an abort signal');
  }

  const context = canvas.getContext('2d', { alpha: false });

  if (!context) {
    throw new Error('Canvas2D unavailable');
  }

  if (typeof context.putImageData !== 'function') {
    throw new TypeError('Canvas context must implement putImageData');
  }

  watchViewport(canvas, signal);
  let source: Picture['pixels'] | undefined;
  let frame: ImageData | undefined;

  return {
    render(picture: Picture): void {
      const { width, height, pixels } = picture;

      // Stills and composed pictures can have the same size but different buffers, or vice versa.
      if (source !== pixels || frame?.width !== width || frame.height !== height) {
        frame = new ImageData(rgbaBytes(picture), width, height);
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
function watchViewport(canvas: HTMLCanvasElement, signal: AbortSignal): void {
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
    const size = fitViewport({ width: stage.clientWidth, height: stage.clientHeight }, ratio);

    canvas.style.width = `${String(size.width)}px`;
    canvas.style.height = `${String(size.height)}px`;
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

/** The picture is shown in this shape, whatever pixels it has. */
const SHAPE = { width: 4, height: 3 } as const;

/**
 * The size a picture is shown at in `room`, both in CSS pixels, on a display with `devicePixelRatio` device
 * pixels to one: the largest that keeps its shape, rounded to a device pixel.
 */
function fitViewport(room: Size, devicePixelRatio: number): Size {
  const ratio = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const width = Math.max(
    0,
    Math.min(room.width * ratio, (room.height * ratio * SHAPE.width) / SHAPE.height),
  );

  return {
    width: Math.round(width) / ratio,
    height: Math.round((width * SHAPE.height) / SHAPE.width) / ratio,
  };
}
