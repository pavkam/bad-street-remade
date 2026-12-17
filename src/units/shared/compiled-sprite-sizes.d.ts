/** A sprite bitmap's width in pixels and its number of rows. */
interface SpriteSize {
  readonly width: number;
  readonly rows: number;
}

/** The size of each sprite bitmap by its path below assets/graphics/sprites. */
declare const spriteSizes: Readonly<Record<string, SpriteSize>>;

export default spriteSizes;
