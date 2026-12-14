import type { DisplayProfile } from './video-format.js';
import { Picture } from './video-format.js';
import { WORK_BUFFER_PIXELS } from './work-rows.js';

/**
 * The layers of a profile's picture, one palette index per entry. `work` holds the street rows as
 * they slide, `underlay` the background cache beside it, and `video` the 320 × 200 picture that
 * is presented.
 */
export interface VideoBuffers {
  kind: DisplayProfile;
  work: Uint8Array;
  underlay: Uint8Array;
  video: Uint8Array;
}
export function createVideoBuffers(kind: DisplayProfile): VideoBuffers {
  return {
    kind,
    work: new Uint8Array(WORK_BUFFER_PIXELS),
    underlay: new Uint8Array(WORK_BUFFER_PIXELS),
    video: new Uint8Array(Picture.Pixels),
  };
}
