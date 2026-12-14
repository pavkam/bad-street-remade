import { Picture } from './video-format.js';

export type GraphicsProfile = 'cga' | 'ega';
/**
 * The layers of a profile's picture, one palette index per entry. `work` holds the street rows as
 * they slide, `underlay` the background cache beside it, and `video` the 320 × 200 picture that
 * is presented.
 */
export interface VideoBuffers {
  kind: GraphicsProfile;
  work: Uint8Array;
  underlay: Uint8Array;
  video: Uint8Array;
}
export function createVideoBuffers(kind: GraphicsProfile): VideoBuffers {
  return {
    kind,
    work: new Uint8Array(Picture.WorkPixels),
    underlay: new Uint8Array(Picture.WorkPixels),
    video: new Uint8Array(Picture.Pixels),
  };
}
