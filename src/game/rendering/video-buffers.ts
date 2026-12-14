import { CgaLayout } from './video-format.js';

export type GraphicsProfile = 'cga' | 'ega';
export interface VideoBuffers {
  kind: GraphicsProfile;
  work: Uint8Array;
  underlay: Uint8Array;
  video: Uint8Array;
}
export function createVideoBuffers(kind: GraphicsProfile): VideoBuffers {
  // The work layers hold one pixel per entry. The video layer is packed banks for CGA until the
  // presenter takes pixels directly.
  const videoSize = kind === 'ega' ? CgaLayout.WorkspaceBytes * 8 : CgaLayout.WorkspaceBytes;

  return {
    kind,
    work: new Uint8Array(CgaLayout.WorkspaceBytes),
    underlay: new Uint8Array(CgaLayout.WorkspaceBytes),
    video: new Uint8Array(videoSize),
  };
}
