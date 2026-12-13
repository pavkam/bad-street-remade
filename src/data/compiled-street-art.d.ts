import type { GraphicsProfile } from '../game/rendering/video-buffers.js';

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
  readonly images: Readonly<Record<GraphicsProfile, string>>;
}

declare const streetArt: readonly CompiledStreet[];
export default streetArt;
