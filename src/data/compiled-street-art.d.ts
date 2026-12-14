import type { DisplayProfile } from '../game/rendering/video-format.js';

interface Patch {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface CompiledStreet {
  readonly levels: readonly number[];
  readonly width: number;
  readonly height: number;
  readonly patches: readonly (Patch | null)[];
  readonly images: Readonly<Record<DisplayProfile, string>>;
}

declare const streetArt: readonly CompiledStreet[];
export default streetArt;
