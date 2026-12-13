import { byte, word } from '../game/arithmetic.js';

export interface MemoryWrite { address: number; width: 1 | 2; value: number }

/** Shared bytes preserve DOS aliases. This is storage, not an executable emulator. */
export class Memory {
  readonly bytes = new Uint8Array(1 << 20);
  onWrite: ((write: MemoryWrite) => void) | undefined;
  onRead: ((address: number, width: 1 | 2) => void) | undefined;
  address(segment: number, offset: number): number { return ((word(segment) << 4) + word(offset)) & 0xfffff; }
  read8(segment: number, offset: number): number { const address = this.address(segment, offset); this.onRead?.(address, 1); return this.bytes[address]!; }
  read16(segment: number, offset: number): number {
    const address = this.address(segment, offset);
    this.onRead?.(address, 2);
    return this.bytes[address]! | (this.bytes[(address + 1) & 0xfffff]! << 8);
  }
  write8(segment: number, offset: number, value: number): void {
    const address = this.address(segment, offset);
    this.bytes[address] = byte(value); this.onWrite?.({ address, width: 1, value: byte(value) });
  }
  write16(segment: number, offset: number, value: number): void {
    const address = this.address(segment, offset); value = word(value);
    this.bytes[address] = byte(value); this.bytes[(address + 1) & 0xfffff] = value >> 8;
    this.onWrite?.({ address, width: 2, value });
  }
  /** Loads original table/data bytes and DOS segment relocations; does not execute code. */
  loadModule(executable: Uint8Array, segment = 0x1000): void {
    const header = new DataView(executable.buffer, executable.byteOffset, executable.byteLength);
    if (header.getUint16(0, true) !== 0x5a4d) throw new Error('Expected original MZ executable');
    const start = header.getUint16(8, true) * 16;
    this.bytes.set(executable.subarray(start), word(segment) << 4);
    const count = header.getUint16(6, true), table = header.getUint16(0x18, true);
    for (let i = 0; i < count; i++) {
      const offset = header.getUint16(table + i * 4, true), relativeSegment = header.getUint16(table + i * 4 + 2, true);
      const targetSegment = word(segment + relativeSegment);
      this.write16(targetSegment, offset, this.read16(targetSegment, offset) + segment);
    }
  }
}
