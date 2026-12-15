import type { DisplayProfile } from '../video-format.js';

/** A picture's palette indices, row by row, as gzip-compressed base64 text, for each profile. */
type PackedPixels = Readonly<Record<DisplayProfile, string>>;

/** The rectangle of the street a checkpoint redraws over its opening panorama. */
interface CompiledCheckpointPatch {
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
  readonly endColumn: number;
  readonly firstColumns: readonly number[];
  readonly width: number;
  readonly height: number;
  readonly opening: PackedPixels;
  /** By checkpoint number; a checkpoint that redraws nothing is null. */
  readonly checkpoints: readonly (CompiledCheckpointPatch | null)[];
}

declare const streetArt: readonly CompiledStreet[];
export default streetArt;
