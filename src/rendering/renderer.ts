import { type Bitmap, createPicture, lineStart, PICTURE_SIZE, writeText } from './drawing.js';
import type { Panoramas } from './panorama.js';
import { GameParameters } from '../parameters.js';
import { PANEL_HEIGHT } from '../hud/hud.js';
import type { ScreenLine } from './font.js';

/** The rows the frame shake displaces. */
const SHAKE_ROWS = 4;

/** One of the things the screen shows. It draws into the picture, over what the layers before it drew. */
export interface Layer {
  draw(picture: Bitmap): void;
}

/** Shared character, interface and sprite pictures in their visible pixel order. */
export interface GameArtwork {
  /** One 8 × 8 picture per font tile code. */
  glyphs: readonly Bitmap[];
  splash: Bitmap;
  title: Bitmap;
  /** Every pose's picture, by the pose's image name (`player/walk-wide`). */
  sprites: ReadonlyMap<string, Bitmap>;
  /** The status panel's bar pieces, by name (`HudPicture`). */
  hud: ReadonlyMap<string, Bitmap>;
  /** Every street picture, by its name (`assets/graphics/panoramas`). */
  panoramas: Panoramas;
}

/** Draws the game's picture: every layer, whole and in order, each frame. */
export class Renderer {
  /** The picture as it was last drawn. */
  readonly picture = createPicture(PICTURE_SIZE.width, PICTURE_SIZE.height);
  /** The rows a shake pushed off the bottom of the picture. */
  private shaken = new Uint32Array(0);

  /** `layers` go from the back to the front. */
  constructor(private readonly layers: readonly Layer[]) {}

  /** Draws one frame. Call it once a frame: a layer may take what happened since the last one. */
  render(): void {
    for (const layer of this.layers) {
      layer.draw(this.picture);
    }
  }

  /**
   * Shake the frame: the rows below the status panel, with all that is drawn there, are shown shifted
   * down until `endShake`. When to shake and for how long belong to the frame loop (`BadstrGame` in game.ts).
   */
  beginShake(): void {
    const { picture } = this;
    const street = lineStart(picture, PANEL_HEIGHT);
    const bottom = lineStart(picture, picture.height - SHAKE_ROWS);

    this.shaken = picture.pixels.slice(bottom);
    picture.pixels.copyWithin(street + lineStart(picture, SHAKE_ROWS), street, bottom);
  }

  /** Put the rows back where they were before the shake. */
  endShake(): void {
    const { picture } = this;
    const street = lineStart(picture, PANEL_HEIGHT);

    picture.pixels.copyWithin(street, street + lineStart(picture, SHAKE_ROWS));
    picture.pixels.set(this.shaken, lineStart(picture, picture.height - SHAKE_ROWS));
  }
}

/** The text a screen shows (the menu, a stage card, the high scores, the stage-complete banner). */
export class TextLayer implements Layer {
  /** The lines in the order they were shown, each in its colour; drawn every frame until `clear`. */
  readonly lines: (ScreenLine & { readonly colour: number })[] = [];

  constructor(private readonly glyphs: readonly Bitmap[]) {}

  /** Shows `lines` too, in `colour`, except a line that has its own. */
  show(lines: readonly ScreenLine[], colour: number): void {
    for (const line of lines) {
      this.lines.push({ ...line, colour: line.colour ?? colour });
    }
  }

  clear(): void {
    this.lines.length = 0;
  }

  draw(picture: Bitmap): void {
    for (const { column, row, text, colour } of this.lines) {
      writeText(
        picture,
        this.glyphs,
        text,
        { column, row },
        { foreground: colour, background: GameParameters.colours.ground },
      );
    }
  }
}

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
