import { SCREEN_COLORS } from '../rendering/color.js';
import { HUD_HEIGHT } from '../hud/index.js';
import type { Area, Image, Surface } from '../rendering/index.js';
import type { Camera } from './camera.js';
import { StreetColumnUnits, StreetHeight } from '../geometry.js';

/**
 * The camera can scroll one column past the artwork: Encounter 5 played from the opening earns its
 * second checkpoint after the last drawn column, releases the scroll gate and shows column 233
 * before the end hold applies. There the scenery repeats with a period of 230 columns: the new right-hand
 * column equals artwork column 3. The repeat is a rule of the scroll, not of Encounter 5: every street reads a column at or
 * beyond its art as the column 230 earlier, and none fails. Encounter 5 is the only street whose
 * camera is known to read past its art.
 */
const SCENERY_LOOP_COLUMNS = 230;

/** A panorama and the first column of the checkpoint that shows it. */
interface StreetEntry {
  readonly panorama: Image;
  readonly firstColumn: number;
}

/**
 * The street behind the units, below the status panel: its panorama where the camera is, or one plain
 * color while a screen shows no street.
 */
export class StreetScenery {
  private readonly frame: Area = { left: 0, top: HUD_HEIGHT, width: 100, height: 100 - HUD_HEIGHT };
  /** The street the screen shows; undefined on a screen without one. */
  entry: StreetEntry | undefined;

  constructor(
    /** Pictures drawn in place of the streets' own, by name. */
    private readonly replacements: ReadonlyMap<string, Image> | undefined,
    private readonly camera: Pick<Camera, 'view'>,
  ) {}

  /** The street whose picture is `picture` comes in, `firstColumn` first. */
  enter(picture: Image, firstColumn: number): void {
    this.entry = {
      panorama:
        picture.name === undefined ? picture : (this.replacements?.get(picture.name) ?? picture),
      firstColumn,
    };
  }

  /** The screen shows no street from here on. */
  leave(): void {
    this.entry = undefined;
  }

  draw(screen: Surface, outgoing?: Image): void {
    const { entry } = this;
    const { view } = this.camera;
    const surface = screen.view(view, this.frame);

    if (entry === undefined) {
      surface.fill(SCREEN_COLORS.ground);

      return;
    }

    const { panorama, firstColumn } = entry;
    const draw = (left: number, top: number): void => {
      surface.draw(left, top, panorama, { height: StreetHeight });
    };

    // What lies past the end of the street, and what a shake uncovers above it.
    const repeatAt = SCENERY_LOOP_COLUMNS * StreetColumnUnits;

    if (view.left + view.width > repeatAt) {
      draw(repeatAt, view.top);
    }

    if (view.top !== 0) {
      draw(0, view.top);
    }

    draw(0, 0);

    // The previous picture slides out below the fixed HUD as the first column moves left.
    const remaining = firstColumn * StreetColumnUnits - view.left;

    if (remaining > 0) {
      if (outgoing) {
        const left = (remaining / view.width - 1) * 100;

        screen.view(this.frame, this.frame).draw(left, 0, outgoing, { width: 100, height: 100 });
      } else {
        surface.fill(SCREEN_COLORS.ground, { ...view, width: remaining });
      }
    }
  }
}
