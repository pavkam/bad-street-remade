import { SCREEN_COLOURS } from '../artwork/colours.js';
import { PANEL } from '../hud/layout.js';
import type { Area, Layer, Picture, Surface } from '../rendering/index.js';
import { type Camera, STREET_COLUMN_UNITS, STREET_HEIGHT } from './camera.js';
import { panoramaOf, type PanoramaPicture } from './panorama.js';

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

/** A panorama and the first column of the checkpoint that shows it. */
interface StreetEntry {
  readonly panorama: Picture;
  readonly firstColumn: number;
}

/**
 * The street behind the units, below the status panel: its panorama where the camera is, or one plain
 * colour while a screen shows no street.
 */
export class StreetScenery implements Layer {
  readonly frame: Area = { left: 0, top: PANEL.height, width: 100, height: 100 - PANEL.height };
  /** The street the screen shows; undefined on a screen without one. */
  entry: StreetEntry | undefined;

  constructor(
    /** Pictures drawn in place of the streets' own, by name. */
    private readonly replacements: ReadonlyMap<string, Picture> | undefined,
    private readonly camera: Pick<Camera, 'view'>,
  ) {}

  get view(): Area {
    return this.camera.view;
  }

  /** The street whose picture is `picture` comes in, `firstColumn` first. */
  enter(picture: PanoramaPicture, firstColumn: number): void {
    this.entry = {
      panorama: this.replacements?.get(picture.name) ?? panoramaOf(picture),
      firstColumn,
    };
  }

  /** The screen shows no street from here on. */
  leave(): void {
    this.entry = undefined;
  }

  draw(surface: Surface): void {
    const { entry, view } = this;

    if (entry === undefined) {
      surface.fill(SCREEN_COLOURS.ground);

      return;
    }

    const { panorama, firstColumn } = entry;
    const draw = (left: number, top: number): void => {
      surface.picture(panorama, { left, top, height: STREET_HEIGHT });
    };

    // What lies past the end of the street, and what a shake uncovers above it.
    draw(SCENERY_LOOP_COLUMNS * STREET_COLUMN_UNITS, view.top);
    draw(0, view.top);
    draw(0, 0);

    // What lies before the first column is not the street's yet.
    surface.fill(SCREEN_COLOURS.ground, {
      ...view,
      width: Math.max(0, firstColumn * STREET_COLUMN_UNITS - view.left),
    });
  }
}
