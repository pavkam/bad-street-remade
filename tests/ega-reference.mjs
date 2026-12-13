/** Test-only EGA bus: original instructions exercise independent plane/latch semantics. */
import { DosBios } from '../.analysis/abi-reference/dist/platform/dos-bios.js';

export class EgaBus {
  planes = Array.from({ length: 4 }, () => new Uint8Array(65536));
  latches = new Uint8Array(4);
  graphics = new Uint8Array(9);
  sequencer = new Uint8Array(5);
  graphicsIndex = 0;
  sequencerIndex = 0;
  palette = new Uint8Array(16);

  constructor() {
    this.graphics[8] = 255;
    this.sequencer[2] = 15;
  }

  clear() {
    for (const plane of this.planes) {
      plane.fill(0);
    }
  }

  attach(memory) {
    const read8 = memory.read8.bind(memory);
    const read16 = memory.read16.bind(memory);
    const write8 = memory.write8.bind(memory);
    const write16 = memory.write16.bind(memory);
    const isVideo = (segment, offset) => {
      const address = memory.address(segment, offset);

      return address >= 0xa0000 && address < 0xb0000;
    };

    memory.read8 = (segment, offset) =>
      isVideo(segment, offset)
        ? this.read(memory.address(segment, offset) - 0xa0000)
        : read8(segment, offset);
    memory.read16 = (segment, offset) =>
      isVideo(segment, offset)
        ? this.read(memory.address(segment, offset) - 0xa0000) |
          (this.read(memory.address(segment, offset) + 1 - 0xa0000) << 8)
        : read16(segment, offset);
    memory.write8 = (segment, offset, value) => {
      if (isVideo(segment, offset)) {
        this.write(memory.address(segment, offset) - 0xa0000, value);
      } else {
        write8(segment, offset, value);
      }
    };

    memory.write16 = (segment, offset, value) => {
      if (isVideo(segment, offset)) {
        this.write(memory.address(segment, offset) - 0xa0000, value & 255);
        this.write(memory.address(segment, offset) + 1 - 0xa0000, value >>> 8);
      } else {
        write16(segment, offset, value);
      }
    };
  }

  read(offset) {
    for (let plane = 0; plane < 4; plane++) {
      this.latches[plane] = this.planes[plane][offset & 65535];
    }

    return this.latches[this.graphics[4] & 3];
  }

  write(offset, input) {
    const mode = this.graphics[5] & 3;
    const mask = this.graphics[8];
    const rotate = this.graphics[3] & 7;
    const rotated = ((input >>> rotate) | (input << (8 - rotate))) & 255;

    for (let plane = 0; plane < 4; plane++) {
      if (!(this.sequencer[2] & (1 << plane))) {
        continue;
      }

      if (mode === 1) {
        this.planes[plane][offset & 65535] = this.latches[plane];
        continue;
      }

      let value =
        mode === 2
          ? input & (1 << plane)
            ? 255
            : 0
          : this.graphics[1] & (1 << plane)
            ? this.graphics[0] & (1 << plane)
              ? 255
              : 0
            : rotated;
      const operation = (this.graphics[3] >>> 3) & 3;

      if (operation === 1) {
        value &= this.latches[plane];
      }

      if (operation === 2) {
        value |= this.latches[plane];
      }

      if (operation === 3) {
        value ^= this.latches[plane];
      }

      this.planes[plane][offset & 65535] = (value & mask) | (this.latches[plane] & ~mask);
    }
  }

  port(port, width, value) {
    if (width === 2) {
      this.port(port, 1, value & 255);
      this.port(port + 1, 1, value >>> 8);

      return;
    }

    if (port === 0x3ce) {
      this.graphicsIndex = value;
    }

    if (port === 0x3cf) {
      this.graphics[this.graphicsIndex] = value;
    }

    if (port === 0x3c4) {
      this.sequencerIndex = value;
    }

    if (port === 0x3c5) {
      this.sequencer[this.sequencerIndex] = value;
    }
  }

  pixels(start, bytes) {
    const pixels = new Uint8Array(bytes * 8);

    for (let offset = 0; offset < bytes; offset++) {
      for (let pixel = 0; pixel < 8; pixel++) {
        let color = 0;

        for (let plane = 0; plane < 4; plane++) {
          if (this.planes[plane][(start + offset) & 65535] & (128 >>> pixel)) {
            color |= 1 << plane;
          }
        }

        pixels[offset * 8 + pixel] = color;
      }
    }

    return pixels;
  }

  seedPixels(start, pixels) {
    for (let offset = 0; offset < pixels.length / 8; offset++) {
      for (let plane = 0; plane < 4; plane++) {
        let value = 0;

        for (let pixel = 0; pixel < 8; pixel++) {
          if (pixels[offset * 8 + pixel] & (1 << plane)) {
            value |= 128 >>> pixel;
          }
        }

        this.planes[plane][(start + offset) & 65535] = value;
      }
    }
  }
}

export class EgaBios extends DosBios {
  constructor(assets, bus) {
    super(assets, 'deterministic');
    this.bus = bus;
  }

  writePort(port, width, value) {
    this.bus.port(port, width, value);
    super.writePort(port, width, value);
  }

  interrupt(number, game) {
    const r = game.registers;

    if (number === 0x10 && r.ah === 0x12 && r.bl === 0x10) {
      r.bh = 0;
      r.bl = 3;

      return;
    }

    if (number === 0x10 && r.ah === 0x10 && r.al === 0) {
      this.bus.palette[r.bl & 15] = r.bh;

      return;
    }

    if (number === 0x10 && r.ah === 0 && r.al === 13) {
      this.bus.clear();
    }

    super.interrupt(number, game);
  }
}
