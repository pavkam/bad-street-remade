/** The game's palette as the build reads it from assets/graphics/palette.json. */
interface CompiledPalette {
  /** The colour of each of the 256 palette indices, as one 0xRRGGBB number. */
  readonly colours: readonly number[];
  /** The index that draws nothing in a picture that has holes. */
  readonly transparent: number;
}

declare const palette: CompiledPalette;

export default palette;
