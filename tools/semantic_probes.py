#!/usr/bin/env python3
"""Check recovered contracts against unchanged 8086 routines.

Hardware, BIOS, and selected dependency results are controlled explicitly. These
are instruction-level experiments, not a complete DOS machine or a game port.
"""
from collections import Counter
import hashlib
import itertools
import json
from pathlib import Path
import struct

from unicorn import (Uc, UC_ARCH_X86, UC_MODE_16, UC_HOOK_CODE, UC_HOOK_INSN,
                     UC_HOOK_INTR, UC_HOOK_MEM_READ, UC_HOOK_MEM_WRITE)
from unicorn.x86_const import *
import unicorn
from inspect_originals import inspect
from probe_routines import sample_model

ROOT = Path(__file__).resolve().parents[1]
BASE = 0x10000
STOP = 0xFFF0
REGISTERS = {name: globals()["UC_X86_REG_" + name] for name in
             ("AX", "BX", "CX", "DX", "SI", "DI", "BP", "SP", "CS", "DS", "ES", "SS", "IP", "EFLAGS")}


class Machine:
    def __init__(self):
        self.cpu = Uc(UC_ARCH_X86, UC_MODE_16)
        self.cpu.mem_map(0, 0x110000)
        binary = (ROOT / "game/badstr.exe").read_bytes()
        self.cpu.mem_write(BASE, binary[0x200:])
        for offset in (0x8907, 0x8D17, 0x8D23):
            self.w16(offset, self.u16(offset) + 0x1000)
        self.stubs = {}
        self.stop_at = None
        self.stop_after = 0
        self.port_in = None
        self.interrupt = None
        self.memory_read = None
        self.cpu.hook_add(UC_HOOK_CODE, self._code)
        self.cpu.hook_add(UC_HOOK_INSN, self._in, None, 1, 0, UC_X86_INS_IN)
        self.cpu.hook_add(UC_HOOK_INSN, self._out, None, 1, 0, UC_X86_INS_OUT)
        self.cpu.hook_add(UC_HOOK_INTR, self._interrupt)
        self.cpu.hook_add(UC_HOOK_MEM_WRITE, self._write)
        self.cpu.hook_add(UC_HOOK_MEM_READ, self._read)
        self.reset()

    def reset(self, **registers):
        values = dict(AX=0xA5CC, BX=0, CX=0, DX=0x1357, SI=0x123, DI=0x456,
                      BP=0x789A, SP=0xFF00, CS=0x1000, DS=0x1000, ES=0x1000,
                      SS=0x3000, IP=0, EFLAGS=0x202)
        values.update(registers)
        for name, value in values.items():
            self.reg(name, value)
        self.cpu.mem_write((self.reg("SS") << 4) + self.reg("SP"), struct.pack("<H", STOP))
        self.events = []
        self.writes = []
        self.hit_stop = False
        self.stop_visits = 0

    def reg(self, name, value=None):
        if value is not None:
            self.cpu.reg_write(REGISTERS[name], value)
        return self.cpu.reg_read(REGISTERS[name])

    def u8(self, offset):
        return self.cpu.mem_read(BASE + offset, 1)[0]

    def u16(self, offset):
        return struct.unpack("<H", self.cpu.mem_read(BASE + offset, 2))[0]

    def w8(self, offset, value):
        self.cpu.mem_write(BASE + offset, bytes([value & 0xFF]))

    def w16(self, offset, value):
        self.cpu.mem_write(BASE + offset, struct.pack("<H", value & 0xFFFF))

    def data(self, offset, data):
        self.cpu.mem_write(BASE + offset, bytes(data))

    def bytes(self, offset, length):
        return bytes(self.cpu.mem_read(BASE + offset, length))

    def near_return(self, skip=0):
        pointer = (self.reg("SS") << 4) + self.reg("SP")
        target = struct.unpack("<H", self.cpu.mem_read(pointer, 2))[0]
        self.reg("SP", (self.reg("SP") + 2) & 0xFFFF)
        self.reg("IP", (target + skip) & 0xFFFF)

    def carry(self, enabled):
        self.reg("EFLAGS", (self.reg("EFLAGS") & ~1) | int(enabled))

    def _code(self, cpu, address, size, user_data):
        if address == self.stop_at:
            self.stop_visits += 1
            if self.stop_visits > self.stop_after:
                self.hit_stop = True
                cpu.emu_stop()
        elif address - BASE in self.stubs:
            self.stubs[address - BASE](self)

    def _in(self, cpu, port, size, user_data):
        if self.port_in is None:
            raise AssertionError(f"Unexpected IN {port:x}")
        return self.port_in(port, size)

    def _out(self, cpu, port, size, value, user_data):
        self.events.append(["out", port, size, value])

    def _interrupt(self, cpu, number, user_data):
        if self.interrupt is None:
            raise AssertionError(f"Unexpected INT {number:x}")
        self.interrupt(number, self)

    def _write(self, cpu, access, address, size, value, user_data):
        stack = self.reg("SS") << 4
        if not stack <= address < stack + 0x10000:
            self.writes.append((address, size, value))

    def _read(self, cpu, access, address, size, value, user_data):
        if self.memory_read:
            self.memory_read(self, address, size)

    def run(self, offset, budget=200000):
        self.cpu.emu_start(BASE + offset, BASE + STOP, count=budget)
        assert self.reg("IP") == STOP or self.hit_stop, (hex(offset), "instruction budget exhausted", hex(self.reg("IP")))


COUNTS = Counter()
DIGESTS = {}
SCOPES = {}


def checked(offset, case, observed, scope="original instructions; no substituted game dependencies"):
    fid = f"f_0000_{offset:04x}"
    COUNTS[fid] += 1
    DIGESTS.setdefault(fid, hashlib.sha256()).update(json.dumps([case, observed], sort_keys=True).encode())
    scopes = SCOPES.setdefault(fid, [])
    if scope not in scopes:
        scopes.append(scope)


def probe_random():
    m = Machine()
    for state in range(65536):
        m.reset()
        m.w16(0x88CD, state)
        shifted = (state << 1) & 0xFFFF
        expected = ((shifted ^ (0xFFFF if state & 0x8000 else 0)) + 1) & 0xFFFF
        m.run(0x901A)
        assert m.u16(0x88CD) == m.reg("AX") == expected
        assert m.reg("EFLAGS") & 1 == 0
        assert m.reg("BX") == m.reg("CX") == 0
        checked(0x901A, state, expected)
    for state, bound in itertools.product(range(256), [1, 2, 3, 7, 15, 16, 31, 127, 128, 129, 254, 255]):
        m.reset()
        m.data(0x7542, [state, bound])
        expected = sample_model(state, bound)
        m.run(0x61)
        assert tuple(m.bytes(0x7542, 2)) == expected
        assert m.reg("AX") == 0xA500 | expected[1]
        assert m.reg("EFLAGS") & 0x41 == 1
        checked(0x61, [state, bound], list(expected))


def probe_keyboard():
    m = Machine()
    m.stop_at = BASE + 0x8FAB  # Observe body before chaining the host BIOS handler.
    mapping = {0x4C: 16, 0x1C: 16, 0x4D: 8, 0x4B: 4, 0x50: 2, 0x48: 1}
    assert m.bytes(0x8FBC, 12) == bytes.fromhex("4c101c104d084b0450024801")
    for raw, old_mask in itertools.product(range(256), range(32)):
        m.reset(DS=0x4000, AX=0xA5CC, SI=0xABCD)
        m.w8(0x88CF, 0xFE)
        m.w8(0x88D5, 0x5A)
        m.w8(0x854A, old_mask)
        m.port_in = lambda port, size, raw=raw: raw if port == 0x60 and size == 1 else (_ for _ in ()).throw(AssertionError(port))
        expected = old_mask
        if raw == 0xFF:
            expected = 31
        elif raw & 0x7F in mapping:
            mask = mapping[raw & 0x7F]
            expected = old_mask | mask if raw & 0x80 else old_mask & ~mask
        m.run(0x8F61)
        assert m.u8(0x854A) == expected
        assert m.u8(0x88D5) == (0x5A if raw == 0xFF else raw)
        assert m.reg("AX") == 0xA5CC and m.reg("SI") == 0xABCD
        assert m.reg("DS") == 0x4000 and m.reg("SP") == 0xFF00
        checked(0x8F61, [raw, old_mask], expected, "keyboard port input controlled; stopped before saved INT09 chain; model-FE path")
    for incoming in range(256):
        m.reset(AX=0xA500 | incoming)
        m.w8(0x88CF, 0xFD)
        m.w8(0x88D5, 0x5A)
        m.w8(0x854A, 31)
        m.port_in = lambda *_: (_ for _ in ()).throw(AssertionError("FD path must use incoming AL"))
        expected = 31
        if incoming not in (0x55, 0xFF) and incoming & 0x7F in mapping:
            mask = mapping[incoming & 0x7F]
            expected = 31 | mask if incoming & 0x80 else 31 & ~mask
        m.run(0x8F61)
        assert m.u8(0x854A) == expected
        assert m.u8(0x88D5) == (0x5A if incoming in (0x55, 0xFF) else incoming)
        checked(0x8F61, ["FD", incoming], expected, "all scan bytes in model-FE path; all incoming AL bytes in FD path; stopped before saved INT09 chain")


def probe_input_masks():
    m = Machine()
    for raw, (first, second) in itertools.product(range(256), [(0, 0), (1, 0), (0, 1), (255, 255), (165, 90), (128, 127)]):
        m.reset()
        m.w8(0x759E, 0)
        m.w8(0x854A, raw)
        m.data(0x756F, [first, second])
        active = (~raw) & 31
        new = [(first >> 1) | (128 if active & 16 else 0), (second >> 1) | (128 if active & 16 else 0)]
        m.run(0x86)
        assert m.bytes(0x756F, 4) == bytes(new + [active, active])
        assert m.reg("AX") == 0xA500 | active
        assert m.reg("EFLAGS") & 1 == first & 1  # POPF restores FIRST history rotation's carry.
        assert bool(m.reg("EFLAGS") & 0x40) == (active == 16)
        checked(0x86, [raw, first, second], new + [active])
        m.reset()
        m.w8(0x759E, 0)
        m.w8(0x854A, raw)
        m.data(0x756F, [first, second])
        m.run(0x2704)
        assert m.reg("AX") & 255 == new[0] | new[1]
        assert bool(m.reg("EFLAGS") & 0x80) == bool(active & 16)
        checked(0x2704, [raw, first, second], new[0] | new[1])
    for value in range(256):
        m.reset(AX=0xA500 | value)
        expected = 255 if ((value & 3) == 3 or (value & 12) == 12) else 0
        m.run(0x4172)
        assert m.reg("AX") & 255 == expected and m.reg("BX") == value & 15
        assert bool(m.reg("EFLAGS") & 0x80) == (expected == 255)
        checked(0x4172, value, expected)


def probe_speaker():
    m = Machine()
    for divisor, old_port in itertools.product([0, 1, 256, 1193, 0x1234, 0x8000, 65535], range(256)):
        m.reset(AX=divisor)
        m.port_in = lambda port, size, value=old_port: value if port == 0x61 else (_ for _ in ()).throw(AssertionError(port))
        m.run(0x8E9C)
        expected = [["out", 0x43, 1, 0xB6], ["out", 0x42, 1, divisor & 255],
                    ["out", 0x42, 1, divisor >> 8], ["out", 0x61, 1, old_port | 3]]
        assert m.events == expected
        assert m.reg("AX") == (divisor & 0xFF00) | (old_port | 3)
        checked(0x8E9C, [divisor, old_port], expected, "port 61h read value controlled; all port writes compared")
    for old_port in range(256):
        m.reset()
        m.port_in = lambda *_: old_port
        m.run(0x8EAF)
        assert m.events == [["out", 0x61, 1, old_port & 0xFC]]
        assert m.reg("AX") == 0xA500 | (old_port & 0xFC)
        checked(0x8EAF, old_port, m.events, "port 61h read value controlled; all port writes compared")


def probe_gameport():
    m = Machine()
    for (x, y), buttons in itertools.product([(0, 0), (1, 0), (0, 1), (5, 9), (200, 300), (511, 7)], range(4)):
        m.reset(EFLAGS=2)
        samples = iter([0xF0] + [((~buttons & 3) << 4) | int(i < x) | (int(i < y) << 1) for i in range(max(x, y) + 1)])
        m.port_in = lambda port, size: next(samples) if port == 0x201 else (_ for _ in ()).throw(AssertionError(port))
        m.run(0x8C5A)
        assert (m.reg("BX"), m.reg("CX"), m.reg("DX")) == (x, y, buttons)
        assert m.reg("EFLAGS") & 0x200
        assert m.events == [["out", 0x201, 1, 0xF0]]
        checked(0x8C5A, [x, y, buttons], [x, y, buttons], "synthetic gameport discharge samples; no real joystick timing measured")

    def sampled(uc):
        uc.reg("BX", 30)
        uc.reg("CX", 80)
        uc.reg("DX", 0)
        uc.near_return()

    m.stubs = {0x8C5A: sampled}
    for busy_reads in [0, 1, 3, 4, 20, 511, 512]:
        m.reset(EFLAGS=2)
        samples = iter([3] * busy_reads + [0])
        m.port_in = lambda *_: next(samples)
        m.data(0x8C0B, bytes(10))
        m.run(0x8C97)
        enabled = 3 < busy_reads < 512
        assert m.u8(0x8C0B) == enabled
        if enabled:
            assert [m.u16(x) for x in (0x8C0C, 0x8C0E, 0x8C10, 0x8C12)] == [30, 15, 80, 15]
        assert m.reg("EFLAGS") & 0x200
        checked(0x8C97, busy_reads, [int(enabled), m.bytes(0x8C0C, 8).hex()], "gameport readiness controlled; measurement dependency 8C5A returns X=30,Y=80; observed Y threshold stores X/2")

    for x, y, buttons in itertools.product([0, 50, 74, 75, 76, 100, 124, 125, 126, 150], [0, 75, 100, 125, 150], range(4)):
        m.reset(BX=0x1234, CX=0x5678)
        m.w8(0x8C0B, 1)
        for off, value in [(0x8C0C, 100), (0x8C0E, 25), (0x8C10, 100), (0x8C12, 25)]:
            m.w16(off, value)
        def sample(uc):
            uc.reg("BX", x); uc.reg("CX", y); uc.reg("DX", buttons); uc.near_return()
        m.stubs = {0x8C5A: sample}
        expected = 31
        if abs(x - 100) >= 25:
            expected &= 0x1B if x < 100 else 0x17
        if abs(y - 100) >= 25:
            expected &= 0x1E if y < 100 else 0x1D
        if buttons:
            expected &= 15
        m.run(0x8C14)
        assert m.u8(0x854A) == expected
        assert (m.reg("BX"), m.reg("CX")) == (0x1234, 0x5678)
        checked(0x8C14, [x, y, buttons], expected, "measurement dependency 8C5A controlled; calibrated center/deadzone conversion tested")


def probe_wait_and_clock():
    m = Machine()
    for units in range(256):
        m.reset(BX=0xA500 | units, CX=0x4321, DS=0x1000)
        reads = [0]
        def clock_read(uc, address, size):
            if address == 0x46C:
                uc.cpu.mem_write(address, bytes([((reads[0] + 1) // 2) & 255]))
                reads[0] += 1
        m.memory_read = clock_read
        m.run(0x8FEC)
        ticks = (units if units else 255) // 14 + 1
        assert reads[0] == ticks * 2
        assert m.reg("BX") == 0 and m.reg("CX") == 0x4321 and m.reg("AX") == 0xA5CC
        assert m.reg("DS") == 0x1000
        checked(0x8FEC, units, ticks, "BDA tick byte advanced on controlled memory reads; measures logical waits, not wall-clock duration")
    m.memory_read = None
    for last, tick, elapsed, frames in itertools.product([0, 100, 65534], [0, 1, 8, 9, 100, 65535], [0, 1, 18, 32767, 32768, 65535], [0, 1, 17, 32767, 32768, 65535]):
        m.reset(BX=0xABCD, CX=0x1234)
        m.w16(0x7F61, last); m.w16(0x7F63, elapsed); m.w16(0x7F65, frames)
        waits = []
        def wait(uc):
            waits.append(uc.reg("BX")); uc.reg("BX", 0); uc.near_return()
        m.stubs = {0x8FEC: wait}
        def bios(number, uc):
            assert number == 0x1A
            uc.reg("CX", 0); uc.reg("DX", tick)
        m.interrupt = bios
        new_frame = (frames + 1) & 65535
        new_elapsed = elapsed
        if tick != last:
            delta = (tick - last) & 65535
            new_elapsed = (elapsed + (1 if delta >= 9 else delta)) & 65535
        diff = (new_elapsed - new_frame) & 65535
        signed = lambda value: value - 65536 if value & 32768 else value
        behind = signed(new_elapsed) < signed(new_frame)
        if not behind and diff >= 18:
            final_elapsed, final_frame = 1, 0
        else:
            final_elapsed, final_frame = new_elapsed, new_frame
        m.run(0x7F15)
        assert [m.u16(x) for x in (0x7F61, 0x7F63, 0x7F65)] == [tick, final_elapsed, final_frame]
        assert m.reg("AX") == diff and bool(waits) == behind
        assert m.reg("BX") == 0xABCD and m.reg("CX") == 0x1234
        checked(0x7F15, [last, tick, elapsed, frames], [diff, final_elapsed, final_frame, behind], "BIOS tick response controlled; wait dependency intercepted; signed comparison and wrap boundaries included")


def bcd_bytes(value):
    digits = f"{value % 1000000:06d}"
    return bytes(int(digits[i:i + 2], 16) for i in (4, 2, 0))


def probe_score_and_entities():
    m = Machine()
    for score, addition, lives in itertools.product([0, 9, 99, 999, 49999, 50000, 59999, 99999, 100000, 109999, 999999], [0, 1, 10, 99, 100, 999, 9999], [0, 1, 4, 5]):
        amount = bcd_bytes(addition)
        m.reset(AX=0xA500 | amount[0], BX=amount[1])
        m.data(0x7556, bcd_bytes(score)); m.w8(0x7599, lives); m.w8(0x7631, 0xAA)
        drawn = []
        def draw(uc):
            drawn.append(uc.u8(0x7599)); uc.near_return()
        m.stubs = {0x09EB: draw}
        expected = (score + addition) % 1000000
        award = expected // 10000 in (5, 10) and lives != 5
        m.run(0x272F)
        assert m.bytes(0x7556, 3) == bcd_bytes(expected)
        assert m.u8(0x7599) == lives + int(award)
        assert drawn == ([lives + 1] if award else [])
        assert m.u8(0x7631) == (4 if award else 0xAA)
        checked(0x272F, [score, addition, lives], [expected, lives + int(award), award], "lives redraw dependency intercepted; valid packed-BCD additions and score wrap tested")
    for occupancy, player in itertools.product(range(32), range(5)):
        statuses = [0 if occupancy & (1 << i) else 255 for i in range(5)]
        m.reset(); m.stubs = {}; m.data(0x75B2, statuses); m.w8(0x7577, player)
        m.run(0x07AA)
        count = sum(statuses[i] < 128 for i in range(5) if i != player)
        assert m.reg("CX") & 255 == count
        assert bool(m.reg("EFLAGS") & 64) == (count == 0)
        checked(0x07AA, [occupancy, player], count)
        m.reset(); m.data(0x75B2, statuses)
        m.run(0x4C54)
        free = next((i for i in range(4, -1, -1) if statuses[i] & 128), None)
        assert m.reg("BX") == (free if free is not None else 0)
        assert bool(m.reg("EFLAGS") & 128) == (free is not None)
        checked(0x4C54, [occupancy, player], free)


def probe_tiles():
    m = Machine()
    rectangles = []
    def flush(uc):
        rectangles.append(list(uc.bytes(0x855D, 4))); uc.near_return()
    m.stubs = {0x7AE0: flush}
    for cell in range(1000):
        m.reset(CX=0xBEEF)
        rectangles.clear(); m.w16(0x7540, cell)
        m.run(0x24DE)
        row, col = divmod(cell, 40)
        expected = [col * 4, col * 4 + 4, row * 8, row * 8 + 8]
        assert rectangles == [expected] and m.reg("CX") == 0xBEEF
        checked(0x24DE, cell, expected, "rectangle flush dependency intercepted; entire 40x25 logical tile grid checked")
    for layer, routine in [(0xD400, 0x24C3), (0xE800, 0x2492)]:
        for cell, old, new in itertools.product([0, 39, 40, 499, 999], [0, 13], [0, 1, 13, 255]):
            m.reset(AX=0xA500 | new)
            m.w16(0x7548 if routine == 0x24C3 else 0x7544, layer + cell)
            m.w8(layer + cell, old); rectangles.clear()
            m.run(routine)
            assert m.u8(layer + cell) == new
            assert len(rectangles) == int(old != new)
            if old != new:
                assert m.u16(0x7540) == cell
            checked(routine, [cell, old, new], [new, rectangles.copy()], "actual cell-write and rectangle routines; rectangle flush dependency intercepted")
    for score in [0, 1, 9, 10, 99, 100, 101, 999, 12345, 50000, 100000, 999999]:
        m.reset(BX=0x35, CX=0x67)
        m.data(0x7556, bcd_bytes(score)); m.w16(0x7548, 0x29)
        m.data(0xD429, bytes([255] * 6)); rectangles.clear()
        m.run(0x2767)
        significant = f"{score:6d}"
        expected = bytes(0 if ch == " " else int(ch) + 1 for ch in significant)
        assert m.bytes(0xD429, 6) == expected
        assert m.reg("BX") == 0x35 and m.reg("CX") == 0x67
        checked(0x2767, score, expected.hex(), "score formatter plus actual tile-write routines; rectangle flush dependency intercepted")


def probe_name_and_video_selection():
    m = Machine()
    for length, high_count in itertools.product([0, 1, 8, 12], [0, 1]):
        count = (high_count << 8) | length
        data = bytes((i * 17 + 3) & 255 for i in range(count))
        m.data(0x6000, data)
        m.reset(AX=0xA500 | length, BX=0, CX=(high_count << 8) | 0x60)
        m.run(0x9032)
        assert m.bytes(0x88ED, count + 2) == data + b"\0$"
        assert m.reg("CX") == 0 and m.reg("SI") == 0x6000 + count
        assert m.reg("AX") == 0x24 and m.reg("ES") == 0x1000
        checked(0x9032, [length, high_count], [count, m.bytes(0x88ED, count + 2).hex()])
    for mode in range(256):
        m.reset(SS=0x4000)
        m.w8(0x8570, mode)
        m.run(0x9226)
        expected = {9: 0x9643, 13: 0x9583}.get(mode, 0x94C7)
        assert m.u16(0x9213) == 0x4000
        assert m.u16(0x921B) == m.reg("AX") == expected
        checked(0x9226, mode, expected)


def probe_player_switch_and_timers():
    m = Machine()
    pairs = [(0x75A0, 0x75A1), (0x762B, 0x762C), (0x7598, 0x75A9),
             (0x7589, 0x75A4), (0x7620, 0x7621), (0x1028, 0x75A2),
             (0x1029, 0x75A3), (0x7599, 0x75A5), (0x7556, 0x75A6),
             (0x7557, 0x75A7), (0x7558, 0x75A8)]
    for mode, other_lives, player in itertools.product([0, 1, 2], [0, 1, 5], [1, 2]):
        m.reset()
        for i, (left, right) in enumerate(pairs):
            m.w8(left, 0x20 + i); m.w8(right, 0x40 + i)
        m.w8(0x759D, mode); m.w8(0x75A5, other_lives); m.w8(0x759C, player)
        m.data(0x7860, range(20)); m.data(0x7874, range(40, 60))
        m.w8(0x762E, 7); m.w8(0x75AA, 11)
        before = [(m.u8(a), m.u8(b)) for a, b in pairs]
        switch = mode != 1 and other_lives != 0
        m.run(0x0818)
        assert m.u8(0x759C) == (player ^ 3 if switch else player)
        assert [(m.u8(a), m.u8(b)) for a, b in pairs] == [(b, a) if switch else (a, b) for a, b in before]
        assert m.bytes(0x7860, 20) == bytes(range(40, 60) if switch else range(20))
        assert m.bytes(0x7874, 20) == bytes(range(20) if switch else range(40, 60))
        assert [m.u8(0x762E), m.u8(0x75AA)] == ([11, 11] if switch else [7, 11])
        checked(0x0818, [mode, other_lives, player], [switch, m.u8(0x759C), m.u8(0x762E), m.u8(0x75AA)])
    for prescaler, occupancy, player in itertools.product([0, 1, 2, 16, 255], range(32), range(5)):
        statuses = [0 if occupancy & (1 << i) else 255 for i in range(5)]
        timers = [0, 1, 2, 254, 255]
        m.reset(); m.w8(0x1301, prescaler); m.data(0x75B2, statuses)
        m.data(0x783B, timers); m.data(0x780E, [0] * 5); m.w8(0x7577, player)
        update = prescaler == 1
        expected = [((value - 1) & 255) if update and statuses[i] < 128 and i != player and value != 255 else value for i, value in enumerate(timers)]
        m.run(0x12CD)
        assert m.u8(0x1301) == (16 if update else (prescaler - 1) & 255)
        assert m.bytes(0x783B, 5) == bytes(expected)
        flags = [int(update and timers[i] == 1 and statuses[i] < 128 and i != player) for i in range(5)]
        assert m.bytes(0x780E, 5) == bytes(flags)
        checked(0x12CD, [prescaler, occupancy, player], [expected, flags])


def probe_script_callbacks():
    m = Machine()
    for start, slot, flags in itertools.product([0, 1, 254, 255], [0, 4], [0x202, 0x243, 0xA83]):
        m.reset(CX=start); m.w16(0x7573, 0x6000); m.w8(0x7576, slot)
        m.w8(0x6000 + start, 0x00); m.w8(0x6000 + ((start + 1) & 255), 0x60)
        calls = []
        def callback(uc):
            calls.append([uc.reg("CX") & 255, uc.u16(0x4C9B)])
            uc.reg("BX", 0xAA55); uc.reg("CX", 0xBE66); uc.reg("AX", 0xBEEF)
            uc.reg("EFLAGS", flags); uc.near_return()
        m.stubs = {0x6000: callback}
        m.run(0x4C6D)
        expected_cursor = (start + 2) & 255
        assert calls == [[expected_cursor, 0x6000]]
        assert m.reg("BX") == 0xAA00 | slot
        assert m.reg("CX") == 0xBE00 | expected_cursor
        assert m.reg("AX") == 0xBEEF
        assert m.reg("EFLAGS") & 0x8D5 == flags & 0x8D5
        checked(0x4C6D, [start, slot, flags], calls, "literal two-byte script operand and actual fallthrough callback helper; callback body controlled")
        checked(0x4C87, [start, slot, flags], [m.reg("BX"), m.reg("CX"), m.reg("EFLAGS") & 0x8D5], "actual indirect call/return; callback clobbers registers and flags under control")


def probe_resource_loading():
    m = Machine()
    for open_fail, read_fail, close_fail, returned_bytes in itertools.product([False, True], [False, True], [False, True], [0, 1, 17]):
        m.reset(BX=0x34, CX=0x12, DI=0x4000)
        calls = []
        def dos(number, uc):
            assert number == 0x21
            service = uc.reg("AX") >> 8
            calls.append([service, uc.reg("DS"), uc.reg("DX"), uc.reg("CX"), uc.reg("BX")])
            if service == 0x3D:
                assert uc.reg("AX") & 255 == 0 and uc.reg("DX") == 0x88ED
                uc.reg("AX", 2 if open_fail else 0x77); uc.carry(open_fail)
            elif service == 0x3F:
                assert [uc.reg(x) for x in ("DS", "DX", "CX", "BX")] == [0x4000, 0x1234, 0xFFFF, 0x77]
                uc.reg("AX", returned_bytes); uc.carry(read_fail)
            elif service == 0x3E:
                assert uc.reg("DS") == 0x1000 and uc.reg("BX") == 0x77
                uc.carry(close_fail)
            elif service == 9:
                assert uc.reg("DX") == 0x88DB
            else:
                raise AssertionError(service)
        m.interrupt = dos
        polled = []
        def key(uc):
            polled.append(True); uc.reg("AX", 1); uc.near_return()
        m.stubs = {0x8EB6: key}
        m.run(0x9052)
        expected_services = [0x3D, 9] if open_fail else [0x3D, 0x3F, 0x3E] + ([9] if close_fail else [])
        assert [x[0] for x in calls] == expected_services
        assert bool(polled) == (open_fail or close_fail)
        assert m.reg("DS") == 0x1000
        checked(0x9052, [open_fail, read_fail, close_fail, returned_bytes], expected_services, "DOS service results controlled; read error/short-read ignored, open/close error branch checked; key polling controlled")
    expected = {1: (b"BRCHR.BIN", 0xC800), 3: (b"MINDSCAP.PIC", 0), 4: (b"TITLE.PIC", 0xC000), 5: (b"BRNIB.DAT", 0), 6: (b"NEWMAT.DAT", 0xB000)}
    m.interrupt = None
    for index, (name, destination) in expected.items():
        m.reset(BX=index, DI=0x4567)
        observed = []
        def reader(uc):
            observed.append([(uc.reg("CX") & 255) << 8 | (uc.reg("BX") & 255), uc.reg("DI")]); uc.near_return()
        m.stubs = {0x9052: reader}
        m.run(0x845D)
        assert m.bytes(0x88ED, len(name) + 2) == name + b"\0$"
        assert observed == [[destination, 0x4567]]
        checked(0x845D, index, [name.decode(), observed], "actual resource tables and filename builder; DOS reader intercepted at tail entry")


def probe_entity_bytecode():
    m = Machine()
    slot = 2
    for frame, operand in itertools.product(range(0x61), range(256)):
        m.reset(BX=slot); m.w16(0x7573, 0x6000); m.data(0x6000, [frame, operand])
        old_frame = frame if operand & 1 else frame ^ 1
        m.w8(0x7764 + slot, old_frame); m.w8(0x778C + slot, 0x55)
        m.run(0x44C7)
        duration = (operand >> 6) or 4
        magnitude = operand & 31
        delta = ((-magnitude) & 255) if operand & 32 else magnitude
        if operand & 63 == 32:
            delta = 128
        assert m.u8(0x7764 + slot) == frame
        assert m.u8(0x778C + slot) == (0x55 if old_frame == frame else 0)
        assert m.u8(0x7769 + slot) == m.u8(0x3FA0 + slot) == duration
        assert m.u8(0x7575) == delta and m.reg("CX") == 2
        checked(0x44C7, [frame, operand, old_frame], [frame, duration, delta], "all 97 unprefixed frame selectors x256 parameter bytes; original decoder instructions, no substituted dependencies")
    m.stop_at = BASE + 0x44C7; m.stop_after = 1
    for opcode, operand, state, direction in itertools.product([0x66, 0x6D, 0x74, 0x78], [0, 1, 31, 32, 127, 128, 255], [0, 1, 64, 255], [0, 255]):
        m.reset(BX=slot); m.w16(0x7573, 0x6000); m.data(0x6000, [opcode, operand])
        m.w8(0x75FD + slot, state); m.w8(0x7611 + slot, state); m.w8(0x7616 + slot, direction)
        m.w8(0x778C + slot, 0x55); m.w8(0x761B + slot, 0xAA)
        m.w8(0x77B4 + slot, 0); m.w8(0x77B9 + slot, 0)
        m.run(0x44C7)
        assert m.hit_stop and m.reg("CX") == 2
        if opcode == 0x66:
            assert m.u8(0x75FD + slot) == max(0, state - operand)
        elif opcode == 0x6D:
            assert m.u8(0x77B4 + slot) == (255 if operand < 128 else 0)
            assert m.u8(0x77B9 + slot) == (255 if operand >= 128 else 0)
        elif opcode == 0x74:
            assert m.u8(0x761B + slot) == operand
        else:
            assert m.u8(0x7611 + slot) == (state + (operand if direction == 0 else -operand)) & 255
            assert m.u8(0x778C + slot) == 0
        checked(0x44C7, [opcode, operand, state, direction], [m.u8(0x75FD + slot), m.u8(0x77B4 + slot), m.u8(0x77B9 + slot), m.u8(0x761B + slot), m.u8(0x7611 + slot)], "selected commands 66/6D/74/78; stopped before next dispatch, no full entity script claimed")


def main():
    inspect()
    output = ROOT / "docs/verification/semantic-probes.json"
    output.write_text(json.dumps({"status": "in_progress"}) + "\n")
    for probe in [probe_random, probe_keyboard, probe_input_masks, probe_speaker,
                  probe_gameport, probe_wait_and_clock, probe_score_and_entities,
                  probe_tiles, probe_name_and_video_selection, probe_player_switch_and_timers,
                  probe_script_callbacks, probe_resource_loading, probe_entity_bytecode]:
        probe()
        print(f"{probe.__name__}: passed", flush=True)
    inspect()
    report = {"status": "passed", "executable_sha256": hashlib.sha256((ROOT / "game/badstr.exe").read_bytes()).hexdigest(),
              "unicorn_version": unicorn.__version__, "total_cases": sum(COUNTS.values()),
              "functions": {fid: {"cases": count, "scope": "; ".join(SCOPES[fid]), "digest_sha256": DIGESTS[fid].hexdigest()}
                            for fid, count in sorted(COUNTS.items())},
              "limits": "Original routine instructions under controlled dependencies/hardware. No complete DOS game run, real device timing, or JavaScript equivalence is claimed."}
    output.write_text(json.dumps(report, indent=2) + "\n")
    print(f"Verified {len(COUNTS)} routine contracts across {sum(COUNTS.values())} cases")


if __name__ == "__main__":
    main()
