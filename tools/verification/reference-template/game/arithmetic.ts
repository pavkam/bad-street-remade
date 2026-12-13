/** Only integer/flag operations required by translated routines; no CPU interpreter. */
export const byte = (value: number): number => value & 0xff;
export const word = (value: number): number => value & 0xffff;

export class Flags {
  value = 0x202;
  private bit(mask: number, enabled?: boolean): boolean {
    if (enabled !== undefined) this.value = enabled ? this.value | mask : this.value & ~mask;
    return (this.value & mask) !== 0;
  }
  get carry(): boolean { return this.bit(1); }
  set carry(v: boolean) { this.bit(1, v); }
  get parity(): boolean { return this.bit(4); }
  set parity(v: boolean) { this.bit(4, v); }
  get auxiliary(): boolean { return this.bit(0x10); }
  set auxiliary(v: boolean) { this.bit(0x10, v); }
  get zero(): boolean { return this.bit(0x40); }
  set zero(v: boolean) { this.bit(0x40, v); }
  get sign(): boolean { return this.bit(0x80); }
  set sign(v: boolean) { this.bit(0x80, v); }
  get overflow(): boolean { return this.bit(0x800); }
  set overflow(v: boolean) { this.bit(0x800, v); }
  get direction(): boolean { return this.bit(0x400); }
  set direction(v: boolean) { this.bit(0x400, v); }
  get interrupts(): boolean { return this.bit(0x200); }
  set interrupts(v: boolean) { this.bit(0x200, v); }

  private result(value: number, bits: 8 | 16): number {
    const result = value & (bits === 8 ? 0xff : 0xffff);
    this.zero = result === 0;
    this.sign = (result & (1 << (bits - 1))) !== 0;
    let low = result & 0xff;
    low ^= low >> 4; low ^= low >> 2; low ^= low >> 1;
    this.parity = (low & 1) === 0;
    return result;
  }
  private logic(value: number, bits: 8 | 16): number {
    this.carry = this.overflow = false;
    // AF is undefined for logic; canonicalize it, and exclude it in those contracts.
    this.auxiliary = false;
    return this.result(value, bits);
  }
  logic8(value: number): number { return this.logic(value, 8); }
  logic16(value: number): number { return this.logic(value, 16); }
  private add(a: number, b: number, bits: 8 | 16, carry = 0): number {
    const mask = bits === 8 ? 0xff : 0xffff, sign = 1 << (bits - 1);
    a &= mask; b &= mask;
    const total = a + b + carry, result = total & mask;
    this.carry = total > mask;
    this.auxiliary = ((a ^ b ^ result) & 0x10) !== 0;
    this.overflow = ((~(a ^ b) & (a ^ result)) & sign) !== 0;
    return this.result(result, bits);
  }
  private sub(a: number, b: number, bits: 8 | 16): number {
    const mask = bits === 8 ? 0xff : 0xffff, sign = 1 << (bits - 1);
    a &= mask; b &= mask;
    const result = (a - b) & mask;
    this.carry = a < b;
    this.auxiliary = ((a ^ b ^ result) & 0x10) !== 0;
    this.overflow = (((a ^ b) & (a ^ result)) & sign) !== 0;
    return this.result(result, bits);
  }
  add8(a: number, b: number): number { return this.add(a, b, 8); }
  adc8(a: number, b: number): number { return this.add(a, b, 8, Number(this.carry)); }
  adc16(a: number, b: number): number { return this.add(a, b, 16, Number(this.carry)); }
  add16(a: number, b: number): number { return this.add(a, b, 16); }
  sub8(a: number, b: number): number { return this.sub(a, b, 8); }
  sub16(a: number, b: number): number { return this.sub(a, b, 16); }
  sbb8(a: number, b: number): number { return this.sbb(a, b, 8); }
  sbb16(a: number, b: number): number { return this.sbb(a, b, 16); }
  private sbb(a: number, b: number, bits: 8 | 16): number {
    const mask = bits === 8 ? 255 : 65535, sign = 1 << (bits - 1), carry = Number(this.carry);
    a &= mask; b &= mask; const result = (a - b - carry) & mask;
    this.carry = a < b + carry; this.auxiliary = ((a ^ b ^ result) & 16) !== 0;
    this.overflow = (((a ^ b) & (a ^ result)) & sign) !== 0;
    return this.result(result, bits);
  }
  compare8(a: number, b: number): void { this.sub8(a, b); }
  compare16(a: number, b: number): void { this.sub16(a, b); }
  inc8(a: number): number { const carry = this.carry, result = this.add8(a, 1); this.carry = carry; return result; }
  dec8(a: number): number { const carry = this.carry, result = this.sub8(a, 1); this.carry = carry; return result; }
  inc16(a: number): number { const carry = this.carry, result = this.add16(a, 1); this.carry = carry; return result; }
  dec16(a: number): number { const carry = this.carry, result = this.sub16(a, 1); this.carry = carry; return result; }
  neg8(a: number): number { return this.sub8(0, a); }
  neg16(a: number): number { return this.sub16(0, a); }
  shl8(a: number): number { return this.shl(a, 8); }
  shl16(a: number): number { return this.shl(a, 16); }
  private shl(a: number, bits: 8 | 16): number {
    this.carry = (a & (1 << (bits - 1))) !== 0;
    const result = this.result(a << 1, bits);
    this.overflow = this.sign !== this.carry;
    return result;
  }
  shr8(a: number): number {
    this.carry = (a & 1) !== 0; this.overflow = (a & 0x80) !== 0;
    return this.result(byte(a) >> 1, 8);
  }
  rcr8(a: number): number {
    const result = (byte(a) >> 1) | (this.carry ? 0x80 : 0);
    this.carry = (a & 1) !== 0;
    this.overflow = ((result ^ (result << 1)) & 0x80) !== 0;
    return result;
  }
  rcl8(a: number): number {
    const result = byte((a << 1) | Number(this.carry));
    this.carry = (a & 0x80) !== 0;
    this.overflow = ((result & 0x80) !== 0) !== this.carry;
    return result;
  }
  shift(value: number, count: number, bits: 8 | 16, kind: 'shl' | 'shr' | 'rol' | 'ror' | 'rcl' | 'rcr'): number {
    const mask = bits === 8 ? 255 : 65535, sign = 1 << (bits - 1);
    value &= mask;
    // All reachable shifts in this program have small counts. Preserve a
    // full 8086 byte count rather than applying a later processor's &31 mask.
    for (let i = 0; i < byte(count); i++) {
      const old = value, carry = this.carry;
      if (kind === 'shl' || kind === 'rol' || kind === 'rcl') {
        this.carry = (value & sign) !== 0;
        value = ((value << 1) | (kind === 'rcl' ? Number(carry) : kind === 'rol' ? Number(this.carry) : 0)) & mask;
        this.overflow = ((value & sign) !== 0) !== this.carry;
      } else {
        this.carry = (value & 1) !== 0;
        value = (value >>> 1) | ((kind === 'rcr' ? carry : kind === 'ror' ? this.carry : false) ? sign : 0);
        this.overflow = kind === 'shr' ? (old & sign) !== 0 : ((value ^ (value << 1)) & sign) !== 0;
      }
      if (kind === 'shl' || kind === 'shr') this.result(value, bits);
    }
    return value;
  }
  multiply(a: number, b: number, bits: 8 | 16): number {
    const value = (bits === 8 ? byte(a) * byte(b) : word(a) * word(b));
    this.carry = this.overflow = value >= (bits === 8 ? 256 : 65536);
    return value;
  }
  /** DAA's OF is undefined; preserve it until a later defined operation. */
  decimalAdjust(a: number): number {
    const old = byte(a), oldCarry = this.carry;
    let adjusted = old;
    if ((old & 15) > 9 || this.auxiliary) {
      adjusted += 6; this.carry = oldCarry || adjusted > 255; this.auxiliary = true;
    } else this.auxiliary = false;
    if (old > 0x99 || oldCarry) { adjusted += 0x60; this.carry = true; }
    else this.carry = false;
    return this.result(adjusted, 8);
  }
}
