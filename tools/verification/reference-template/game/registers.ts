import { byte, word } from './arithmetic.js';

/** Transitional ABI: keeps register aliases/live outputs while callers are translated. */
export class Registers {
  ax = 0; bx = 0; cx = 0; dx = 0; si = 0; di = 0; bp = 0;
  sp = 0x912f; ip = 0x834c;
  cs = 0x1000; ds = 0x1000; es = 0x1000; ss = 0x2000;
  get al(): number { return byte(this.ax); } set al(v: number) { this.ax = (this.ax & 0xff00) | byte(v); }
  get ah(): number { return this.ax >> 8; } set ah(v: number) { this.ax = byte(this.ax) | (byte(v) << 8); }
  get bl(): number { return byte(this.bx); } set bl(v: number) { this.bx = (this.bx & 0xff00) | byte(v); }
  get bh(): number { return this.bx >> 8; } set bh(v: number) { this.bx = byte(this.bx) | (byte(v) << 8); }
  get cl(): number { return byte(this.cx); } set cl(v: number) { this.cx = (this.cx & 0xff00) | byte(v); }
  get ch(): number { return this.cx >> 8; } set ch(v: number) { this.cx = byte(this.cx) | (byte(v) << 8); }
  get dl(): number { return byte(this.dx); } set dl(v: number) { this.dx = (this.dx & 0xff00) | byte(v); }
  get dh(): number { return this.dx >> 8; } set dh(v: number) { this.dx = byte(this.dx) | (byte(v) << 8); }
  assign(values: Partial<Record<keyof Registers, number>>): void {
    for (const [key, value] of Object.entries(values)) {
      if (typeof (this as unknown as Record<string, unknown>)[key] !== 'number') throw new Error(`Unknown register ${key}`);
      (this as unknown as Record<string, number>)[key] = word(value);
    }
  }
}
