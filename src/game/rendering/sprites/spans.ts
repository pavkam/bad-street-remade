import { Picture } from '../video-format.js';

/** The sprite picture index that draws nothing: no colour of the game has it. */
export const TRANSPARENT = 255;

export interface SpriteSpan {
  leftPixel: number;
  rightPixel: number;
  paletteIndex: number;
}
export interface SpriteSpanLayout {
  bottomLine: number;
  /** Lines each source row covers: props stretch to one, characters to two. */
  rowCount: 1 | 2;
}
export type SpanPainter = (spans: readonly SpriteSpan[], layout: SpriteSpanLayout) => void;

/** The picture line a source row of the sprite fills, counting rows upward from the bottom line. */
export function spanPictureLine(layout: SpriteSpanLayout, row: number): number {
  return Picture.Height - 1 - layout.bottomLine + row;
}
