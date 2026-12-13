import type { GraphicsProfile } from '../game/rendering/video-buffers.js';

declare const pilotStreet: {
  readonly levels: readonly number[];
  readonly width: number;
  readonly height: number;
  readonly patch: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly images: Readonly<Record<GraphicsProfile, string>>;
};

export default pilotStreet;
