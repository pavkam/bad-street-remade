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
