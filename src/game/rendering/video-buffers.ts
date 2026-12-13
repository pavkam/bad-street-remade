import { CgaLayout } from './video-format.js';

export type GraphicsProfile = 'cga' | 'ega';
export interface VideoBuffers {
  kind: GraphicsProfile;
  work: Uint8Array;
  underlay: Uint8Array;
  video: Uint8Array;
}
export function createVideoBuffers(kind: GraphicsProfile): VideoBuffers {
  const size = kind === 'ega' ? CgaLayout.WorkspaceBytes * 8 : CgaLayout.WorkspaceBytes;

  return {
    kind,
    work: new Uint8Array(size),
    underlay: new Uint8Array(size),
    video: new Uint8Array(size),
  };
}
