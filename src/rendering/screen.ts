// The screen: one picture and the layers drawn into it, back to front, through one camera. The model
// most 2D engines use: a layer has a scroll factor (0 stays put, 1 moves with the street) and says
// whether a shake moves it; the camera gives the street's scroll and the shake's offset.
import { type Bitmap, createPicture } from './drawing.js';
import type { Camera } from './camera.js';
import type { Panoramas } from './panorama.js';

/** What one layer sees of the camera this frame. */
export interface View {
  /** How far the street has scrolled, in world units, times the layer's scroll factor. */
  readonly scrollUnits: number;
  /** How many lines a shake moves the layer down; 0 when it is still. */
  readonly shakeRows: number;
}

/**
 * One of the things the screen shows. It draws into the picture over the layers before it, from its
 * own values and the view alone: drawing it twice gives the same picture.
 */
export interface Layer {
  /** 0: fixed on the screen; 1: moves with the street. */
  readonly scrollFactor: number;
  /** Whether a shake moves it. */
  readonly shakes: boolean;
  draw(picture: Bitmap, view: View): void;
}

/** Where a run of text starts, counted in text cells from the screen's upper left. */
export interface TextPlace {
  readonly column: number;
  readonly row: number;
}

/** A text cell (one glyph of the font) is this many lines high and pixels wide. */
const CELL = 8;
/** The screen holds this many text cells: the picture is as large as they are. */
const TEXT_GRID = { columns: 40, rows: 25 } as const;
/** The status panel has three rows of cells (the turn marker and clock, the score and stamina, the lives). */
const PANEL_ROWS = 3;
/** World units across one scene column, what the picture is drawn in. */
const SCENE_COLUMN_UNITS = 2;
/** A scene column is this many pixels of the picture wide (a sprite's pixel is two). */
const SCENE_COLUMN_PIXELS = 2;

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

/**
 * The game's picture and its layers, and every measure of the screen: its size, its cells and text
 * grid, the panel's rows and the street's below them, and how world units reach the screen. Rules
 * speak in world units and ask the screen for its own.
 */
export class Screen {
  /** A text cell is this many lines high and pixels wide. */
  static readonly CELL = CELL;
  /** The screen's text cells across and down. */
  static readonly TEXT_GRID = TEXT_GRID;
  /** The picture's size; the page shows it larger (`fitViewport` in presenter.ts). */
  static readonly SIZE = {
    width: TEXT_GRID.columns * CELL,
    height: TEXT_GRID.rows * CELL,
  } as const;

  /** The status panel's rows of cells. */
  static readonly PANEL_ROWS = PANEL_ROWS;
  /** The panel's rows and one empty row under them: the street begins this many lines from the top. */
  static readonly PANEL_HEIGHT = (PANEL_ROWS + 1) * CELL;
  /** World units across one scene column. */
  static readonly SCENE_COLUMN_UNITS = SCENE_COLUMN_UNITS;
  /** World units across one street column: the camera scrolls whole columns of scenery. */
  static readonly STREET_COLUMN_UNITS = 8;

  /** The picture's pixels across the given world units: the one factor from the world to the screen. */
  static toScreen(units: number): number {
    return (units * SCENE_COLUMN_PIXELS) / SCENE_COLUMN_UNITS;
  }

  /** The cell `count` cells to the right of `place` (to the left for a negative count). */
  static along(place: TextPlace, count: number): TextPlace {
    return { column: place.column + count, row: place.row };
  }

  /** The column that centres `cells` cells, rounding a half cell to the right. */
  static centred(cells: number): number {
    return Math.ceil((TEXT_GRID.columns - cells) / 2);
  }

  /** The picture as it was last drawn. */
  readonly picture = createPicture(Screen.SIZE.width, Screen.SIZE.height);
  /** `layers` go from the back to the front. */
  constructor(
    private readonly camera: Pick<Camera, 'viewportLeftUnits' | 'shakeRows'>,
    private readonly layers: readonly Layer[],
  ) {}

  /** Draws every layer, whole and in order. */
  draw(): void {
    for (const layer of this.layers) {
      layer.draw(this.picture, {
        scrollUnits: layer.scrollFactor * this.camera.viewportLeftUnits,
        shakeRows: layer.shakes ? this.camera.shakeRows : 0,
      });
    }
  }
}
