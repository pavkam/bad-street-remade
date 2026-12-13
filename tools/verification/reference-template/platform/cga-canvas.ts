import type { Memory } from './memory.js';
import type { DosBios } from './dos-bios.js';

/** Original CGA banks:80 bytes/line, odd lines at2000h. Mode6 is one bit/pixel. */
export function decodeCgaFrame(memory: Memory, mode: number, palette: number, background: number): { width: number; height: number; pixels: Uint8ClampedArray<ArrayBuffer> } {
  const width = mode === 6 ? 640 : 320, height = 200;
  const pixels = new Uint8ClampedArray(width * height * 4);
  const rgb = [0x000000,0x0000aa,0x00aa00,0x00aaaa,0xaa0000,0xaa00aa,0xaa5500,0xaaaaaa,0x555555,0x5555ff,0x55ff55,0x55ffff,0xff5555,0xff55ff,0xffff55,0xffffff];
  const bright = palette & 0x10 ? 8 : 0;
  const colors = palette & 1 ? [background & 15, 3 + bright, 5 + bright, 7 + bright] : [background & 15, 2 + bright, 4 + bright, 6 + bright];
  for (let y = 0; y < height; y++) {
    const row = 0xb8000 + ((y & 1) ? 8192 : 0) + (y >>> 1) * 80;
    for (let x = 0; x < width; x++) {
      const value = memory.bytes[row + (mode === 6 ? x >>> 3 : x >>> 2)]!;
      const color = mode === 6 ? ((value >>> (7 - (x & 7))) & 1 ? 0xffffff : 0) : rgb[colors[(value >>> (6 - (x & 3) * 2)) & 3]!]!;
      const i = (y * width + x) * 4;
      pixels[i] = color >>> 16; pixels[i + 1] = (color >>> 8) & 255; pixels[i + 2] = color & 255; pixels[i + 3] = 255;
    }
  }
  return { width, height, pixels };
}

export class CgaCanvas {
  readonly context: CanvasRenderingContext2D;
  constructor(readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas2D unavailable');
    this.context = context;
  }
  present(memory: Memory, bios: DosBios): void {
    if (bios.mode !== 4 && bios.mode !== 6) return;
    const frame = decodeCgaFrame(memory, bios.mode, bios.palette, bios.background);
    if (this.canvas.width !== frame.width || this.canvas.height !== frame.height) { this.canvas.width = frame.width; this.canvas.height = frame.height; }
    this.context.putImageData(new ImageData(frame.pixels, frame.width, frame.height), 0, 0);
  }
}
