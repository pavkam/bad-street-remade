import { UNITS_PER_COLUMN } from '../world/projection.js';

/**
 * The logical picture: every frame is drawn into one 320 × 200 grid of palette
 * indices, and presenters scale that picture to whatever they have (see `fitViewport` in canvas-presenter.ts).
 *
 * Scene code counts horizontally in columns of `pixelsPerColumn` pixels and vertically in picture lines.
 * World positions are another space again; they reach the picture only through `world/projection.ts`.
 */

const WIDTH = 320;
const HEIGHT = 200;
const PIXELS_PER_COLUMN = 2;
const TILE_SIZE = 8;
/** The status panel across the top; the street scrolls below it. */
const HUD_HEIGHT = 32;

/** The picture's pixels across the given world units: the one factor from the world to the picture. */
export function unitsToPicture(units: number): number {
  return (units * PIXELS_PER_COLUMN) / UNITS_PER_COLUMN;
}

/** What a frame shows: the game picture, or the monochrome publisher splash. */
export type Presentation = 'picture' | 'splash';

export const Screen = {
  width: WIDTH,
  height: HEIGHT,
  /** Pixels in the picture. */
  pixels: WIDTH * HEIGHT,
  /** Picture pixels across one scene column. (World units per column are in world/projection.ts.) */
  pixelsPerColumn: PIXELS_PER_COLUMN,
  /** Square tiles the picture is made of, and the grid they form. */
  tileSize: TILE_SIZE,
  tileColumns: WIDTH / TILE_SIZE,
  tileRows: HEIGHT / TILE_SIZE,
  /** Scene columns across one tile. */
  sceneTileWidth: TILE_SIZE / PIXELS_PER_COLUMN,
  /** The last picture line. */
  lastLine: HEIGHT - 1,
  /**
   * How much taller than wide a pixel of the DOS display appears (320 × 200 shown at 4:3), so
   * integer scaling stretches the picture's height by this factor relative to its width.
   */
  pixelAspect: 1.2,
  /** The status panel fills the lines above this one; the street scrolls below it. */
  panelHeight: HUD_HEIGHT,
};
