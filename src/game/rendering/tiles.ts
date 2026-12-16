import type { SceneRenderer } from './scene/renderer.js';

/** What drawing tiles needs of the game: the two tile layers. */
export interface TileContext {
  readonly renderer: Pick<SceneRenderer, 'hudShown' | 'backdrop'>;
  /** Marks a rectangle of tiles for redraw at the next scene frame. */
  readonly invalidateTiles: InvalidateTiles;
}

export interface TileRectangle {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
export type InvalidateTiles = (rectangle: TileRectangle) => void;
