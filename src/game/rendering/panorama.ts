import { STREET_COLUMN_UNITS } from '../playfield/coordinates.js';
import type { StreetCamera } from '../streets/street-camera.js';
import { createPicture, fillLines, lineStart, PICTURE_SIZE, unitsToPicture } from './drawing.js';
import { GameParameters } from '../parameters.js';
import { PANEL_HEIGHT } from '../ui/hud-layout.js';
import type { IndexedBitmap } from '../../resources.js';
import type { Layer } from './renderer.js';

/** A rectangle of a panorama that a restart point redraws. */
interface PicturePatch {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;
}

/** How wide a street column is in the picture. */
const COLUMN_PIXELS = unitsToPicture(STREET_COLUMN_UNITS);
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

/** The street's scenery as one wide picture: its opening art, optionally with a patch redrawn over it. */
export class Panorama {
  /** `opening` holds one visible palette index per pixel, row by row. */
  constructor(
    readonly width: number,
    readonly height: number,
    private readonly opening: Uint8Array,
    private readonly patch?: PicturePatch,
  ) {}

  /**
   * Where a world pixel column reads the art: the camera can scroll past the end, and the scenery
   * then repeats `SCENERY_LOOP_COLUMNS` columns earlier (see that rule).
   */
  sourceX(worldX: number): number {
    return worldX >= this.width ? worldX - SCENERY_LOOP_COLUMNS * COLUMN_PIXELS : worldX;
  }

  /** Copies `count` pixels of the art's row `row`, from column `x`, into `target` at `at`. */
  copyRow(row: number, x: number, count: number, target: Uint8Array, at: number): void {
    const start = row * this.width + x;
    const { patch } = this;

    target.set(this.opening.subarray(start, start + count), at);

    if (patch && row >= patch.y && row < patch.y + patch.height) {
      const from = Math.max(x, patch.x);
      const to = Math.min(x + count, patch.x + patch.width);

      if (from < to) {
        const patchStart = (row - patch.y) * patch.width + from - patch.x;

        target.set(patch.pixels.subarray(patchStart, patchStart + to - from), at + from - x);
      }
    }
  }
}

/** What a street picture shows: its opening, and each patched restart point's picture by the patch's name. */
export interface StreetPictures {
  readonly opening: Panorama;
  readonly patched: ReadonlyMap<string, Panorama>;
}

/** The pictures of every street picture, by its name: what the build decoded (`GameArtwork.panoramas`). */
export type Panoramas = ReadonlyMap<string, StreetPictures>;

/**
 * The panorama named `name` among `panoramas`: its opening, or with the redrawn patch `patch` over
 * it. Shared by every street that draws it. A name or a patch it does not have is an error.
 */
export function panoramaOf(panoramas: Panoramas, name: string, patch?: string): Panorama {
  const found = panoramas.get(name);
  const panorama = patch === undefined ? found?.opening : found?.patched.get(patch);

  if (!panorama) {
    throw new RangeError(
      patch === undefined ? `No panorama '${name}'` : `Panorama '${name}' has no patch '${patch}'`,
    );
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
  /** The street the screen shows; undefined on a screen without one. */
  entry: StreetEntry | undefined;
  /**
   * What the screen showed before the street (a stage card). The part of a line left of the street's
   * art shows it, and it scrolls out with the street.
   */
  private readonly backdrop = createPicture(PICTURE_SIZE.width, PICTURE_SIZE.height);
  /** Whether the last frame showed a street. */
  private streetShown = false;

  constructor(
    /** The street pictures; a game without them can play but not show a street. */
    private readonly panoramas: Panoramas | undefined,
    private readonly camera: Pick<StreetCamera, 'takeScroll' | 'viewportLeftUnits'>,
  ) {}

  /** The street whose picture is `name` (with its patch `patch`) comes in, `firstColumn` first. */
  enter(name: string, patch: string | undefined, firstColumn: number): void {
    if (!this.panoramas) {
      throw new RangeError('This game was built without street pictures');
    }

    this.entry = { panorama: panoramaOf(this.panoramas, name, patch), firstColumn };
  }

  /** The screen shows no street from here on. */
  leave(): void {
    this.entry = undefined;
  }

  draw(picture: IndexedBitmap): void {
    const scrolled = this.camera.takeScroll();
    const { entry } = this;

    if (entry === undefined) {
      fillLines(picture, PANEL_HEIGHT, picture.height, GameParameters.colours.ground);
    } else {
      if (!this.streetShown) {
        this.keepBackdrop(picture);
      }

      if (scrolled) {
        this.scrollBackdrop();
      }

      this.paint(entry, picture);
    }

    this.streetShown = entry !== undefined;
  }

  /** The street's first frame: the picture still holds the screen before it, which becomes the backdrop. */
  private keepBackdrop(picture: IndexedBitmap): void {
    const first = lineStart(picture, PANEL_HEIGHT);

    this.backdrop.pixels.set(picture.pixels.subarray(first), first);
  }

  /** The backdrop moves one street column to the left; the street's art covers what that reveals. */
  private scrollBackdrop(): void {
    const { pixels, width, height } = this.backdrop;

    for (let line = PANEL_HEIGHT; line < height; line++) {
      const start = lineStart(this.backdrop, line);

      pixels.copyWithin(start, start + COLUMN_PIXELS, start + width);
    }
  }

  /** Each line is the backdrop, then the street's picture over the part of the line that has art. */
  private paint({ panorama, firstColumn }: StreetEntry, picture: IndexedBitmap): void {
    const viewportLeft = this.camera.viewportLeftUnits;
    const streetStart = lineStart(picture, PANEL_HEIGHT);

    picture.pixels.set(this.backdrop.pixels.subarray(streetStart), streetStart);

    for (let line = PANEL_HEIGHT; line < picture.height; line++) {
      const row = lineStart(picture, line);
      // Pixels before the entry's first column are not the street's yet.
      let x = Math.min(picture.width, Math.max(0, firstColumn * COLUMN_PIXELS - viewportLeft));

      while (x < picture.width) {
        const sourceX = panorama.sourceX(viewportLeft + x);
        const run = Math.min(picture.width - x, panorama.width - sourceX);

        panorama.copyRow(line - PANEL_HEIGHT, sourceX, run, picture.pixels, row + x);
        x += run;
      }
    }
  }
}
