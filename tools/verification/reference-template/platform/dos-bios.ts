import { NativeExit, NativeTransfer, NativeYield, type NativePlatform, type NativeRuntime } from '../game/native-runtime.js';

export interface KeyEvent { scan: number; ascii: number }
export interface PortEvent { port: number; width: number; value: number; tick: number; instruction: number; seconds: number }

/** Only the DOS/BIOS services actually requested by recovered game code. */
export class DosBios implements NativePlatform {
  ticks = 0;
  mode = 3;
  palette = 1;
  background = 0;
  port61 = 0;
  readonly keys: number[] = [];
  readonly hardwareKeys: KeyEvent[] = [];
  activeKey: KeyEvent | undefined;
  keyboardInFlight = false;
  pendingTicks = 0;
  readonly files = new Map<number, { bytes: Uint8Array; position: number }>();
  readonly assets = new Map<string, Uint8Array>();
  nextHandle = 5;
  clockQueries = 0;
  readonly startedAt = performance.now();
  timerInterrupts = false;
  onPortEvent: ((event: PortEvent) => void) | undefined;
  onExit: ((code: number) => void) | undefined;
  readonly messages: string[] = [];
  onMessage: ((text: string) => void) | undefined;
  private game: NativeRuntime | undefined;
  readonly cpuHz = 4772727.272727273;
  private noise: { origin: number; cycles: number; returnSp: number } | undefined;

  constructor(assets: ReadonlyMap<string, Uint8Array>, readonly clock: 'realtime' | 'deterministic' = 'realtime') {
    for (const [name, bytes] of assets) this.assets.set(name.toUpperCase(), bytes);
  }
  initialize(game: NativeRuntime): void {
    this.game = game;
    const r = game.registers, m = game.memory;
    r.assign({ ax: 0, bx: 0, cx: 0, dx: 0, si: 0, di: 0, bp: 0, cs: 0x1000, ds: 0x0ff0, es: 0x0ff0, ss: 0x1000, sp: 0x912f, ip: 0x834c });
    game.flags.value = 0x202;
    m.write16(0x0ff0, 2, 0xa000); m.write8(0x0ff0, 0x80, 0);
    m.write8(0xf000, 0xfffe, 0xfe);
    for (const vector of [9, 0x1c]) { m.write16(0, vector * 4, vector); m.write16(0, vector * 4 + 2, 0xf000); m.write8(0xf000, vector, 0xcf); }
    m.onRead = address => { if (address === 0x46c) this.updateClock(game); };
  }
  updateClock(game: NativeRuntime): void {
    const next = this.clock === 'deterministic' ? Math.floor(++this.clockQueries / 8) : Math.floor((this.soundNow(game) - this.startedAt) * (1193181.6666666667 / 65536) / 1000);
    if (next > this.ticks) { if (this.timerInterrupts) this.pendingTicks += next - this.ticks; this.ticks = next; }
    game.memory.write16(0x40, 0x6c, this.ticks); game.memory.write16(0x40, 0x6e, this.ticks >>> 16);
  }
  beforeInstruction(game: NativeRuntime): void {
    if (this.clock === 'realtime') {
      if (!this.noise && game.moduleOffset() === 0x8d36 && game.state.soundEnabled.value !== 0)
        this.noise = { origin: performance.now(), cycles: game.audioCycles, returnSp: (game.registers.sp + 2) & 0xffff };
      if (this.noise && game.registers.cs === 0x1000 && game.registers.sp === this.noise.returnSp) {
        // The original busy wait occupies CPU time. Hold the continuation until
        // its modeled deadline instead of compressing the entire burst into JS time.
        const deadline = this.noise.origin + (game.audioCycles - this.noise.cycles) * 1000 / this.cpuHz;
        if (performance.now() < deadline) throw new NativeYield();
        this.noise = undefined;
      }
    }
    if (this.clock === 'realtime' && (game.instructionCount & 511) === 0) this.updateClock(game);
    if (!game.flags.interrupts || game.interruptShadow > 0) return;
    let vector = -1;
    if (this.hardwareKeys.length && !this.keyboardInFlight) { this.activeKey = this.hardwareKeys.shift(); this.keyboardInFlight = true; vector = 9; }
    else if (this.pendingTicks) { this.pendingTicks--; vector = 0x1c; }
    if (vector < 0) return;
    const r = game.registers;
    game.push(game.flags.value); game.push(r.cs); game.push(r.ip); game.flags.interrupts = false;
    const offset = game.memory.read16(0, vector * 4); r.cs = game.memory.read16(0, vector * 4 + 2);
    throw new NativeTransfer(offset);
  }
  private soundNow(game: NativeRuntime): number {
    const deadline = this.noise ? this.noise.origin + (game.audioCycles - this.noise.cycles) * 1000 / this.cpuHz : 0;
    return Math.max(performance.now(), deadline);
  }
  externalContinuation(game: NativeRuntime): number {
    const r = game.registers;
    if (r.cs !== 0xf000 || ![9, 0x1c].includes(r.ip)) throw new Error(`Unmapped native continuation ${r.cs.toString(16)}:${r.ip.toString(16)}`);
    if (r.ip === 9 && this.activeKey && !(this.activeKey.scan & 0x80) && ![0x1d,0x2a,0x36,0x38,0x3a].includes(this.activeKey.scan) && this.keys.length < 15) this.keys.push((this.activeKey.scan << 8) | this.activeKey.ascii);
    const keyboard = r.ip === 9;
    const destination = game.pop(); r.cs = game.pop(); game.flags.value = game.pop() | 2;
    if (keyboard) this.keyboardInFlight = false;
    return destination;
  }
  readPort(port: number, width: number): number {
    if (width !== 1) return this.readPort(port, 1) | (this.readPort(port + 1, 1) << 8);
    if (port === 0x61) return this.port61;
    if (port === 0x201) return 0xf0; // CGA/keyboard profile has no connected joystick.
    if (port === 0x60) return this.activeKey?.scan ?? 0;
    if (port === 0x3da || port === 0x3ba) return 0;
    throw new Error(`Unmapped port read ${port.toString(16)}`);
  }
  writePort(port: number, width: number, value: number): void {
    if (port === 0x61) this.port61 = value & 255;
    this.onPortEvent?.({ port, width, value, tick: this.ticks, instruction: this.game?.instructionCount ?? 0,
      seconds: ((this.game ? this.soundNow(this.game) : performance.now()) - this.startedAt) / 1000 });
  }
  interrupt(number: number, game: NativeRuntime): void {
    const r = game.registers, f = game.flags, m = game.memory, ah = r.ah, al = r.al;
    if (number === 0x10) {
      if (ah === 0) { this.mode = al; m.bytes.fill(0, 0xb8000, 0xc0000); }
      else if (ah === 0x0b) { if (r.bh === 0) this.background = r.bl; else this.palette = r.bl; }
      else if (ah === 0x0f) { r.ax = (40 << 8) | this.mode; r.bh = 0; }
      else if (ah === 0x12) { /* CGA profile leaves the EGA query's BH=FF untouched. */ }
      else throw new Error(`Unmapped BIOS video service ${r.ax.toString(16)}`);
      return;
    }
    if (number === 0x16) {
      if (ah === 1) { f.zero = this.keys.length === 0; if (this.keys.length) r.ax = this.keys[0]!; }
      else if (ah === 0) { const key = this.keys.shift(); if (key === undefined) throw new NativeYield(); r.ax = key; }
      else throw new Error(`Unmapped keyboard service ${ah.toString(16)}`);
      return;
    }
    if (number === 0x1a && ah === 0) { this.updateClock(game); r.cx = this.ticks >>> 16; r.dx = this.ticks & 65535; r.al = 0; return; }
    if (number !== 0x21) throw new Error(`Unmapped BIOS interrupt ${number.toString(16)}`);
    if (ah === 0x3d) {
      let name = '', pointer = r.dx;
      for (let i = 0; i < 260; i++) { const ch = m.read8(r.ds, pointer++); if (!ch) break; name += String.fromCharCode(ch); }
      const bytes = this.assets.get(name.toUpperCase());
      if (!bytes) { r.ax = 2; f.carry = true; return; }
      const handle = this.nextHandle++; this.files.set(handle, { bytes, position: 0 }); r.ax = handle; f.carry = false;
    } else if (ah === 0x3f) {
      const file = this.files.get(r.bx); if (!file) { r.ax = 6; f.carry = true; return; }
      const bytes = file.bytes.subarray(file.position, file.position + r.cx);
      for (let i = 0; i < bytes.length; i++) m.write8(r.ds, r.dx + i, bytes[i]!);
      file.position += bytes.length; r.ax = bytes.length; f.carry = false;
    } else if (ah === 0x3e) { this.files.delete(r.bx); f.carry = false; }
    else if (ah === 0x35) { r.bx = m.read16(0, al * 4); r.es = m.read16(0, al * 4 + 2); }
    else if (ah === 0x25) { m.write16(0, al * 4, r.dx); m.write16(0, al * 4 + 2, r.ds); }
    else if (ah === 0x19) r.al = 2;
    else if (ah === 0x47) { m.write8(r.ds, r.si, 0); f.carry = false; }
    else if (ah === 0x1a || ah === 0x3b) f.carry = false;
    else if (ah === 9) {
      let message = '';
      for (let i = 0; i < 65536; i++) { const ch = m.read8(r.ds, r.dx + i); if (ch === 0x24) break; message += String.fromCharCode(ch); }
      this.messages.push(message); this.onMessage?.(message);
    }
    else if (ah === 0x4c) { this.onExit?.(al); throw new NativeExit(); }
    else throw new Error(`Unmapped DOS service ${r.ax.toString(16)}`);
  }
}
