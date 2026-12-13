const PACKED_DATA_BYTES=65536;
import {
  BITS_PER_BYTE,
  BYTE_MASK,
  requiredAt,
  WORD_MASK,
} from '../game/encoding.js';

export class OriginalAssetImage {
  private readonly encoded: Uint8Array;
  private readonly bindings = new Map<
    number,
    {
      read(): number;
      write(value: number): void;
    }
  >();

  get bytes(): Uint8Array {
    for (const [offset, binding] of this.bindings) {
      this.encoded[offset] = binding.read() & BYTE_MASK;
    }

    for (const buffer of this.buffers) {
      this.encoded.set(buffer.values, buffer.offset);
    }

    return this.encoded;
  }

  private readonly buffers: {
    offset: number;
    values: Uint8Array;
  }[] = [];

  bindBuffer(offset: number, values: Uint8Array): void {
    this.buffers.push({ offset, values });
  }

  replaceBytes(bytes: Uint8Array): void {
    this.encoded.fill(0);
    this.encoded.set(bytes.subarray(0, PACKED_DATA_BYTES));

    for (const [offset, binding] of this.bindings) {
      binding.write(requiredAt(this.encoded, offset));
    }

    for (const buffer of this.buffers) {
      buffer.values.set(this.encoded.subarray(buffer.offset, buffer.offset + buffer.values.length));
    }
  }

  fill(value: number, start = 0, end = PACKED_DATA_BYTES): void {
    for (let offset = start; offset < end; offset++) {
      this.writeByte(offset, value);
    }
  }

  bind(offset: number, read: () => number, write: (value: number) => void, size: number): void {
    if (size === 1) {
      this.bindings.set(offset, { read, write });

      return;
    }

    this.bindings.set(offset, {
      read: () => read() & BYTE_MASK,
      write: (value) => write((read() & 65280) | value),
    });
    this.bindings.set(offset + 1, {
      read: () => read() >>> BITS_PER_BYTE,
      write: (value) => write((read() & BYTE_MASK) | (value << BITS_PER_BYTE)),
    });
  }

  importBytes(offset: number, bytes: Uint8Array): void {
    for (let index = 0; index < bytes.length; index++) {
      this.writeByte(offset + index, requiredAt(bytes, index));
    }
  }

  constructor(originalData?: Uint8Array) {
    this.encoded = new Uint8Array(PACKED_DATA_BYTES);

    if (originalData) {
      this.encoded.set(originalData.subarray(0, this.encoded.length));
    }
  }

  /** The executable clears this shared startup workspace before establishing a session. */
  resetSessionWorkspace(): void {
    this.fill(0, 0x7540, 0x7631);
  }

  /** Instruments embed a mutable volume nibble in their original definition format. */
  updateInstrumentVolume(definition: number, volume: number): void {
    this.writeByte(definition + 16, (this.readByte(definition + 16) & 240) | (volume & 15));
  }

  /** The original byte-index search can read beyond its seven columns into adjacent data. */
  readPastColumnStatus(slot: number): number {
    return this.readByte(0x7705 + slot);
  }

  readByte(offset: number): number {
    const address = offset & WORD_MASK;
    const binding = this.bindings.get(address);

    if (binding) {
      return binding.read();
    }

    for (const buffer of this.buffers) {
      if (address >= buffer.offset && address < buffer.offset + buffer.values.length) {
        return requiredAt(buffer.values, address - buffer.offset);
      }
    }

    return requiredAt(this.encoded, address);
  }

  readWord(offset: number): number {
    return this.readByte(offset) | (this.readByte(offset + 1) << BITS_PER_BYTE);
  }

  writeByte(offset: number, value: number): void {
    const address = offset & WORD_MASK;
    const binding = this.bindings.get(address);

    if (binding) {
      binding.write(value & BYTE_MASK);

      return;
    }

    for (const buffer of this.buffers) {
      if (address >= buffer.offset && address < buffer.offset + buffer.values.length) {
        buffer.values[address - buffer.offset] = value & BYTE_MASK;

        return;
      }
    }

    this.encoded[address] = value & BYTE_MASK;
  }

  writeWord(offset: number, value: number): void {
    this.writeByte(offset, value);
    this.writeByte(offset + 1, value >>> BITS_PER_BYTE);
  }
}
