import type { DisplayProfile } from '../game/rendering/video-format.js';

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
  /** The levels played on this street. */
  readonly streetIds: readonly number[];
  readonly width: number;
  readonly height: number;
  readonly opening: PackedPixels;
  /** By checkpoint number; a checkpoint that redraws nothing is null. */
  readonly checkpoints: readonly (CompiledCheckpointPatch | null)[];
}

declare const streetArt: readonly CompiledStreet[];
export default streetArt;
