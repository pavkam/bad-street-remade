export interface SpriteSpan {
  leftPixel: number;
  rightPixel: number;
  paletteIndex: number;
}
export interface SpriteSpanLayout {
  bottomLine: number;
  rowCount: number;
}
export type SpanPainter = (spans: readonly SpriteSpan[], layout: SpriteSpanLayout) => void;
