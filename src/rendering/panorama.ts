import type { Camera } from './camera.js';
import { bitmapOf, createPicture, fillLines, lineStart, SCREEN_COLOURS } from './drawing.js';
import type { Bitmap } from '../rendering/drawing.js';
import { type Layer, Screen, type View } from './screen.js';

/** How wide a street column is in the picture. */
const COLUMN_PIXELS = Screen.toScreen(Screen.STREET_COLUMN_UNITS);
/**
 * The camera can scroll one column past the artwork: Encounter 5 played from the opening earns its
 * second checkpoint after the last drawn column, releases the scroll gate and shows column 233
 * before the end hold applies. The DOS game's EGA frame there (clear-5, stage frame 1560) shows
 * the scenery repeating with a period of 230 columns: its new right-hand column equals artwork
 * column 3. The repeat is a rule of the scroll, not of Encounter 5: every street reads a column at or
 * beyond its art as the column 230 earlier, and none fails. Encounter 5 is the only street whose
 * recorded frame pins the period; no other street's camera has been seen to read past its art, so
 * the same period there is the same rule applied without a frame of its own.
 */
const SCENERY_LOOP_COLUMNS = 230;

/** A street's scenery as one wide picture. */
export class Panorama {
  /** `pixels` holds one colour per pixel, row by row. */
  constructor(
    readonly width: number,
    readonly height: number,
    private readonly pixels: Uint32Array,
  ) {}

  /**
   * Where a world pixel column reads the art: the camera can scroll past the end, and the scenery
   * then repeats `SCENERY_LOOP_COLUMNS` columns earlier (see that rule).
   */
  sourceX(worldX: number): number {
    return worldX >= this.width ? worldX - SCENERY_LOOP_COLUMNS * COLUMN_PIXELS : worldX;
  }

  /** Copies `count` pixels of the art's row `row`, from column `x`, into `target` at `at`. */
  copyRow(row: number, x: number, count: number, target: Uint32Array, at: number): void {
    const start = row * this.width + x;

    target.set(this.pixels.subarray(start, start + count), at);
  }
}

/**
 * A street picture as its file is imported (`import streetPicture from '.../street-1.png'`): its name
 * (the file's), size, the number of each pixel row by row and the colour (0xRRGGBB) of each number.
 */
export interface PanoramaPicture {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;
  readonly colours: readonly number[];
}

/** Street pictures that replace the shipped ones, by the shipped picture's name (a test or tool draws other ones). */
export type Panoramas = ReadonlyMap<string, Panorama>;

const drawn = new WeakMap<PanoramaPicture, Panorama>();

/** The panorama of a picture, shared by every street that draws it. */
export function panoramaOf(picture: PanoramaPicture): Panorama {
  let panorama = drawn.get(picture);

  if (!panorama) {
    const { width, height, pixels, colours } = picture;

    panorama = new Panorama(width, height, bitmapOf(width, height, pixels, colours).pixels);
    drawn.set(picture, panorama);
  }

  return panorama;
}

/** A panorama and the first world column of the checkpoint that shows it. */
interface StreetEntry {
  readonly panorama: Panorama;
  readonly firstColumn: number;
}

/**
 * The street behind everything else, below the status panel: its panorama at the camera's place, or
 * one plain colour while a screen shows no street.
 */
export class StreetScenery implements Layer {
  readonly scrollFactor = 1;
  readonly shakes = true;
  /** The street the screen shows; undefined on a screen without one. */
  entry: StreetEntry | undefined;
  /**
   * What the screen showed before the street (a stage card). The part of a line left of the street's
   * art shows it, and it scrolls out with the street.
   */
  private readonly backdrop = createPicture(Screen.SIZE.width, Screen.SIZE.height);
  /** Whether the picture last drawn showed a street (drawing again does not change it). */
  private streetShown = false;

  constructor(
    /** Pictures drawn in place of the streets' own, by name. */
    private readonly replacements: Panoramas | undefined,
    private readonly camera: Pick<Camera, 'takeScroll'>,
  ) {}

  /**
   * The street whose picture is `name` comes in, `firstColumn` first. Coming onto a screen without a
   * street, what `showing` shows below the panel stays behind it as its backdrop.
   */
  enter(picture: PanoramaPicture, firstColumn: number, showing: Bitmap): void {
    if (!this.streetShown) {
      const first = lineStart(showing, Screen.PANEL_HEIGHT);

      this.backdrop.pixels.set(showing.pixels.subarray(first), first);
    }

    this.entry = {
      panorama: this.replacements?.get(picture.name) ?? panoramaOf(picture),
      firstColumn,
    };
  }

  /** The screen shows no street from here on. */
  leave(): void {
    this.entry = undefined;
  }

  /** Each update: a camera that moved right since the last carries the backdrop one column out. */
  followCamera(): void {
    if (this.camera.takeScroll() && this.entry !== undefined) {
      this.scrollBackdrop();
    }
  }

  draw(picture: Bitmap, view: View): void {
    const { entry } = this;

    if (entry === undefined) {
      fillLines(picture, Screen.PANEL_HEIGHT, picture.height, SCREEN_COLOURS.ground);
    } else {
      this.paint(entry, picture, view);
    }

    this.streetShown = entry !== undefined;
  }

  /** The backdrop moves one street column to the left; the street's art covers what that reveals. */
  private scrollBackdrop(): void {
    const { pixels, width, height } = this.backdrop;

    for (let line = Screen.PANEL_HEIGHT; line < height; line++) {
      const start = lineStart(this.backdrop, line);

      pixels.copyWithin(start, start + COLUMN_PIXELS, start + width);
    }
  }

  /** Each line is the backdrop, then the street's picture over the part of the line that has art. */
  private paint({ panorama, firstColumn }: StreetEntry, picture: Bitmap, view: View): void {
    const viewportLeft = view.scrollUnits;

    for (let line = Screen.PANEL_HEIGHT; line < picture.height; line++) {
      const row = lineStart(picture, line);
      // A shake shows each line the one above it; the lines it uncovers under the panel stay as they are.
      const shown = line - view.shakeRows >= Screen.PANEL_HEIGHT ? line - view.shakeRows : line;
      const backdrop = lineStart(this.backdrop, shown);

      picture.pixels.set(this.backdrop.pixels.subarray(backdrop, backdrop + picture.width), row);
      // Pixels before the entry's first column are not the street's yet.
      let x = Math.min(picture.width, Math.max(0, firstColumn * COLUMN_PIXELS - viewportLeft));

      while (x < picture.width) {
        const sourceX = panorama.sourceX(viewportLeft + x);
        const run = Math.min(picture.width - x, panorama.width - sourceX);

        panorama.copyRow(shown - Screen.PANEL_HEIGHT, sourceX, run, picture.pixels, row + x);
        x += run;
      }
    }
  }
}
