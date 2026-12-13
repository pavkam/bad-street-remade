import { GameContext } from './context.js';
import { word } from './arithmetic.js';

export type NativeRoutine = (game: NativeRuntime, entry: number) => number;
export interface NativePlatform {
  interrupt(number: number, game: NativeRuntime): void;
  readPort(port: number, width: number): number;
  writePort(port: number, width: number, value: number): void;
  beforeInstruction?(game: NativeRuntime): void;
  externalContinuation?(game: NativeRuntime): number;
}

export class NativeTransfer extends Error {
  constructor(readonly destination: number) { super('Nonlocal original continuation'); }
}
export class NativeYield extends Error {}
export class NativeExit extends Error {}

/** Executes compiled routine continuations. No machine-code decoding occurs here. */
export class NativeRuntime extends GameContext {
  readonly loadSegment = 0x1000;
  readonly nativeRoutines = new Map<number, NativeRoutine>();
  instructionCount = 0;
  audioCycles = 0;
  interruptShadow = 0;
  remainingBudget = Infinity;
  halted = false;
  beforePoint: ((game: NativeRuntime) => void) | undefined;
  platform: NativePlatform;

  constructor(executable: Uint8Array, platform: NativePlatform) {
    super(executable); this.platform = platform;
  }
  registerNativeRoutine(offsets: readonly number[], routine: NativeRoutine): void {
    for (const offset of offsets) this.nativeRoutines.set(offset, routine);
  }
  moduleOffset(): number { return this.memory.address(this.registers.cs, this.registers.ip) - (this.loadSegment << 4); }
  executionPoint(ip: number, audioCycles = 0): void {
    this.registers.ip = ip;
    if (this.remainingBudget <= 0) throw new NativeYield();
    this.remainingBudget--; this.instructionCount++;
    this.beforePoint?.(this);
    this.platform.beforeInstruction?.(this);
    if (this.interruptShadow > 0) this.interruptShadow--;
    this.audioCycles += audioCycles;
  }
  push(value: number): void {
    const r = this.registers; r.sp = word(r.sp - 2); this.memory.write16(r.ss, r.sp, value);
  }
  pop(): number {
    const r = this.registers, value = this.memory.read16(r.ss, r.sp); r.sp = word(r.sp + 2); return value;
  }
  step(): void {
    const r = this.registers;
    const routine = this.nativeRoutines.get(this.moduleOffset());
    if (!routine) {
      if (this.platform.externalContinuation) { r.ip = this.platform.externalContinuation(this); return; }
      throw new Error(`Unmapped native entry ${r.cs.toString(16)}:${r.ip.toString(16)}`);
    }
    try { r.ip = routine(this, r.ip); }
    catch (error) { if (error instanceof NativeTransfer) r.ip = error.destination; else throw error; }
  }
  run(budget = 100000): void {
    this.remainingBudget = budget;
    try { while (!this.halted) this.step(); }
    catch (error) {
      if (error instanceof NativeExit) this.halted = true;
      else if (!(error instanceof NativeYield)) throw error;
    }
  }
  stringOperation(kind: string, width: 1 | 2, repeated: boolean, segment: number, ip: number): void {
    const r = this.registers, m = this.memory, f = this.flags;
    const once = (): void => {
      const delta = f.direction ? -width : width;
      if (kind === 'movs') {
        const value = width === 1 ? m.read8(segment, r.si) : m.read16(segment, r.si);
        if (width === 1) m.write8(r.es, r.di, value); else m.write16(r.es, r.di, value);
        r.si = word(r.si + delta); r.di = word(r.di + delta);
      } else if (kind === 'stos') {
        if (width === 1) m.write8(r.es, r.di, r.al); else m.write16(r.es, r.di, r.ax);
        r.di = word(r.di + delta);
      } else if (kind === 'lods') {
        if (width === 1) r.al = m.read8(segment, r.si); else r.ax = m.read16(segment, r.si);
        r.si = word(r.si + delta);
      } else if (kind === 'cmps') {
        if (width === 1) f.compare8(m.read8(segment, r.si), m.read8(r.es, r.di));
        else f.compare16(m.read16(segment, r.si), m.read16(r.es, r.di));
        r.si = word(r.si + delta); r.di = word(r.di + delta);
      } else throw new Error(`Unmapped string operation ${kind}`);
    };
    if (!repeated) { once(); return; }
    const hadElements = r.cx !== 0;
    while (r.cx !== 0) {
      once(); r.cx = word(r.cx - 1);
      // REP remains resumable at the same recovered instruction.
      if (r.cx !== 0) this.executionPoint(ip);
    }
    if (hadElements) this.executionPoint(ip);
  }
}
