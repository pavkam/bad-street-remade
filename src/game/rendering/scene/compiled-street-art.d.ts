/** A picture's palette indices, row by row, as base64 text of runs: a byte of index, a byte of count. */
type PackedPixels = string;

/** The rectangle of the street a restart point redraws over its opening panorama. */
interface CompiledPatch {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly pixels: PackedPixels;
}

export interface CompiledStreet {
  /** The picture's name: its manifest's file name, which a street's scenery names. */
  readonly name: string;
  /** The world column the manifest says the end gate holds at, and where each checkpoint opens. */
  readonly width: number;
  readonly height: number;
  readonly opening: PackedPixels;
  /** By the name of the manifest entry that redraws it. */
  readonly patches: Readonly<Record<string, CompiledPatch>>;
}

declare const streetArt: readonly CompiledStreet[];
export default streetArt;
