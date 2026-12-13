import type { Memory } from './memory.js';

/** B800 access shares the same bytes as game memory; no assumed text/pixel layout. */
export class VideoMemory {
  constructor(readonly memory: Memory, readonly segment = 0xb800) {}
  readByte(offset: number): number { return this.memory.read8(this.segment, offset); }
  readWord(offset: number): number { return this.memory.read16(this.segment, offset); }
  writeByte(offset: number, value: number): void { this.memory.write8(this.segment, offset, value); }
  writeWord(offset: number, value: number): void { this.memory.write16(this.segment, offset, value); }
}

/** Filled by the recovered video backend; Canvas must display its decoded buffer. */
export interface CanvasVideoBackend {
  present(video: VideoMemory, context: CanvasRenderingContext2D): void;
}
